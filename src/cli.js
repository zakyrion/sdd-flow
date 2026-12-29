import {
  EVAL_MODES,
  diffProject,
  doctorProject,
  evalCycleStatus,
  initProject,
  setEvalCycle,
  uninstallProject,
  unlinkProject,
  updateProject,
} from "./core.js";
import { lint } from "./analyzer.js";
import { OUTCOMES, recordStat, reportStats } from "./stats.js";

const PROGRAMS = ["agreefirst", "sdd-flow"];

// The name the command was called by, as its file on PATH spells it; anything
// else (a test, a Windows shim, node bin/sdd-flow.js) reads as sdd-flow.
export function programName(invokedAs) {
  const bare = String(invokedAs ?? "").replace(/\.(?:js|cmd|ps1|exe)$/iu, "");
  return PROGRAMS.includes(bare) ? bare : "sdd-flow";
}

const helpFor = (program) => `Usage:
  ${program} init [project] --tools antigravity,claude [--force]
  ${program} update [project] [--force]
  ${program} doctor [project]
  ${program} diff [project] [--file path]...
  ${program} unlink [project] [--file path]...
  ${program} uninstall [project]
  ${program} lint <path> [--text]
  ${program} stats [project] [--last N] [--text]
  ${program} stats <conform-pass|conform-reject|pass|critic-reject|human-pass|human-reject>
${" ".repeat(program.length + 9)}[project] [:reason...] [--on tag] [--task id] [--why "text"]
  ${program} eval [on|conform|off|status] [project]

Commands:
  init       Install the shared contract and selected native adapters.
  update     Regenerate managed files from the installed package.
  doctor     Report missing, modified, stale, or invalid managed artifacts.
  diff       Compare a project's copy of the canon against the installed version.
  unlink     Strip sdd-flow marked blocks from documents the project owns.
  uninstall  Remove only unmodified managed artifacts; preserve config and FLOWs.
  lint       Report form diagnostics for a task folder or one document.
  stats      Record or report zero-read eval and rejection telemetry (.sdd-flow/evals.edn).
  eval       Inspect or set the eval cycle: on = conformance and critic, conform = conformance only, off = neither.

Notes:
  init never touches AGENTS.md or CLAUDE.md. Writing into a document the project
  owns is the sdd-project-init skill's job, under the owner's confirmation, and
  only ever inside a marked block that unlink can remove.
`;

export async function main(argv, { program = "sdd-flow" } = {}) {
  const HELP = helpFor(program);
  const parsed = parseArguments(argv);
  if (parsed.help) {
    console.log(HELP);
    return;
  }

  let result;
  if (parsed.command === "init") {
    if (!parsed.tools) {
      throw new Error("init requires --tools antigravity,claude");
    }
    result = await initProject(parsed.project, parsed.tools, {
      force: parsed.force,
    });
  } else if (parsed.command === "update") {
    result = await updateProject(parsed.project, { force: parsed.force });
  } else if (parsed.command === "doctor") {
    if (parsed.force || parsed.tools) {
      throw new Error("doctor does not accept --force or --tools");
    }
    result = await doctorProject(parsed.project);
    if (!result.ok) {
      for (const issue of result.issues) {
        console.error(`- ${issue}`);
      }
      throw new Error(`doctor found ${result.issues.length} issue(s)`);
    }
  } else if (parsed.command === "diff") {
    if (parsed.force || parsed.tools) {
      throw new Error("diff does not accept --force or --tools");
    }
    result = await diffProject(parsed.project, { files: parsed.files });
  } else if (parsed.command === "unlink") {
    if (parsed.force || parsed.tools) {
      throw new Error("unlink does not accept --force or --tools");
    }
    result = await unlinkProject(parsed.project, { files: parsed.files });
  } else if (parsed.command === "uninstall") {
    if (parsed.force || parsed.tools) {
      throw new Error("uninstall does not accept --force or --tools");
    }
    result = await uninstallProject(parsed.project);
  } else if (parsed.command === "lint") {
    if (parsed.force || parsed.tools) {
      throw new Error("lint does not accept --force or --tools");
    }
    const lintResult = await lint(parsed.project, { text: parsed.text });
    console.log(formatResult(lintResult));
    const errorCount = lintResult.diagnostics.filter(
      (diagnostic) => diagnostic.severity === ":error",
    ).length;
    if (errorCount > 0) {
      throw new Error(`lint found ${errorCount} error(s)`);
    }
    return;
  } else if (parsed.command === "eval") {
    result =
      parsed.evalMode === "status"
        ? await evalCycleStatus(parsed.project)
        : await setEvalCycle(parsed.project, parsed.evalMode);
  } else if (parsed.command === "stats") {
    if (parsed.statsAction) {
      result = await recordStat(parsed.project, parsed.statsAction, {
        reasons: parsed.reasons,
        task: parsed.task,
        why: parsed.why,
      });
    } else {
      result = await reportStats(parsed.project, {
        last: parsed.last,
        text: parsed.text,
      });
    }
  } else {
    throw new Error(`unknown command: ${parsed.command}\n\n${HELP}`);
  }

  console.log(formatResult(result));
}

export function parseArguments(argv) {
  if (argv.length === 0 || argv.includes("--help") || argv.includes("-h")) {
    return { help: true };
  }
  const command = argv[0];
  if (command === "stats") {
    return parseStatsArguments(argv.slice(1));
  }
  if (command === "eval") {
    return parseEvalArguments(argv.slice(1));
  }
  let project = ".";
  let tools = null;
  let force = false;
  let text = false;
  let projectSet = false;
  const files = [];

  for (let index = 1; index < argv.length; index += 1) {
    const argument = argv[index];
    if (argument === "--force") {
      force = true;
    } else if (argument === "--text") {
      text = true;
    } else if (argument === "--tools") {
      index += 1;
      if (index >= argv.length) {
        throw new Error("--tools requires a value");
      }
      tools = argv[index];
    } else if (argument.startsWith("--tools=")) {
      tools = argument.slice("--tools=".length);
    } else if (argument === "--file") {
      index += 1;
      if (index >= argv.length) {
        throw new Error("--file requires a value");
      }
      files.push(argv[index]);
    } else if (argument.startsWith("--file=")) {
      files.push(argument.slice("--file=".length));
    } else if (argument.startsWith("-")) {
      throw new Error(`unknown option: ${argument}`);
    } else if (!projectSet) {
      project = argument;
      projectSet = true;
    } else {
      throw new Error(`unexpected argument: ${argument}`);
    }
  }
  if (files.length > 0 && command !== "diff" && command !== "unlink") {
    throw new Error(`${command} does not accept --file`);
  }
  if (text && command !== "lint") {
    throw new Error(`${command} does not accept --text`);
  }
  return { command, project, tools, force, files, text, help: false };
}

function formatResult(result) {
  if (result.action === "initialized" || result.action === "updated") {
    return `${result.action}: ${result.root} [${result.tools.join(",")}] (${result.managedFiles} managed files)`;
  }
  if (result.action === "diffed") {
    return formatDiff(result);
  }
  if (result.action === "unlinked") {
    if (result.changed.length === 0) {
      return `unlink: ${result.root} (no sdd-flow blocks found)`;
    }
    return `unlink: ${result.root} (${result.blocks.length} block(s) removed from ${result.changed.join(", ")})`;
  }
  if (result.action === "uninstalled") {
    return `uninstalled: ${result.root} (${result.removed.length} managed files removed; config and FLOWs preserved)`;
  }
  if (result.action === "linted" || result.action === "stats-reported") {
    return result.report;
  }
  if (result.action === "stats-recorded") {
    return `stats: ${result.entry} -> ${result.file}`;
  }
  if (result.action === "eval-status") {
    return `eval: ${result.mode} (${result.root})`;
  }
  if (result.action === "eval-updated") {
    return `eval: ${result.mode} -> .sdd-flow/config.json (${result.root})`;
  }
  return `doctor: ${result.root} clean (${result.managedFiles} managed files)`;
}

function formatDiff(result) {
  const lines = [`diff: ${result.root} (${result.canonSize} canon definitions)`];
  for (const entry of result.files) {
    if (entry.status === "missing") {
      lines.push(`  ${entry.file}: not found`);
      continue;
    }
    const differs = entry.definitions.filter((d) => d.status === "differs");
    const same = entry.definitions.filter((d) => d.status === "same");
    const local = entry.definitions.filter((d) => d.status === "local-only");
    lines.push(
      `  ${entry.file}: ${same.length} in sync, ${differs.length} drifted, ${local.length} local-only`,
    );
    for (const definition of differs) {
      lines.push(`    drifted: ${definition.name}`);
    }
    for (const definition of local) {
      lines.push(`    local-only: ${definition.name}`);
    }
  }
  if (result.canonOnly.length > 0) {
    lines.push(`  not copied here: ${result.canonOnly.join(", ")}`);
  }
  return lines.join("\n");
}

function parseStatsArguments(rest) {
  let statsAction = null;
  let index = 0;
  if (rest[0] && OUTCOMES.has(rest[0])) {
    statsAction = rest[0];
    index = 1;
  }
  let project = ".";
  let projectSet = false;
  let text = false;
  let last = null;
  let task = null;
  let why = null;
  const reasons = [];

  for (; index < rest.length; index += 1) {
    const arg = rest[index];
    if (arg === "--text") {
      if (statsAction) throw new Error("stats record does not accept --text");
      text = true;
    } else if (arg === "--last") {
      if (statsAction) throw new Error("stats record does not accept --last");
      index += 1;
      if (index >= rest.length) throw new Error("--last requires a positive integer");
      last = Number(rest[index]);
    } else if (arg.startsWith("--last=")) {
      if (statsAction) throw new Error("stats record does not accept --last");
      last = Number(arg.slice("--last=".length));
    } else if (arg === "--on") {
      if (!statsAction) throw new Error("stats report does not accept --on");
      index += 1;
      if (index >= rest.length) throw new Error("--on requires a tag");
      reasons.push(...rest[index].split(",").filter(Boolean));
    } else if (arg.startsWith("--on=")) {
      if (!statsAction) throw new Error("stats report does not accept --on");
      reasons.push(...arg.slice("--on=".length).split(",").filter(Boolean));
    } else if (arg === "--task") {
      if (!statsAction) throw new Error("stats report does not accept --task");
      index += 1;
      if (index >= rest.length) throw new Error("--task requires an id");
      task = rest[index];
    } else if (arg.startsWith("--task=")) {
      if (!statsAction) throw new Error("stats report does not accept --task");
      task = arg.slice("--task=".length);
    } else if (arg === "--why") {
      if (!statsAction) throw new Error("stats report does not accept --why");
      index += 1;
      if (index >= rest.length) throw new Error("--why requires text");
      why = rest[index];
    } else if (arg.startsWith("--why=")) {
      if (!statsAction) throw new Error("stats report does not accept --why");
      why = arg.slice("--why=".length);
    } else if (arg.startsWith(":")) {
      if (!statsAction) throw new Error(`unexpected tag in stats report: ${arg}`);
      reasons.push(arg);
    } else if (arg.startsWith("-")) {
      throw new Error(`unknown option: ${arg}`);
    } else if (!projectSet) {
      project = arg;
      projectSet = true;
    } else {
      throw new Error(`unexpected argument: ${arg}`);
    }
  }
  return { command: "stats", statsAction, project, reasons, task, why, last, text, help: false };
}

function parseEvalArguments(rest) {
  const modes = new Set([...EVAL_MODES, "status"]);
  let evalMode = "status";
  let modeSet = false;
  let project = ".";
  let projectSet = false;

  for (const arg of rest) {
    if (arg.startsWith("-")) {
      throw new Error(`unknown option: ${arg}`);
    }
    if (!modeSet && modes.has(arg)) {
      evalMode = arg;
      modeSet = true;
    } else if (!projectSet) {
      project = arg;
      projectSet = true;
    } else {
      throw new Error(`unexpected argument: ${arg}`);
    }
  }
  return { command: "eval", evalMode, project, help: false };
}
