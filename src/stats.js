import fs from "node:fs/promises";
import path from "node:path";
import { readAll } from "./clojure-reader.js";
import { markdownBlocks } from "./document-validator.js";
import { canonicalize, readIfPresent } from "./project-adapter.js";

export const EVALS_PATH = ".sdd-flow/evals.edn";
const CONFIG_PATH = ".sdd-flow/config.json";
const REJECTIONS_PATH = ".sdd-flow/rejections.md";
const GRADUATION_MIN_CYCLES = 10;
const GRADUATION_MIN_CLEAN_PCT = 85;
const OUTCOMES = new Set(["pass", "critic-reject", "human-reject"]);
const KEYWORD_BODY = /^[A-Za-z0-9_.+-][A-Za-z0-9_.+*/:-]*$/u;

export async function recordStat(
  projectPath,
  outcome,
  { reasons = [], task = null, at = todayIso() } = {},
) {
  if (!OUTCOMES.has(outcome)) {
    throw new Error(`unknown stats outcome: ${String(outcome)} (expected pass, critic-reject, or human-reject)`);
  }
  const root = await existingDirectory(projectPath);
  await assertNoSymlinkPath(root, ".sdd-flow");
  await assertNoSymlinkPath(root, EVALS_PATH);

  const normalizedReasons = [...new Set(reasons.map(normalizeKeyword))];
  if (outcome === "pass" && normalizedReasons.length > 0) {
    throw new Error("stats pass does not accept failure reason tags");
  }
  if (outcome !== "pass" && normalizedReasons.length === 0) {
    throw new Error(`stats ${outcome} requires at least one :reason tag (e.g. sdd-flow stats ${outcome} :r-1)`);
  }
  const normalizedTask = task ? normalizeKeyword(task) : null;
  if (!/^\d{4}-\d{2}-\d{2}$/u.test(at)) {
    throw new Error(`invalid :at date: ${String(at)} (expected YYYY-MM-DD)`);
  }

  const parts = [`:at ${JSON.stringify(at)}`, `:outcome :${outcome}`];
  if (normalizedReasons.length > 0) {
    parts.push(`:on [${normalizedReasons.join(" ")}]`);
  }
  if (normalizedTask) {
    parts.push(`:task ${normalizedTask}`);
  }
  const line = `{${parts.join(" ")}}`;
  // Guarantee every appended line reads cleanly as Clojure data.
  readAll(line);

  const target = path.join(root, EVALS_PATH);
  await fs.mkdir(path.dirname(target), { recursive: true });
  await fs.appendFile(target, `${line}\n`, "utf8");
  return { action: "stats-recorded", root, file: EVALS_PATH, entry: line };
}

export async function reportStats(projectPath = ".", { last = null, text = false } = {}) {
  const root = await existingDirectory(projectPath);
  await assertNoSymlinkPath(root, ".sdd-flow");
  await assertNoSymlinkPath(root, EVALS_PATH);
  if (last !== null && (!Number.isInteger(last) || last < 1)) {
    throw new Error("--last requires a positive integer");
  }

  const evalEnabled = await loadEvalEnabled(root);
  const idToCategory = await loadRejectionCategories(root);
  const events = await loadEvalEvents(root);
  const cycles = groupEvalCycles(events);
  const all = summarizeCycles(cycles);
  const window = last !== null ? { last, ...summarizeCycles(cycles.slice(-last)) } : null;
  const source = window ? cycles.slice(-last) : cycles;
  const { byCategory, byTag } = summarizeHotspots(source, idToCategory);
  const sample = window
    ? window.audits >= GRADUATION_MIN_CYCLES
      ? window
      : null
    : cycles.length >= GRADUATION_MIN_CYCLES
      ? summarizeCycles(cycles.slice(-20))
      : null;
  const graduationReady = Boolean(
    evalEnabled && sample && sample.cleanPassRatePct >= GRADUATION_MIN_CLEAN_PCT,
  );
  const sampleCleanPct = sample ? sample.cleanPassRatePct : null;

  const data = {
    action: "stats-reported",
    root,
    file: EVALS_PATH,
    evalEnabled,
    graduationReady,
    sampleCleanPct,
    all,
    window,
    byCategory,
    byTag,
  };
  data.report = text ? renderText(data) : renderEdn(data);
  return data;
}

function normalizeKeyword(raw) {
  const clean = String(raw ?? "").trim().replace(/^:+/u, "");
  if (!clean || !KEYWORD_BODY.test(clean)) {
    throw new Error(`invalid keyword tag: ${String(raw)}`);
  }
  return `:${clean}`;
}

function todayIso() {
  return new Date().toISOString().slice(0, 10);
}

async function loadEvalEvents(root) {
  const raw = await readIfPresent(path.join(root, EVALS_PATH));
  if (!raw) {
    return [];
  }
  const events = [];
  const lines = raw.split(/\r?\n/u);
  for (let index = 0; index < lines.length; index += 1) {
    const trimmed = lines[index].trim();
    if (!trimmed || trimmed.startsWith(";")) {
      continue;
    }
    const forms = readAll(trimmed);
    for (const form of forms) {
      if (form.type !== "map") {
        throw new Error(`${EVALS_PATH}:${index + 1}: expected a map event`);
      }
      const outcomeNode = fieldOf(form, ":outcome");
      if (!outcomeNode || outcomeNode.type !== "keyword") {
        throw new Error(`${EVALS_PATH}:${index + 1}: missing keyword :outcome`);
      }
      const onNode = fieldOf(form, ":on");
      const reasons =
        onNode && (onNode.type === "vector" || onNode.type === "set")
          ? onNode.values.filter((v) => v.type === "keyword").map((v) => v.value)
          : [];
      events.push({
        outcome: outcomeNode.value,
        reasons,
      });
    }
  }
  return events;
}

async function loadRejectionCategories(root) {
  const map = new Map();
  const content = await readIfPresent(path.join(root, REJECTIONS_PATH));
  if (!content) {
    return map;
  }
  for (const block of markdownBlocks(content)) {
    if (block.kind !== "fence" || !block.closed || !block.text.trim()) {
      continue;
    }
    let forms;
    try {
      forms = readAll(block.text);
    } catch {
      continue;
    }
    for (const form of forms) {
      walk(form, (node) => {
        if (node.type !== "map") return;
        const id = fieldOf(node, ":id");
        const cat = fieldOf(node, ":category");
        if (id?.type === "keyword" && cat?.type === "keyword") {
          map.set(id.value, cat.value);
        }
      });
    }
  }
  return map;
}

function groupEvalCycles(events) {
  const cycles = [];
  for (const event of events) {
    if (event.outcome === ":pass" || event.outcome === ":critic-reject") {
      cycles.push([event]);
    } else if (event.outcome === ":human-reject") {
      const prev = cycles[cycles.length - 1];
      if (
        prev &&
        prev[0].outcome === ":pass" &&
        !prev.some((item) => item.outcome === ":human-reject")
      ) {
        prev.push(event);
      } else {
        cycles.push([event]);
      }
    }
  }
  return cycles;
}

function summarizeCycles(cycles) {
  let criticPasses = 0;
  let criticRejects = 0;
  let humanRejects = 0;
  for (const cycle of cycles) {
    for (const event of cycle) {
      if (event.outcome === ":pass") criticPasses += 1;
      else if (event.outcome === ":critic-reject") criticRejects += 1;
      else if (event.outcome === ":human-reject") humanRejects += 1;
    }
  }
  const audits = criticPasses + criticRejects;
  const cleanPasses = Math.max(0, criticPasses - humanRejects);
  const cleanPassRatePct = audits > 0 ? round1((cleanPasses / audits) * 100) : 0;
  const catchRatePct = audits > 0 ? round1((criticRejects / audits) * 100) : 0;
  const escapeRatePct = criticPasses > 0 ? round1((humanRejects / criticPasses) * 100) : 0;
  return {
    audits,
    criticRejects,
    criticPasses,
    humanRejects,
    cleanPasses,
    cleanPassRatePct,
    catchRatePct,
    escapeRatePct,
  };
}

function summarizeHotspots(cycles, idToCategory) {
  const catCounts = new Map();
  const tagCounts = new Map();

  for (const cycle of cycles) {
    for (const event of cycle) {
      if (event.outcome !== ":critic-reject" && event.outcome !== ":human-reject") {
        continue;
      }
      const bucket = event.outcome === ":critic-reject" ? "critic" : "human";
      const seenCategoriesInEvent = new Set();
      const seenTagsInEvent = new Set();
      for (const tag of event.reasons) {
        const category = idToCategory.get(tag) ?? tag;
        if (!seenTagsInEvent.has(tag)) {
          seenTagsInEvent.add(tag);
          const row = tagCounts.get(tag) ?? { tag, category, critic: 0, human: 0, total: 0 };
          row[bucket] += 1;
          row.total += 1;
          tagCounts.set(tag, row);
        }
        if (!seenCategoriesInEvent.has(category)) {
          seenCategoriesInEvent.add(category);
          const crow = catCounts.get(category) ?? { category, critic: 0, human: 0, total: 0 };
          crow[bucket] += 1;
          crow.total += 1;
          catCounts.set(category, crow);
        }
      }
    }
  }

  const sortRows = (rows, key) =>
    [...rows.values()].sort((a, b) => b.total - a.total || b.human - a.human || (a[key] < b[key] ? -1 : 1));
  return {
    byCategory: sortRows(catCounts, "category"),
    byTag: sortRows(tagCounts, "tag"),
  };
}

function round1(value) {
  return Math.round(value * 10) / 10;
}

function renderSummaryMap(s, extra = "") {
  return `{${extra}:audits ${s.audits} :critic-rejects ${s.criticRejects} :critic-passes ${s.criticPasses} :human-rejects ${s.humanRejects} :clean-passes ${s.cleanPasses} :clean-pass-rate-pct ${s.cleanPassRatePct} :catch-rate-pct ${s.catchRatePct} :escape-rate-pct ${s.escapeRatePct}}`;
}

function renderEdn(data) {
  const cats = data.byCategory
    .map((r) => `{:category ${r.category} :total ${r.total} :critic ${r.critic} :human ${r.human}}`)
    .join(" ");
  const tags = data.byTag
    .map((r) => `{:tag ${r.tag} :category ${r.category} :total ${r.total} :critic ${r.critic} :human ${r.human}}`)
    .join(" ");
  const lines = [
    `{:file ${JSON.stringify(data.file)}`,
    ` :eval ${data.evalEnabled ? ":on" : ":off"}`,
    ` :graduation-ready ${data.graduationReady}`,
    ` :all ${renderSummaryMap(data.all)}`,
  ];
  if (data.window) {
    lines.push(` :window ${renderSummaryMap(data.window, `:last ${data.window.last} `)}`);
  }
  lines.push(` :by-category [${cats}]`);
  lines.push(` :by-tag [${tags}]}`);
  return lines.join("\n");
}

function renderText(data) {
  const fmt = (label, s) =>
    `  ${label}: ${s.audits} audits | clean-pass: ${s.cleanPasses} (${s.cleanPassRatePct}%) | critic-reject: ${s.criticRejects} (catch ${s.catchRatePct}%) | pass: ${s.criticPasses} | human-reject: ${s.humanRejects} (escape ${s.escapeRatePct}%)`;
  const lines = [
    `stats: ${data.root} (${data.file}) [eval: ${data.evalEnabled ? "on" : "off"}]`,
    fmt("all-time", data.all),
  ];
  if (data.window) {
    lines.push(fmt(`last ${data.window.last}`, data.window));
  }
  if (data.graduationReady) {
    lines.push(
      `  hint: clean-pass rate ${data.sampleCleanPct}% (>= 85% over >= 10 cycles) — ready to distill rules (/sdd-critic categorize) or coast with 'sdd-flow eval off'`,
    );
  }
  if (data.byCategory.length > 0) {
    lines.push("  hotspots (by category):");
    for (const r of data.byCategory) {
      lines.push(`    ${r.category} — total ${r.total} (critic ${r.critic}, human ${r.human})`);
    }
  }
  return lines.join("\n");
}

async function loadEvalEnabled(root) {
  await assertNoSymlinkPath(root, CONFIG_PATH);
  const raw = await readIfPresent(path.join(root, CONFIG_PATH));
  if (!raw) return true;
  try {
    const parsed = JSON.parse(raw);
    return parsed.eval !== false;
  } catch {
    return true;
  }
}

function walk(node, visit) {
  visit(node);
  if (node.type === "list" || node.type === "vector" || node.type === "set" || node.type === "map") {
    for (const v of node.values) walk(v, visit);
  } else if (node.type === "metadata") {
    walk(node.metadata, visit);
    walk(node.value, visit);
  } else if (node.type === "quote") {
    walk(node.value, visit);
  }
}

function fieldOf(node, key) {
  if (node.type !== "map") return null;
  for (let i = 0; i + 1 < node.values.length; i += 2) {
    const k = node.values[i];
    const text = k.type === "string" ? k.value : canonicalize(k);
    if (text === key) return node.values[i + 1];
  }
  return null;
}

async function existingDirectory(projectPath) {
  const root = path.resolve(projectPath);
  let stat;
  try {
    stat = await fs.stat(root);
  } catch {
    stat = null;
  }
  if (!stat?.isDirectory()) {
    throw new Error(`project path is not an existing directory: ${root}`);
  }
  return fs.realpath(root);
}

async function assertNoSymlinkPath(root, relativePath) {
  const parts = relativePath.split("/");
  let current = root;
  for (const part of parts) {
    current = path.join(current, part);
    let stat;
    try {
      stat = await fs.lstat(current);
    } catch (error) {
      if (error.code === "ENOENT") return;
      throw error;
    }
    if (stat.isSymbolicLink()) {
      throw new Error(`path traverses a symbolic link: ${path.relative(root, current)}`);
    }
  }
}
