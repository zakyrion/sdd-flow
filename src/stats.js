import fs from "node:fs/promises";
import path from "node:path";
import { readAll } from "./clojure-reader.js";
import { evalModeOf } from "./core.js";
import { markdownBlocks } from "./document-validator.js";
import { canonicalize, readIfPresent } from "./project-adapter.js";

export const EVALS_PATH = ".sdd-flow/evals.edn";
const CONFIG_PATH = ".sdd-flow/config.json";
const REJECTIONS_PATH = ".sdd-flow/rejections.md";
// Distilled originals: events still name their ids.
const ARCHIVE_PATH = ".sdd-flow/rejections-archive.md";
const GRADUATION_MIN_CYCLES = 10;
const GRADUATION_WINDOW = 20;
const GRADUATION_MIN_CLEAN_PCT = 85;
export const OUTCOMES = new Set([
  "conform-pass",
  "conform-reject",
  "pass", // the critic's pass, named so since 0.7.1
  "critic-reject",
  "human-pass",
  "human-reject",
]);
const CONFORM_REASONS = new Set([":missing", ":partial", ":contradicts", ":invented", ":off-limits"]);
const KEYWORD_BODY = /^[A-Za-z0-9_.+-][A-Za-z0-9_.+*/:-]*$/u;

export async function recordStat(
  projectPath,
  outcome,
  { reasons = [], task = null, why = null, at = todayIso() } = {},
) {
  if (!OUTCOMES.has(outcome)) {
    throw new Error(`unknown stats outcome: ${String(outcome)} (expected ${[...OUTCOMES].join(", ")})`);
  }
  const root = await existingDirectory(projectPath);
  await assertNoSymlinkPath(root, ".sdd-flow");
  await assertNoSymlinkPath(root, EVALS_PATH);

  const isPass = outcome === "pass" || outcome.endsWith("-pass");
  const normalizedReasons = [...new Set(reasons.map(normalizeKeyword))];
  if (isPass && normalizedReasons.length > 0) {
    throw new Error(`stats ${outcome} does not accept failure reason tags`);
  }
  if (!isPass && normalizedReasons.length === 0) {
    throw new Error(`stats ${outcome} requires at least one :reason tag (e.g. sdd-flow stats ${outcome} :r-1)`);
  }
  const normalizedWhy = why === null ? "" : String(why).replace(/\s+/gu, " ").trim();
  if (isPass && normalizedWhy) {
    throw new Error(`stats ${outcome} does not accept --why`);
  }
  if (outcome === "conform-reject") {
    const unknown = normalizedReasons.filter((reason) => !CONFORM_REASONS.has(reason));
    if (unknown.length > 0) {
      throw new Error(`stats conform-reject reason must be one of ${[...CONFORM_REASONS].join(" ")}, got ${unknown.join(" ")}`);
    }
    if (!normalizedWhy) {
      throw new Error("stats conform-reject requires --why: what was not fulfilled, in one line");
    }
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
  if (normalizedWhy) {
    parts.push(`:why ${JSON.stringify(normalizedWhy)}`);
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

  const evalMode = await loadEvalMode(root);
  const { idToCategory, distilledAt } = await loadRejectionCategories(root);
  const events = await loadEvalEvents(root);
  const cycles = groupEvalCycles(events);
  const all = summarizeCycles(cycles);
  const window = last !== null ? { last, ...summarizeCycles(cycles.slice(-last)) } : null;
  const source = window ? cycles.slice(-last) : cycles;
  const { byCategory, byTag } = summarizeHotspots(source, idToCategory, distilledAt);
  const judged = source.filter(isJudged).slice(-(last ?? GRADUATION_WINDOW));
  const sample = judged.length >= GRADUATION_MIN_CYCLES ? summarizeCycles(judged) : null;
  const graduationReady = Boolean(
    evalMode === "on" && sample && sample.cleanPassRatePct >= GRADUATION_MIN_CLEAN_PCT,
  );
  const sampleCleanPct = sample ? sample.cleanPassRatePct : null;

  const data = {
    action: "stats-reported",
    root,
    file: EVALS_PATH,
    evalMode,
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
      const taskNode = fieldOf(form, ":task");
      events.push({
        outcome: outcomeNode.value,
        at: fieldOf(form, ":at")?.value ?? null,
        task: taskNode?.type === "keyword" ? taskNode.value : null,
        reasons,
      });
    }
  }
  return events;
}

async function loadRejectionCategories(root) {
  const idToCategory = new Map();
  const distilledAt = new Map();
  const blocks = [];
  for (const file of [ARCHIVE_PATH, REJECTIONS_PATH]) {
    const content = await readIfPresent(path.join(root, file));
    if (content) blocks.push(...markdownBlocks(content));
  }
  for (const block of blocks) {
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
          // The live log wins: distilling may have unified the category.
          idToCategory.set(id.value, cat.value);
          const from = fieldOf(node, ":from");
          if (from?.type === "vector") {
            for (const item of from.values) {
              if (item.type === "keyword") idToCategory.set(item.value, cat.value);
            }
          }
          const at = fieldOf(node, ":distilled-at");
          if (at?.type === "string") distilledAt.set(cat.value, at.value);
        }
      });
    }
  }
  return { idToCategory, distilledAt };
}

const STAGE_OF = {
  ":conform-pass": "conform",
  ":conform-reject": "conform",
  ":pass": "critic",
  ":critic-reject": "critic",
  ":human-pass": "human",
  ":human-reject": "human",
};

// One cycle is one attempt at one task: conformance, then the critic, then the
// owner. An event joins the latest cycle of its own task while that cycle still
// waits for its stage; otherwise it opens a cycle of its own. An event without
// a task joins the latest cycle of all; a critic's event only if that
// one has no task either.
function groupEvalCycles(events) {
  const cycles = [];
  for (const event of events) {
    const stage = STAGE_OF[event.outcome];
    if (!stage) continue;
    const verdict = event.outcome.endsWith("-reject") ? "reject" : "pass";
    let cycle = null;
    if (stage !== "conform") {
      const candidate =
        event.task === null
          ? cycles.at(-1)
          : cycles.findLast((item) => item.task === event.task);
      if (candidate && awaits(candidate, stage, verdict, event.task)) {
        cycle = candidate;
      }
    }
    if (!cycle) {
      cycle = { task: event.task, conform: null, critic: null, human: null, events: [] };
      cycles.push(cycle);
    }
    cycle[stage] = verdict;
    cycle.events.push(event);
  }
  return cycles;
}

function awaits(cycle, stage, verdict, task) {
  if (cycle.conform === "reject" || cycle.critic === "reject") return false;
  if (stage === "critic") {
    return cycle.task === task && cycle.conform === "pass" && cycle.critic === null && cycle.human === null;
  }
  if (cycle.conform === null && cycle.critic === null) return false;
  // The owner may take an acceptance back; a rejection stands until a new audit.
  return cycle.human === null || (cycle.human === "pass" && verdict === "reject");
}

// A critic's pass nobody looked at proves nothing, so it is counted apart.
function isJudged(cycle) {
  return cycle.critic === "reject" || (cycle.critic === "pass" && cycle.human !== null);
}

function summarizeCycles(cycles) {
  const count = (test) => cycles.filter(test).length;
  const conformPasses = count((c) => c.conform === "pass");
  const conformRejects = count((c) => c.conform === "reject");
  const criticPasses = count((c) => c.critic === "pass");
  const criticRejects = count((c) => c.critic === "reject");
  const humanPasses = count((c) => c.human === "pass");
  const humanRejects = count((c) => c.human === "reject");
  const audits = criticPasses + criticRejects;
  const cleanPasses = count((c) => c.critic === "pass" && c.human === "pass");
  const escaped = count((c) => c.critic === "pass" && c.human === "reject");
  const judged = count(isJudged);
  const pct = (part, whole) => (whole > 0 ? round1((part / whole) * 100) : 0);
  return {
    conformPasses,
    conformRejects,
    audits,
    criticRejects,
    criticPasses,
    humanPasses,
    humanRejects,
    unjudged: audits - judged,
    cleanPasses,
    cleanPassRatePct: pct(cleanPasses, judged),
    catchRatePct: pct(criticRejects, audits),
    escapeRatePct: pct(escaped, cleanPasses + escaped),
  };
}

function summarizeHotspots(cycles, idToCategory, distilledAt) {
  const catCounts = new Map();
  const tagCounts = new Map();

  for (const cycle of cycles) {
    for (const event of cycle.events) {
      if (!event.outcome.endsWith("-reject")) {
        continue;
      }
      const bucket = event.outcome.slice(1, -"-reject".length);
      const seenCategoriesInEvent = new Set();
      const seenTagsInEvent = new Set();
      for (const tag of event.reasons) {
        const category = idToCategory.get(tag) ?? tag;
        if (!seenTagsInEvent.has(tag)) {
          seenTagsInEvent.add(tag);
          const row = tagCounts.get(tag) ?? { tag, category, conform: 0, critic: 0, human: 0, total: 0 };
          row[bucket] += 1;
          row.total += 1;
          tagCounts.set(tag, row);
        }
        if (!seenCategoriesInEvent.has(category)) {
          seenCategoriesInEvent.add(category);
          const crow = catCounts.get(category) ?? { category, conform: 0, critic: 0, human: 0, total: 0 };
          crow[bucket] += 1;
          crow.total += 1;
          // The day of distilling itself holds the rejections that caused it.
          const since = distilledAt.get(category);
          if (since && event.at && event.at > since) {
            crow.sinceBan ??= { critic: 0, human: 0 };
            if (bucket !== "conform") crow.sinceBan[bucket] += 1;
          }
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
  return `{${extra}:conform-passes ${s.conformPasses} :conform-rejects ${s.conformRejects} :audits ${s.audits} :critic-rejects ${s.criticRejects} :critic-passes ${s.criticPasses} :human-passes ${s.humanPasses} :human-rejects ${s.humanRejects} :unjudged ${s.unjudged} :clean-passes ${s.cleanPasses} :clean-pass-rate-pct ${s.cleanPassRatePct} :catch-rate-pct ${s.catchRatePct} :escape-rate-pct ${s.escapeRatePct}}`;
}

function renderEdn(data) {
  const cats = data.byCategory
    .map((r) => `{:category ${r.category} :total ${r.total} :conform ${r.conform} :critic ${r.critic} :human ${r.human}${r.sinceBan ? ` :since-ban {:critic ${r.sinceBan.critic} :human ${r.sinceBan.human}}` : ""}}`)
    .join(" ");
  const tags = data.byTag
    .map((r) => `{:tag ${r.tag} :category ${r.category} :total ${r.total} :conform ${r.conform} :critic ${r.critic} :human ${r.human}}`)
    .join(" ");
  const lines = [
    `{:file ${JSON.stringify(data.file)}`,
    ` :eval :${data.evalMode}`,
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
    `  ${label}: conform: ${s.conformPasses} pass, ${s.conformRejects} reject | ${s.audits} audits | clean-pass: ${s.cleanPasses} (${s.cleanPassRatePct}% of judged, ${s.unjudged} unjudged) | critic-reject: ${s.criticRejects} (catch ${s.catchRatePct}%) | pass: ${s.criticPasses} | human-pass: ${s.humanPasses} | human-reject: ${s.humanRejects} (escape ${s.escapeRatePct}%)`;
  const lines = [
    `stats: ${data.root} (${data.file}) [eval: ${data.evalMode}]`,
    fmt("all-time", data.all),
  ];
  if (data.window) {
    lines.push(fmt(`last ${data.window.last}`, data.window));
  }
  if (data.graduationReady) {
    lines.push(
      `  hint: clean-pass rate ${data.sampleCleanPct}% (>= 85% over >= 10 cycles) — ready to distill rules (/sdd-distill) or keep conformance alone with 'sdd-flow eval conform'`,
    );
  }
  if (data.byCategory.length > 0) {
    lines.push("  hotspots (by category):");
    for (const r of data.byCategory) {
      lines.push(`    ${r.category} — total ${r.total} (conform ${r.conform}, critic ${r.critic}, human ${r.human})${r.sinceBan ? ` — returned after its ban: critic ${r.sinceBan.critic}, human ${r.sinceBan.human}` : ""}`);
    }
  }
  return lines.join("\n");
}

async function loadEvalMode(root) {
  await assertNoSymlinkPath(root, CONFIG_PATH);
  const raw = await readIfPresent(path.join(root, CONFIG_PATH));
  if (!raw) return "on";
  try {
    return evalModeOf(JSON.parse(raw)) ?? "on";
  } catch {
    return "on";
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
