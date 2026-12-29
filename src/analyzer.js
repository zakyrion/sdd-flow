// The analyzer — one target walked into diagnostics and the report the CLI
// prints. The target is a task folder or one document; the walk is the same
// for both: read every markdown document, split it into fences, read every
// fence with positions, and tally the rules that need only the form.
//
// Since 0.5.0 lint knows no document kinds. The staged cascade's schemas —
// the S1, S2, CONTEXT and living-S2 tallies — were retired with the stages:
// on real cascades most of their output measured distance from a template.

import fs from "node:fs/promises";
import path from "node:path";
import { RULES } from "./analyzer-rules.js";
import { ClojureReaderError, readAll } from "./clojure-reader.js";
import { markdownBlocks } from "./document-validator.js";
import { canonicalize, readIfPresent } from "./project-adapter.js";

export async function lint(target, options = {}) {
  const textMode = options.text === true;
  const documents = [];
  const fences = [];
  const diagnostics = [];

  const templateMode = templateModeOf(target);
  await resolveTarget(target, documents);
  splitFences(documents, fences);
  readFences(fences, diagnostics);
  checkForms(fences, templateMode, diagnostics);
  if (!templateMode) {
    await checkWasClosedBy(documents, fences, diagnostics);
  }
  orderDiagnostics(documents, diagnostics);
  const report = render(diagnostics, textMode);

  return { action: "linted", diagnostics, report };
}

function templateModeOf(target) {
  return path
    .resolve(target)
    .split(path.sep)
    .some((segment) => segment === "templates");
}

// A folder is read as its markdown documents, FLOW.md first, then by name —
// the report follows the same order.
async function resolveTarget(target, documents) {
  const resolved = path.resolve(target);
  let stats;
  try {
    stats = await fs.stat(resolved);
  } catch {
    throw new Error(`lint target does not exist: ${resolved}`);
  }

  const files = [];
  if (stats.isDirectory()) {
    // The same folder reached through a symlink lints under one path.
    const folder = await fs.realpath(resolved);
    const rank = (name) => (name === "OPERATION.md" ? 0 : name === "FLOW.md" ? 1 : 2);
    const names = (await fs.readdir(folder, { withFileTypes: true }))
      .filter((entry) => entry.isFile() && entry.name.endsWith(".md"))
      .map((entry) => entry.name)
      .sort((left, right) => {
        const byRank = rank(left) - rank(right);
        if (byRank !== 0) {
          return byRank;
        }
        return left < right ? -1 : left > right ? 1 : 0;
      });
    for (const name of names) {
      files.push(path.join(folder, name));
    }
  } else {
    files.push(resolved);
  }

  for (const file of files) {
    const source = await readIfPresent(file);
    if (source !== null) {
      documents.push({ path: file, source });
    }
  }

  if (documents.length === 0) {
    throw new Error(`lint target holds no artifact: ${resolved}`);
  }
}

function splitFences(documents, fences) {
  for (const document of documents) {
    let heading = null;
    for (const block of markdownBlocks(document.source)) {
      if (block.kind === "heading") {
        heading = block.text.trim();
      } else if (block.kind === "fence") {
        fences.push({ document, heading, line: block.line, source: block.text });
      }
    }
  }
}

function readFences(fences, diagnostics) {
  for (const fence of fences) {
    if (fence.source.trim() === "") {
      addDiagnostic(
        diagnostics,
        ":reader/empty-fence",
        fence.document.path,
        fence.line,
        "the fence holds only whitespace",
      );
      continue;
    }
    try {
      fence.forms = readAll(fence.source, { positions: true });
    } catch (error) {
      if (!(error instanceof ClojureReaderError)) {
        throw error;
      }
      fence.error = error;
      addDiagnostic(
        diagnostics,
        ":reader/parse",
        fence.document.path,
        fence.line + error.line,
        error.message,
      );
    }
  }
}

function addDiagnostic(diagnostics, ruleId, file, line, reason) {
  const row = RULES.find((candidate) => candidate.rule === ruleId);
  if (!row) {
    // The catalogue and this module are one unit: an unknown id is a
    // programming error, not an input.
    throw new Error(`no rule row for ${ruleId}`);
  }
  diagnostics.push({ rule: ruleId, severity: row.severity, file, line, reason });
}

function lineOf(fence, node) {
  let newlines = 0;
  for (let index = 0; index < node.start; index += 1) {
    if (fence.source[index] === "\n") {
      newlines += 1;
    }
  }
  return fence.line + 1 + newlines;
}


function checkForms(fences, templateMode, diagnostics) {
  for (const fence of fences) {
    if (!fence.forms) {
      continue;
    }
    for (const form of fence.forms) {
      walkForm(form, (node) => {
        if (node.type === "metadata") {
          checkMetadataNode(node, fence, diagnostics);
        } else if (node.type === "map") {
          checkMapNode(node, fence, templateMode, diagnostics);
        } else if (node.type === "list") {
          checkListNode(node, fence, diagnostics);
        } else if (node.type === "vector") {
          checkVectorNode(node, fence, diagnostics);
        } else if (
          node.type === "symbol" ||
          node.type === "keyword" ||
          node.type === "string"
        ) {
          checkAtomNode(node, fence, templateMode, diagnostics);
        }
      });
    }
  }
}

function walkForm(node, visit) {
  visit(node);
  if (
    node.type === "list" ||
    node.type === "vector" ||
    node.type === "set" ||
    node.type === "map"
  ) {
    for (const value of node.values) {
      walkForm(value, visit);
    }
  } else if (node.type === "metadata") {
    walkForm(node.metadata, visit);
    walkForm(node.value, visit);
  } else if (node.type === "quote") {
    walkForm(node.value, visit);
  }
}

function checkMetadataNode(node, fence, diagnostics) {
  if (node.value.type === "keyword") {
    addDiagnostic(
      diagnostics,
      ":form/metadata-on-keyword",
      fence.document.path,
      lineOf(fence, node),
      `the keyword ${node.value.value} carries no metadata`,
    );
  } else if (node.value.type === "string") {
    addDiagnostic(
      diagnostics,
      ":form/metadata-on-string",
      fence.document.path,
      lineOf(fence, node),
      `the string ${canonicalize(node.value)} carries no metadata`,
    );
  }
}

function checkMapNode(node, fence, templateMode, diagnostics) {
  // ── duplicate keys, and the confidence range wherever a rating stands
  const seen = new Set();
  for (let index = 0; index + 1 < node.values.length; index += 2) {
    const key = node.values[index];
    const value = node.values[index + 1];
    const text = canonicalize(key);
    if (seen.has(text)) {
      addDiagnostic(
        diagnostics,
        ":form/duplicate-key",
        fence.document.path,
        lineOf(fence, key),
        `the key ${text} stands twice in one map`,
      );
    }
    seen.add(text);
    if (text === ":confidence" && !isRating(value)) {
      addDiagnostic(
        diagnostics,
        ":form/confidence-range",
        fence.document.path,
        lineOf(fence, value),
        `:confidence ${canonicalize(value)} is not an integer from 0 to 100`,
      );
    }
  }

  checkRegisterEntry(node, fence, diagnostics);
  checkProgressMap(node, fence, diagnostics);
  if (!templateMode) {
    checkProvenanceEntry(node, fence, diagnostics);
    checkAlgorithmTally(node, fence, diagnostics);
  }
}

// A register entry is recognized by its shape — an integer :id, the number
// the owner answers with, beside a :status. An older entry keyed by
// :decision is left as it stands.
function isRegisterEntry(node) {
  return integerOf(fieldOf(node, ":id")) !== null && fieldOf(node, ":status") !== null;
}

function integerOf(node) {
  return node && node.type === "number" && /^\d+$/u.test(node.value) ? Number(node.value) : null;
}

function checkRegisterEntry(node, fence, diagnostics) {
  if (!isRegisterEntry(node)) {
    return;
  }
  const letters = new Set();
  const options = fieldOf(node, ":options");
  if (options && options.type === "vector") {
    for (const option of options.values) {
      const letter = fieldOf(option, ":id");
      if (!letter || letter.type !== "keyword" || !fieldOf(option, ":confidence")) {
        addDiagnostic(
          diagnostics,
          ":register/option-shape",
          fence.document.path,
          lineOf(fence, option),
          "an option of this entry carries no letter under :id or no :confidence — the owner cannot answer with it",
        );
      }
      if (letter && letter.type === "keyword") {
        letters.add(letter.value);
      }
    }
  }

  const chosen = fieldOf(node, ":chosen");
  if (chosen && chosen.type === "keyword" && !letters.has(chosen.value)) {
    addDiagnostic(
      diagnostics,
      ":register/chosen-unknown",
      fence.document.path,
      lineOf(fence, chosen),
      `:chosen ${chosen.value} names no option of this entry`,
    );
  }

  const status = fieldOf(node, ":status");
  const quote = fieldOf(node, ":verified-by");
  if (
    status.type === "keyword" &&
    status.value === ":confirmed" &&
    (!quote || quote.type !== "string" || quote.value.trim() === "")
  ) {
    addDiagnostic(
      diagnostics,
      ":register/confirmed-unquoted",
      fence.document.path,
      lineOf(fence, node),
      "a confirmed entry carries no :verified-by quoting the owner",
    );
  }
  if (
    status.type === "keyword" &&
    status.value === ":open" &&
    chosen !== null &&
    !(chosen.type === "symbol" && chosen.value === "?")
  ) {
    addDiagnostic(
      diagnostics,
      ":register/chosen-open",
      fence.document.path,
      lineOf(fence, node),
      "an :open register entry already carries :chosen — close :status to :confirmed or :auto",
    );
  }
}

function isRating(node) {
  return (
    node.type === "number" &&
    /^\d+$/u.test(node.value) &&
    Number(node.value) >= 0 &&
    Number(node.value) <= 100
  );
}

function fieldOf(node, key) {
  if (node.type !== "map") {
    return null;
  }
  for (let index = 0; index + 1 < node.values.length; index += 2) {
    if (textOf(node.values[index]) === key) {
      return node.values[index + 1];
    }
  }
  return null;
}

function textOf(node) {
  return node.type === "string" ? node.value : canonicalize(node);
}

function checkListNode(node, fence, diagnostics) {
  if (node.values.length === 0) {
    return;
  }
  const head = node.values[0];
  const rest = node.values.slice(1);
  const line = lineOf(fence, node);
  const named = head.type === "symbol" ? head.value : head.type === "keyword" ? head.value : null;

  if (named === "when") {
    const second = rest[1];
    const thenShaped =
      second &&
      second.type === "list" &&
      second.values[0]?.type === "keyword" &&
      second.values[0].value === ":then";
    if (rest.length !== 2 || !thenShaped) {
      addDiagnostic(
        diagnostics,
        ":form/when-shape",
        fence.document.path,
        line,
        "when takes one condition and one (:then …) node",
      );
    }
    return;
  }

  if (named === "cond") {
    const elseAt = rest
      .map((form, index) => (form.type === "keyword" && form.value === ":else" ? index : -1))
      .filter((index) => index >= 0);
    const misplaced = elseAt.length > 1 || elseAt.some((index) => index !== rest.length - 2);
    if (rest.length % 2 !== 0 || misplaced) {
      addDiagnostic(
        diagnostics,
        ":form/cond-shape",
        fence.document.path,
        line,
        "cond takes test/result pairs, with :else at most once and only as the last test",
      );
    }
    return;
  }

  if (named === "and" || named === "or") {
    const acts = rest.some(
      (form) =>
        form.type === "list" &&
        form.values[0] &&
        ((form.values[0].type === "keyword" && form.values[0].value === ":then") ||
          (form.values[0].type === "symbol" && form.values[0].value.endsWith("!"))),
    );
    if (rest.length === 0 || acts) {
      addDiagnostic(
        diagnostics,
        ":form/and-or-shape",
        fence.document.path,
        line,
        `${named} holds conditions only, and at least one`,
      );
    }
    return;
  }

  if (named === ":then" && rest.length === 0) {
    addDiagnostic(
      diagnostics,
      ":form/then-shape",
      fence.document.path,
      line,
      ":then holds one or more ordered actions",
    );
  }
}

function checkVectorNode(node, fence, diagnostics) {
  checkMissionsVector(node, fence, templateModeOf(fence.document.path), diagnostics);
  for (const key of [":id", ":decision", ":part"]) {
    const seen = new Set();
    for (const child of node.values) {
      const value = fieldOf(child, key);
      if (!value || value.type !== "keyword") {
        continue;
      }
      if (key === ":part" && !fieldOf(child, ":carries")) {
        continue;
      }
      const text = textOf(value);
      if (seen.has(text)) {
        addDiagnostic(
          diagnostics,
          ":form/duplicate-id",
          fence.document.path,
          lineOf(fence, child),
          `${key} ${text} stands twice in one vector`,
        );
      }
      seen.add(text);
    }
  }

  // ── the register: a number stands once per round, and a later round
  //    names its new fact and follows an earlier one
  const numbered = node.values
    .map((child) => ({ child, id: integerOf(fieldOf(child, ":id")), round: fieldOf(child, ":round") }))
    .filter((entry) => entry.id !== null);
  const rounds = new Set();
  for (const entry of numbered) {
    const round = entry.round ? integerOf(entry.round) ?? 1 : 1;
    const key = `${entry.id}@${round}`;
    if (rounds.has(key)) {
      addDiagnostic(
        diagnostics,
        ":form/duplicate-id",
        fence.document.path,
        lineOf(fence, entry.child),
        `:id ${entry.id} stands twice in one vector at round ${round}`,
      );
    }
    rounds.add(key);
  }
  for (const entry of numbered) {
    if (!entry.round) {
      continue;
    }
    const round = integerOf(entry.round) ?? 1;
    const fact = fieldOf(entry.child, ":new-fact");
    const earlier = numbered.some(
      (other) => other.id === entry.id && (other.round ? integerOf(other.round) ?? 1 : 1) < round,
    );
    if (!fact || fact.type !== "string" || fact.value.trim() === "") {
      addDiagnostic(
        diagnostics,
        ":register/revisit-shape",
        fence.document.path,
        lineOf(fence, entry.child),
        `round ${round} of :id ${entry.id} names no :new-fact — a revisit says what is new`,
      );
    }
    if (!earlier) {
      addDiagnostic(
        diagnostics,
        ":register/revisit-shape",
        fence.document.path,
        lineOf(fence, entry.child),
        `round ${round} of :id ${entry.id} follows no earlier round of the same number`,
      );
    }
  }
}

function checkAtomNode(node, fence, templateMode, diagnostics) {
  if (templateMode) {
    return;
  }
  // A keyword's name is its text after the leading colon, so :<x> is a
  // placeholder and :x is not.
  const name = node.type === "keyword" ? node.value.slice(1) : node.value;
  if (name.length > 1 && name.startsWith("<") && name.endsWith(">")) {
    addDiagnostic(
      diagnostics,
      ":form/placeholder",
      fence.document.path,
      lineOf(fence, node),
      `${name} is a template placeholder`,
    );
  }
  if (node.type === "symbol" && node.value === "?") {
    addDiagnostic(
      diagnostics,
      ":form/open-value",
      fence.document.path,
      lineOf(fence, node),
      "an open value ? still stands here",
    );
  }
}

function orderDiagnostics(documents, diagnostics) {
  const order = new Map(documents.map((document, index) => [document.path, index]));
  const last = documents.length;
  diagnostics.sort((left, right) => {
    const byFile = (order.get(left.file) ?? last) - (order.get(right.file) ?? last);
    if (byFile !== 0) {
      return byFile;
    }
    if (left.line !== right.line) {
      return left.line - right.line;
    }
    if (left.rule !== right.rule) {
      return left.rule < right.rule ? -1 : 1;
    }
    if (left.reason !== right.reason) {
      return left.reason < right.reason ? -1 : 1;
    }
    return 0;
  });
}

function render(diagnostics, textMode) {
  if (textMode) {
    return diagnostics
      .map(
        (diagnostic) =>
          `${diagnostic.file}:${diagnostic.line}:${diagnostic.severity} ${diagnostic.rule} - ${diagnostic.reason}`,
      )
      .join("\n");
  }
  if (diagnostics.length === 0) {
    return "[]";
  }
  const rows = diagnostics.map(
    (diagnostic) =>
      `{:rule ${diagnostic.rule} :severity ${diagnostic.severity} :file ${JSON.stringify(diagnostic.file)} :line ${diagnostic.line} :reason ${JSON.stringify(diagnostic.reason)}}`,
  );
  return `[${rows.join("\n ")}]`;
}


function isPlaceholderText(text) {
  const clean = text.startsWith(":") ? text.slice(1) : text;
  return clean.length > 1 && clean.startsWith("<") && clean.endsWith(">");
}

const ALLOWED_PROGRESS_KEYS = new Set([
  ":status",
  ":completed",
  ":current",
  ":remaining",
  ":stage",
  ":variant",
  ":mode",
  ":next",
  ":next-invocation",
  ":blocker",
  ":blocked-by",
  ":operation",
  ":active-mission",
  ":resume-context",
]);

function checkProgressMap(node, fence, diagnostics) {
  if (fence.heading !== "Progress") {
    return;
  }
  if (
    fieldOf(node, ":status") === null &&
    fieldOf(node, ":resume-context") === null &&
    fieldOf(node, ":stage") === null
  ) {
    return;
  }
  for (let index = 0; index + 1 < node.values.length; index += 2) {
    const key = node.values[index];
    const text = canonicalize(key);
    if (!ALLOWED_PROGRESS_KEYS.has(text)) {
      addDiagnostic(
        diagnostics,
        ":form/progress-shape",
        fence.document.path,
        lineOf(fence, key),
        `key ${text} is not a # Progress field — record per-item history in # Missions or # Completed instead of a diary in # Progress`,
      );
    }
  }
}

const ALLOWED_MISSION_STATUSES = new Set([":pending", ":active", ":done", ":dropped"]);

function checkMissionsVector(node, fence, templateMode, diagnostics) {
  const hasMission = node.values.some(
    (child) => child.type === "map" && fieldOf(child, ":mission") !== null,
  );
  if (!hasMission) {
    return;
  }
  const seenIds = new Set();
  let activeCount = 0;
  for (const child of node.values) {
    if (child.type !== "map" || fieldOf(child, ":mission") === null) {
      addDiagnostic(
        diagnostics,
        ":form/missions-shape",
        fence.document.path,
        lineOf(fence, child),
        "every entry in a # Missions vector must be a map carrying :mission, :goal, and :status",
      );
      continue;
    }
    const missionId = fieldOf(child, ":mission");
    const goal = fieldOf(child, ":goal");
    const status = fieldOf(child, ":status");
    if (missionId.type !== "keyword") {
      addDiagnostic(
        diagnostics,
        ":form/missions-shape",
        fence.document.path,
        lineOf(fence, missionId),
        ":mission must be a keyword identifier",
      );
    } else {
      if (seenIds.has(missionId.value)) {
        addDiagnostic(
          diagnostics,
          ":form/missions-shape",
          fence.document.path,
          lineOf(fence, missionId),
          `:mission ${missionId.value} stands twice in one # Missions vector`,
        );
      }
      seenIds.add(missionId.value);
    }
    const goalOpenInTemplate =
      templateMode &&
      goal &&
      ((goal.type === "symbol" && goal.value === "?") || isPlaceholderText(textOf(goal)));
    if (!goalOpenInTemplate && (!goal || goal.type !== "string" || goal.value.trim() === "")) {
      addDiagnostic(
        diagnostics,
        ":form/missions-shape",
        fence.document.path,
        lineOf(fence, child),
        "a mission entry carries no non-empty string under :goal",
      );
    }
    if (!status || status.type !== "keyword" || !ALLOWED_MISSION_STATUSES.has(status.value)) {
      addDiagnostic(
        diagnostics,
        ":form/missions-shape",
        fence.document.path,
        lineOf(fence, status ?? child),
        ":status of a mission entry must be one of :pending, :active, :done, :dropped",
      );
    } else if (status.value === ":active") {
      activeCount += 1;
      if (activeCount > 1) {
        addDiagnostic(
          diagnostics,
          ":form/missions-shape",
          fence.document.path,
          lineOf(fence, status),
          "more than one sub-mission carries :status :active — at most one sub-mission is active at a time",
        );
      }
    }
  }
}

function checkProvenanceEntry(node, fence, diagnostics) {
  const isFinding = fieldOf(node, ":finding") !== null && fieldOf(node, ":fact") !== null;
  const isAttempt = fieldOf(node, ":approach") !== null && fieldOf(node, ":dropped-because") !== null;
  if (!isFinding && !isAttempt) {
    return;
  }
  const anchor = isFinding ? fieldOf(node, ":fact") : fieldOf(node, ":approach");
  if (anchor && ((anchor.type === "symbol" && anchor.value === "?") || isPlaceholderText(textOf(anchor)))) {
    return;
  }
  const verifiedBy = fieldOf(node, ":verified-by") ?? fieldOf(node, ":source");
  if (!verifiedBy || verifiedBy.type !== "string" || verifiedBy.value.trim() === "") {
    addDiagnostic(
      diagnostics,
      ":provenance/missing-ground",
      fence.document.path,
      lineOf(fence, node),
      isFinding
        ? "a finding carries no :verified-by or :source stating how it was established"
        : "an attempted approach carries no :verified-by stating how its failure was observed",
    );
  }
}

function checkAlgorithmTally(node, fence, diagnostics) {
  const dataNode = fieldOf(node, ":data");
  const flowNode = fieldOf(node, ":flow");
  if (
    !dataNode ||
    dataNode.type !== "map" ||
    !flowNode ||
    flowNode.type !== "list" ||
    (!fieldOf(node, ":makes") && !fieldOf(node, ":criterion"))
  ) {
    return;
  }

  const declared = new Map();
  for (let i = 0; i + 1 < dataNode.values.length; i += 2) {
    const k = dataNode.values[i];
    if (k.type !== "keyword") continue;
    if (isPlaceholderText(k.value)) return;
    declared.set(k.value, k);
  }
  if (declared.size === 0) {
    return;
  }

  const used = new Set();
  let sawStepDetail = false;
  walkForm(flowNode, (sub) => {
    if (sub.type !== "map") return;
    for (const key of [":reads", ":writes"]) {
      const col = fieldOf(sub, key);
      if (!col || (col.type !== "set" && col.type !== "vector")) continue;
      sawStepDetail = true;
      for (const item of col.values) {
        if (item.type !== "keyword" || item.value === ":none" || isPlaceholderText(item.value)) {
          continue;
        }
        used.add(item.value);
        if (!declared.has(item.value)) {
          addDiagnostic(
            diagnostics,
            ":tally/undeclared-data",
            fence.document.path,
            lineOf(fence, item),
            `${item.value} in ${key} has no entry in :data`,
          );
        }
      }
    }
  });

  if (sawStepDetail) {
    for (const [keyName, keyNode] of declared) {
      if (!used.has(keyName)) {
        addDiagnostic(
          diagnostics,
          ":tally/orphan-data",
          fence.document.path,
          lineOf(fence, keyNode),
          `${keyName} in :data is touched by no step's :reads or :writes`,
        );
      }
    }
  }
}


function unwrapMeta(node) {
  return node && node.type === "metadata" ? unwrapMeta(node.value) : node;
}

// The confirmed ids of every register a set of fences holds.
function confirmedIdsOf(fences) {
  const confirmed = new Set();
  let hasRegister = false;
  for (const fence of fences) {
    for (const form of fence.forms ?? []) {
      walkForm(form, (node) => {
        if (node.type !== "map" || !isRegisterEntry(node)) return;
        hasRegister = true;
        const status = fieldOf(node, ":status");
        const id = integerOf(fieldOf(node, ":id"));
        if (id !== null && status && status.type === "keyword" && status.value === ":confirmed") {
          confirmed.add(id);
        }
      });
    }
  }
  return { confirmed, hasRegister };
}

// An operation is one large thing cut into sub-missions, and the round of
// questions that opens a sub-mission is answered in the operation's register.
// A sub-mission stands at <OP>/<MISSION>/FLOW.md, so its operation is read
// from <OP>/OPERATION.md; null when that file is out of sight.
async function operationRegisterOf(document) {
  const file = path.join(path.dirname(path.dirname(document.path)), "OPERATION.md");
  if (file === document.path) return null;
  const source = await readIfPresent(file);
  if (source === null) return null;
  const fences = [];
  splitFences([{ path: file, source }], fences);
  readFences(fences, []);
  return confirmedIdsOf(fences);
}

// A turn of sdd-restate carries no list of answers: the contract it wrote is
// whole. What it may carry is one number, :closed-by — the register entry
// with the owner's word on the new text. The audit reads the answers given
// after that entry one by one, so the number has to be a confirmed entry.
async function checkWasClosedBy(documents, fences, diagnostics) {
  const report = (document, fence, node, reason) =>
    addDiagnostic(diagnostics, ":register/was-closed-by", document.path, lineOf(fence, node), reason);

  for (const document of documents) {
    const docFences = fences.filter((f) => f.document === document && f.forms);
    const own = confirmedIdsOf(docFences);
    const contracts = [];

    for (const fence of docFences) {
      for (const form of fence.forms) {
        walkForm(form, (node) => {
          if (node.type !== "map") return;
          const task = fieldOf(node, ":task");
          const operation = unwrapMeta(fieldOf(node, ":operation"));
          const subject = task ?? operation;
          const rawWas = fieldOf(node, ":was");
          if (subject && subject.type === "keyword" && rawWas) {
            const wasNode = unwrapMeta(rawWas);
            if (wasNode.type === "symbol" && wasNode.value === "?") return;
            const inOperation = Boolean(task && operation && !(operation.type === "symbol" && operation.value === "?"));
            contracts.push({ fence, wasNode, inOperation });
          }
        });
      }
    }

    for (const { fence, wasNode, inOperation } of contracts) {
      if (wasNode.type !== "vector" || wasNode.values.length === 0) {
        report(document, fence, wasNode, ":was on a contract or operation must be a non-empty vector of turn maps");
        continue;
      }

      const closing = [];
      for (const entry of wasNode.values) {
        if (entry.type !== "map") {
          report(document, fence, entry, "every :was turn must be a map");
          continue;
        }
        const closedBy = fieldOf(entry, ":closed-by");
        if (!closedBy) continue; // a draft still waits for the owner's word
        const id = integerOf(closedBy);
        if (id === null) {
          report(document, fence, closedBy, `:closed-by holds ${canonicalize(closedBy)} instead of the integer :id of a register entry`);
          continue;
        }
        closing.push({ id, node: closedBy });
      }
      if (closing.length === 0) continue;

      // The round that opens a sub-mission is answered in its operation's
      // register; with that file out of sight nothing can be said.
      let confirmed = own.confirmed;
      let hasRegister = own.hasRegister;
      if (inOperation) {
        const ofOperation = await operationRegisterOf(document);
        if (ofOperation === null) continue;
        confirmed = new Set([...own.confirmed, ...ofOperation.confirmed]);
        hasRegister = hasRegister || ofOperation.hasRegister;
      }
      for (const item of closing) {
        if (!hasRegister) {
          report(document, fence, item.node, `:closed-by ${item.id} has no # Decisions register in this document to stand in`);
        } else if (!confirmed.has(item.id)) {
          report(document, fence, item.node, `:closed-by ${item.id} is not a :confirmed entry in # Decisions${inOperation ? " of this file or of its OPERATION.md" : ""}`);
        }
      }
    }
  }
}
