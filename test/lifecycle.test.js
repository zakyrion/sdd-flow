import { lint } from "../src/analyzer.js";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import test from "node:test";
import {
  desiredFilePaths,
  diffProject,
  doctorProject,
  initProject,
  uninstallProject,
  unlinkProject,
  updateProject,
} from "../src/core.js";

for (const tools of [["antigravity"], ["claude"], ["antigravity", "claude"]]) {
  test(`init creates exact managed shape for ${tools.join("+")}`, async () => {
    await withFixture(async (root) => {
      const result = await initProject(root, tools);
      const desired = await desiredFilePaths(tools);
      assert.equal(result.managedFiles, desired.length);
      assert.deepEqual(
        await filePaths(root),
        [
          ".sdd-flow/config.json",
          ".sdd-flow/manifest.json",
          ...desired,
        ].sort(),
      );
      await assertDirectory(root, "Flows");
      await assertDirectory(root, "Flows/Archive");

      const firstManifest = await fs.readFile(
        path.join(root, ".sdd-flow/manifest.json"),
        "utf8",
      );
      await initProject(root, [...tools].reverse());
      const secondManifest = await fs.readFile(
        path.join(root, ".sdd-flow/manifest.json"),
        "utf8",
      );
      assert.equal(secondManifest, firstManifest);
    });
  });
}

test("init fails loud on an unmanaged conflict and force overwrites it", async () => {
  await withFixture(async (root) => {
    const target = path.join(
      root,
      ".agents/skills/sdd-clojure-flow/SKILL.md",
    );
    await fs.mkdir(path.dirname(target), { recursive: true });
    await fs.writeFile(target, "user file\n");
    await assert.rejects(
      initProject(root, ["antigravity"]),
      /refusing to overwrite existing files/,
    );
    assert.equal(await fs.readFile(target, "utf8"), "user file\n");
    await initProject(root, ["antigravity"], { force: true });
    assert.notEqual(await fs.readFile(target, "utf8"), "user file\n");
  });
});

test("init refuses managed paths that traverse a symbolic link", async () => {
  await withFixture(async (root) => {
    const linkedDirectory = path.join(root, "linked-agents");
    await fs.mkdir(linkedDirectory);
    await fs.symlink(linkedDirectory, path.join(root, ".agents"));
    await assert.rejects(
      initProject(root, ["antigravity"]),
      /managed path traverses a symbolic link/,
    );
    assert.deepEqual(await fs.readdir(linkedDirectory), []);
  });
});

test("update is idempotent and drift requires force", async () => {
  await withFixture(async (root) => {
    await initProject(root, ["antigravity", "claude"]);
    const clean = await updateProject(root);
    assert.equal(clean.removed.length, 0);

    const target = path.join(
      root,
      ".claude/skills/sdd-clojure-flow/SKILL.md",
    );
    await fs.appendFile(target, "\nmodified by user\n");
    await assert.rejects(updateProject(root), /modified managed files/);
    assert.match(await fs.readFile(target, "utf8"), /modified by user/);

    await updateProject(root, { force: true });
    assert.doesNotMatch(await fs.readFile(target, "utf8"), /modified by user/);
    const report = await doctorProject(root);
    assert.equal(report.ok, true, report.issues.join("\n"));
  });
});

test("doctor passes clean install and reports drift", async () => {
  await withFixture(async (root) => {
    await initProject(root, ["claude"]);
    const clean = await doctorProject(root);
    assert.equal(clean.ok, true, clean.issues.join("\n"));

    await fs.appendFile(
      path.join(root, ".sdd-flow/FLOW_CONTRACT.md"),
      "\nprose drift\n",
    );
    const drift = await doctorProject(root);
    assert.equal(drift.ok, false);
    assert.ok(
      drift.issues.some((issue) => issue.includes("modified after installation")),
    );
    assert.ok(
      drift.issues.some((issue) => issue.includes("normative prose")),
    );
  });
});

test("doctor reports a managed path that traverses a symbolic link", async () => {
  await withFixture(async (root) => {
    await initProject(root, ["antigravity"]);
    const relocated = path.join(root, "agents-relocated");
    await fs.rename(path.join(root, ".agents"), relocated);
    await fs.symlink(relocated, path.join(root, ".agents"));
    const report = await doctorProject(root);
    assert.equal(report.ok, false);
    assert.ok(
      report.issues.some((issue) => issue.includes("symbolic link")),
      report.issues.join("\n"),
    );
  });
});

test("doctor reports invalid manifest schema without continuing into it", async () => {
  await withFixture(async (root) => {
    await initProject(root, ["antigravity"]);
    await fs.writeFile(
      path.join(root, ".sdd-flow/manifest.json"),
      '{"schemaVersion":1,"tools":["antigravity"],"managedFiles":[]}\n',
    );
    const report = await doctorProject(root);
    assert.equal(report.ok, false);
    assert.ok(
      report.issues.some((issue) => issue.includes("managedFiles must be an object")),
    );
  });
});

test("uninstall preserves config, FLOWs, and user files", async () => {
  await withFixture(async (root) => {
    await initProject(root, ["antigravity", "claude"]);
    await fs.writeFile(path.join(root, "Flows/FLOW_KEEP.md"), "user flow\n");
    await fs.writeFile(path.join(root, ".sdd-flow/user-note.txt"), "keep\n");
    await fs.writeFile(path.join(root, "USER.md"), "keep\n");

    const result = await uninstallProject(root);
    assert.ok(result.removed.length > 0);
    assert.equal(
      await fs.readFile(path.join(root, "Flows/FLOW_KEEP.md"), "utf8"),
      "user flow\n",
    );
    assert.equal(
      await fs.readFile(path.join(root, ".sdd-flow/user-note.txt"), "utf8"),
      "keep\n",
    );
    assert.equal(await fs.readFile(path.join(root, "USER.md"), "utf8"), "keep\n");
    await fs.access(path.join(root, ".sdd-flow/config.json"));
    await assertMissing(path.join(root, ".sdd-flow/manifest.json"));
    for (const managedPath of await desiredFilePaths(["antigravity", "claude"])) {
      await assertMissing(path.join(root, managedPath));
    }
  });
});

test("uninstall fails atomically when a managed file was modified", async () => {
  await withFixture(async (root) => {
    await initProject(root, ["antigravity"]);
    const target = path.join(root, ".sdd-flow/FLOW_CONTRACT.md");
    await fs.appendFile(target, "\nuser change\n");
    await assert.rejects(
      uninstallProject(root),
      /nothing was removed/,
    );
    await fs.access(path.join(root, ".sdd-flow/manifest.json"));
    for (const managedPath of await desiredFilePaths(["antigravity"])) {
      await fs.access(path.join(root, managedPath));
    }
  });
});

test("installed contract carries the post-mortem hardening content", async () => {
  await withFixture(async (root) => {
    await initProject(root, ["claude"]);
    const contract = await fs.readFile(
      path.join(root, ".sdd-flow/FLOW_CONTRACT.md"),
      "utf8",
    );
    for (const marker of [
      ":depth",
      ":characterize",
      ":hypotheses",
      ":observability",
      "(def agent-output",
      "(def disproven",
    ]) {
      assert.ok(contract.includes(marker), `FLOW_CONTRACT.md missing ${marker}`);
    }
    const template = await fs.readFile(
      path.join(root, ".sdd-flow/templates/FLOW.md"),
      "utf8",
    );
    assert.ok(template.includes("# Disproven"), "FLOW.md missing # Disproven");
    const notation =
      (await fs.readFile(path.join(root, ".sdd-flow/references/CLOJURE_NOTATION.md"), "utf8")) +
      "\n" +
      (await fs.readFile(path.join(root, ".sdd-flow/references/ARTIFACT_FIELDS.md"), "utf8"));
    assert.ok(
      notation.includes("(def output-direction"),
      "CLOJURE_NOTATION.md missing the output-direction mirror",
    );
  });
});

test("installed contract separates deliverable kinds", async () => {
  await withFixture(async (root) => {
    await initProject(root, ["claude"]);
    const contract = await fs.readFile(
      path.join(root, ".sdd-flow/FLOW_CONTRACT.md"),
      "utf8",
    );
    for (const marker of [
      "(def deliverable-kind",
      "(def answer-contract",
      "(def emergent-decision",
      ":kind-bound",
    ]) {
      assert.ok(contract.includes(marker), `FLOW_CONTRACT.md missing ${marker}`);
    }
    const skill = await fs.readFile(
      path.join(root, ".claude/skills/sdd-clojure-flow/SKILL.md"),
      "utf8",
    );
    assert.ok(skill.includes("(answer-task?)"), "SKILL.md missing the answer lane");
    assert.ok(
      skill.indexOf("(answer-task?)") < skill.indexOf("(engineering-task?)"),
      "SKILL.md must route answer-task? before engineering-task?",
    );
    const examples = await fs.readFile(
      path.join(root, ".sdd-flow/references/EXAMPLES.md"),
      "utf8",
    );
    assert.ok(examples.includes(":kind :answer"), "EXAMPLES.md missing the answer-kind example");
  });
});

test("installed contract carries prior-art research, rated options and provenance", async () => {
  await withFixture(async (root) => {
    await initProject(root, ["claude"]);
    const contract = await fs.readFile(
      path.join(root, ".sdd-flow/FLOW_CONTRACT.md"),
      "utf8",
    );
    for (const marker of [
      "(def prior-art",
      "(def outbound-gate",
      "(def option-confidence",
      "(def provenance",
      "(def attempted",
      "(def recurrence-guard",
      "(def decision-revisit",
      ":follow-up",
      ":stop-rule",
    ]) {
      assert.ok(contract.includes(marker), `FLOW_CONTRACT.md missing ${marker}`);
    }
    assert.ok(
      contract.includes(':batch "all known open decisions in one pass"'),
      "the one-pass question batch must survive alongside :follow-up",
    );
    const template = await fs.readFile(
      path.join(root, ".sdd-flow/templates/FLOW.md"),
      "utf8",
    );
    assert.ok(template.includes("# Findings"), "FLOW.md missing # Findings");
    assert.ok(template.includes("# Attempted"), "FLOW.md missing # Attempted");
    assert.ok(template.includes(":verified-by"), "FLOW.md missing :verified-by");
    const notation =
      (await fs.readFile(path.join(root, ".sdd-flow/references/CLOJURE_NOTATION.md"), "utf8")) +
      "\n" +
      (await fs.readFile(path.join(root, ".sdd-flow/references/ARTIFACT_FIELDS.md"), "utf8"));
    assert.ok(notation.includes(":name :number"), "CLOJURE_NOTATION.md missing the number form");
    const skill = await fs.readFile(
      path.join(root, ".claude/skills/sdd-clojure-flow/SKILL.md"),
      "utf8",
    );
    assert.ok(skill.includes(":prior-art"), "SKILL.md missing the prior-art leg");
    assert.ok(skill.includes(":outbound-gate"), "SKILL.md missing the outbound gate");
    const examples = await fs.readFile(
      path.join(root, ".sdd-flow/references/EXAMPLES.md"),
      "utf8",
    );
    assert.ok(examples.includes(":confidence 70"), "EXAMPLES.md missing a rated option");
  });
});

test("installed deep research skill carries its procedure", async () => {
  await withFixture(async (root) => {
    await initProject(root, ["claude"]);
    const skill = await fs.readFile(
      path.join(root, ".claude/skills/sdd-deep-research/SKILL.md"),
      "utf8",
    );
    for (const marker of [
      "name: sdd-deep-research",
      "# Activate",
      "# Conditions",
      "# Believe",
      "# Search",
      "# Weigh",
      "# Disconfirm",
      "# Stop",
      "# Deliver",
      ":agent-knowledge :lowest-weight",
      "(def outbound-gate)",
      "cost to build against cost to adopt",
      "# Mode",
      "(def sources-pass",
      "/sdd-sources",
    ]) {
      assert.ok(skill.includes(marker), `deep research SKILL.md missing ${marker}`);
    }
    await withFixture(async (soloRoot) => {
      await initProject(soloRoot, ["antigravity"]);
      assert.equal(
        skill,
        await fs.readFile(
          path.join(soloRoot, ".agents/skills/sdd-deep-research/SKILL.md"),
          "utf8",
        ),
        "standalone antigravity must install the same skill text",
      );
    });

    const command = await fs.readFile(
      path.join(root, ".claude/commands/sdd-research.md"),
      "utf8",
    );
    assert.ok(command.includes(":command :sdd-research"));
    assert.ok(command.includes(".claude/skills/sdd-deep-research/SKILL.md"));

    const sources = await fs.readFile(path.join(root, ".claude/commands/sdd-sources.md"), "utf8");
    assert.ok(sources.includes(":command :sdd-sources"));
    assert.ok(sources.includes(":mode :sources"));
    assert.ok(sources.includes(".claude/skills/sdd-deep-research/SKILL.md"));
  });
});

test("the adapter registers tools as orders and traps, and names its writers", async () => {
  await withFixture(async (root) => {
    await initProject(root, ["claude"]);
    const contract = await fs.readFile(path.join(root, ".sdd-flow/references/PROJECT_ADAPTER.md"), "utf8");
    for (const marker of ["(def tool-orders", "(def adapter-writers", ":slot :traps", ":use-when", ":because", ":instead-of", ":older", ":checked", ":sdd-code-survey", ":sdd-tool-skills", ":at-the-point-of-choice"]) {
      assert.ok(contract.includes(marker), `PROJECT_ADAPTER.md missing ${marker}`);
    }
    const skeleton = await fs.readFile(path.join(root, ".sdd-flow/templates/PROJECT.md"), "utf8");
    for (const marker of ["# Tools", "# Traps", ":use-when", ":because", ":instead-of"]) {
      assert.ok(skeleton.includes(marker), `PROJECT.md skeleton missing ${marker}`);
    }
    assert.ok(!skeleton.includes(":prefer-when"), "the skeleton must write orders, not preferences");
  });
});

test("installed research template carries every section", async () => {
  await withFixture(async (root) => {
    await initProject(root, ["claude"]);
    const template = await fs.readFile(
      path.join(root, ".sdd-flow/templates/RESEARCH.md"),
      "utf8",
    );
    for (const section of [
      "# Question",
      "# Our conditions",
      "# Prior belief",
      "# Options",
      "# Disconfirmation",
      "# Verdict",
      "# Sources",
      "# Search log",
    ]) {
      assert.ok(template.includes(section), `RESEARCH.md missing ${section}`);
    }
    for (const field of [
      ":applies-when",
      ":known-uses",
      ":weakened-by",
      ":cost-to-adopt",
      ":reversibility",
      ":no-verdict",
    ]) {
      assert.ok(template.includes(field), `RESEARCH.md missing ${field}`);
    }
  });
});

test("installed contract gates research in two passes", async () => {
  await withFixture(async (root) => {
    await initProject(root, ["claude"]);
    const contract =
      (await fs.readFile(path.join(root, ".sdd-flow/FLOW_CONTRACT.md"), "utf8")) +
      "\n" +
      (await fs.readFile(path.join(root, ".sdd-flow/references/SUBSYSTEM_CONTRACTS.md"), "utf8"));
    for (const marker of [
      "(def research-passes",
      "(def deep-research",
      "(def evidence-weight",
      "(def disconfirmation",
      ":findings-gate",
      ":window",
    ]) {
      assert.ok(contract.includes(marker), `FLOW_CONTRACT.md missing ${marker}`);
    }
    assert.ok(
      contract.includes(':batch "all known open decisions in one pass"'),
      "the one-pass question batch must survive the findings gate",
    );
    assert.ok(
      contract.includes(":research-document"),
      "a resumed session must reconstruct the research document too",
    );

    const flowTemplate = await fs.readFile(
      path.join(root, ".sdd-flow/templates/FLOW.md"),
      "utf8",
    );
    assert.ok(flowTemplate.includes(":research-document"));
  });
});

test("uninstall leaves no deep research directories behind", async () => {
  await withFixture(async (root) => {
    await initProject(root, ["antigravity", "claude"]);
    await fs.access(path.join(root, ".claude/skills/sdd-deep-research"));
    await fs.access(path.join(root, ".agents/skills.json"));

    await uninstallProject(root);

    for (const stray of [
      ".claude/skills/sdd-deep-research",
      ".agents/skills.json",
      ".claude",
      ".agents",
    ]) {
      await assertMissing(path.join(root, stray));
    }
  });
});


test("retired cascade, structure, and translation skills and commands are not installed and update cleans them up", async () => {
  await withFixture(async (root) => {
    await initProject(root, ["antigravity", "claude"]);
    for (const retired of [
      ".sdd-flow/templates/CONTEXT.md",
      ".sdd-flow/templates/S1.md",
      ".sdd-flow/templates/S2.md",
      ".sdd-flow/templates/CALIBRATION.md",
      ".sdd-flow/cards",
      ".claude/skills/sdd-cascade",
      ".claude/skills/sdd-code-structure",
      ".claude/skills/sdd-code-translation",
      ".claude/skills/sdd-reconcile",
      ".claude/commands/sdd-cascade.md",
      ".claude/commands/sdd-structure.md",
      ".claude/commands/sdd-translate.md",
      ".claude/commands/sdd-reconcile.md",
    ]) {
      await assertMissing(path.join(root, retired));
    }

    // Simulate upgrading a 0.8.0 install that still held sdd-cascade, sdd-code-structure, and sdd-code-translation
    const manifestPath = path.join(root, ".sdd-flow/manifest.json");
    const manifest = JSON.parse(await fs.readFile(manifestPath, "utf8"));
    const legacyFiles = [
      ".claude/skills/sdd-cascade/SKILL.md",
      ".claude/skills/sdd-code-structure/SKILL.md",
      ".claude/skills/sdd-code-translation/SKILL.md",
      ".claude/skills/sdd-reconcile/SKILL.md",
      ".claude/commands/sdd-cascade.md",
      ".claude/commands/sdd-structure.md",
      ".claude/commands/sdd-translate.md",
      ".claude/commands/sdd-reconcile.md",
    ];
    for (const file of legacyFiles) {
      const content = "# legacy\n\n```clojure\n{:legacy true}\n```\n";
      await fs.mkdir(path.dirname(path.join(root, file)), { recursive: true });
      await fs.writeFile(path.join(root, file), content);
      manifest.managedFiles[file] = createHash("sha256").update(content).digest("hex");
    }
    await fs.writeFile(manifestPath, `${JSON.stringify(manifest, null, 2)}\n`);

    const report = await updateProject(root);
    for (const file of legacyFiles) {
      assert.ok(report.removed.includes(file), `update must remove ${file}`);
      await assertMissing(path.join(root, file));
    }
    for (const emptyDir of [
      ".claude/skills/sdd-cascade",
      ".claude/skills/sdd-code-structure",
      ".claude/skills/sdd-code-translation",
      ".claude/skills/sdd-reconcile",
    ]) {
      await assertMissing(path.join(root, emptyDir));
    }
    const health = await doctorProject(root);
    assert.deepEqual(health.issues, []);
  });
});

test("installed contract carries Operation -> Sub-missions, code-writing laws, and standalone skills without cascade", async () => {
  await withFixture(async (root) => {
    await initProject(root, ["claude"]);
    const contract =
      (await fs.readFile(path.join(root, ".sdd-flow/FLOW_CONTRACT.md"), "utf8")) +
      "\n" +
      (await fs.readFile(path.join(root, ".sdd-flow/references/SUBSYSTEM_CONTRACTS.md"), "utf8"));
    for (const marker of [
      "(def operation",
      "(def code-writing",
      ":inline-threshold",
      ":state-machine",
      ":state-lifetime",
      ":summaries",
      ":delegation",
      "(def decision-register",
      "(def tools-first",
      "(def sources-mode",
      "(def code-survey",
      "(def code-critic",
      "(def code-distill",
      "(def code-review",
      "(def tool-skills",
      "(def owner-brief",
      "«1A, 2B, 3 — as you propose»",
      "sdd-flow lint runs on the FLOW",
      ":new-fact",
      ":handle",
      ":simplest",
      "Flows/<TASK>/FLOW.md",
      ":legacy",
    ]) {
      assert.ok(contract.includes(marker), `contract missing ${marker}`);
    }
    for (const retired of [
      "(def path",
      "(def cascade",
      "(def cascade-mode",
      "(def auto-decided",
      "(def code-structure",
      "(def code-translation",
      "(def stage-isolation",
      "(def stage-runner",
    ]) {
      assert.ok(!contract.includes(retired), `contract still carries ${retired}`);
    }
    const flowTemplate = await fs.readFile(path.join(root, ".sdd-flow/templates/FLOW.md"), "utf8");
    assert.ok(!flowTemplate.includes(":path #{:direct :cascade}"));
    await fs.access(path.join(root, ".sdd-flow/templates/OPERATION.md"));
  });
});

const ALGORITHM_SKILLS = [
  {
    skill: "sdd-algorithm-sketch",
    command: "sdd-sketch",
    markers: [
      "name: sdd-algorithm-sketch",
      "# Draft",
      "# Form",
      "# Step",
      "# Tally",
      "# Contra",
      "# Discuss",
      "# Next",
      "# Other form",
      "examples.md",
      "(def <Name>",
      "no code is written from this skill",
    ],
    companionExamples: [
      "# Example: a state machine",
      "# Example: a data structure",
      "# Traps",
    ],
  },
  {
    skill: "sdd-algorithm-lift",
    command: "sdd-lift",
    markers: [
      "name: sdd-algorithm-lift",
      "# Mode",
      "# Read",
      "# Form",
      "# Level",
      "# Scale",
      "# Fidelity",
      "# Flags",
      "# Code map",
      "# Deliver",
      "# Other form",
      "examples.md",
      "(def <Name>",
      ":axis [:bound :clean]",
      "the code respelled in Clojure",
      ":branch",
    ],
    companionExamples: [
      "# Example: a bound lift with flags and code map",
      "# Traps",
    ],
  },
  {
    skill: "sdd-code-survey",
    command: "sdd-survey",
    markers: ["name: sdd-code-survey", "# Tools", "# Questions", "# Search", "# Stop", "# Findings", "# Report", "(def search-order", ":no-registry", "(tool-skill-answers? question)"],
  },
  {
    skill: "sdd-tool-skills",
    command: "sdd-tools",
    markers: ["name: sdd-tool-skills", "# Scan", "# Questions", "# Generate", "# Registry", "# Report", ".sdd-flow/tool-skills.md", ":user-invocable", "never one per tool", ":stale"],
  },
  {
    skill: "sdd-code-critic",
    command: "sdd-critic",
    markers: ["name: sdd-code-critic", "# Audit", "# Conform", "(def conform-tools", "(def from-code", "# Verdict", "# Record", "examples.md", "(def audit", "(def record-rejection", ":before-the-fix", ":alike", ".sdd-flow/rejections.md"],
    companionExamples: ["# Built-in code traps", "# Example: conformance, bad and good", "# Example: the cheapest call that guarantees", "# Example: operator rejection entry", "# Example: critic verdict"],
  },
  {
    skill: "sdd-code-distill",
    command: "sdd-distill",
    markers: ["name: sdd-code-distill", "# Draft", "# Settle", "# After", "(def back-test", "(def hand-back", ":rule-forms", ":free", "rejections-archive.md"],
    companionExamples: ["# Example: a distilled class", "# Example: what the author's session hears"],
  },
  {
    skill: "sdd-code-review",
    command: "sdd-review",
    markers: ["name: sdd-code-review", "# Run", "# Verdict", "# Report", ":levels", ":boundary", "sdd-backbrief :delta"],
  },
  {
    skill: "sdd-backbrief",
    command: "sdd-backbrief",
    markers: [
      "name: sdd-backbrief",
      "# Reader",
      "# Explain",
      "# Board",
      "# Plan",
      "# Delta",
      "# Tell",
      "(def human-board",
      "(def plan-backbrief",
      "(def delta-backbrief",
      "BRIEF.md",
      ":stitch",
      ":told {:bad",
      ":no-flow",
      "<= 8",
    ],
    companionExamples: [
      "# Example: rules in force, bad and good",
      "# Example: maneuver slice diagram, bad and good",
      "# Example: Plan Backbrief and cognitive batch cap",
      "# Example: Execution Delta-Backbrief for human review",
    ],
  },
  {
    skill: "sdd-restate",
    command: "sdd-restate",
    markers: [
      "name: sdd-restate",
      "# Turn",
      "# Reconcile",
      "# Decision map",
      "# Consolidate",
      "# Tell",
      "# Write",
      "(def turn",
      "(def think",
      "(def reconcile",
      "(def decision-map",
      ":operation \"an operation is one large thing cut into sub-missions",
      "(def consolidate",
      ":order \"from the product down",
      "lifted from # Findings",
      "a confirmed answer does not outrank this",
      "(def write",
      "DECISIONS.puml",
      ":closed-by",
      ":fell-off",
      ":where \"the map of the code after the task",
      ":dissolved",
      ":comes \"each part that comes names work nobody does today",
      ":change :comes",
      ":supersedes",
      ":told [{:case",
      "# Restated draft",
      ":own-stop",
      ":one-block-at-a-time",
    ],
    companionExamples: [
      "# Example: one idea turned until it settled",
      "# Example: # Confirmed contract before and after sdd-restate",
      "# Example: knots proven in numbers",
      "# Example: DECISIONS.puml sample",
      "(def decision-map-pages",
    ],
  },
];

// Every skill that stops for the owner's word carries its own short copy of
// the owner's brief; the lifecycle and the cascade cite the contract's.
test("every skill that stops for the owner tells it as the owner's brief", async () => {
  await withFixture(async (root) => {
    await initProject(root, ["claude"]);
    const read = (skill) => fs.readFile(path.join(root, `.claude/skills/${skill}/SKILL.md`), "utf8");
    for (const skill of ["sdd-code-survey", "sdd-algorithm-sketch", "sdd-algorithm-lift", "sdd-code-distill", "sdd-backbrief", "sdd-restate", "sdd-tool-skills", "sdd-deep-research", "sdd-project-init"]) {
      const text = await read(skill);
      assert.ok(text.includes(":owner {:brief"), `${skill} carries no copy of the owner's brief`);
      assert.ok(text.includes("«1A, 2B, 3 — as you propose»"), `${skill} does not state the answer form`);
    }
    assert.ok((await read("sdd-clojure-flow")).includes("(def owner-brief)"));
  });
});

// A step the lifecycle leaves to the owner is a step that never runs: the task
// is written anew by the lifecycle itself, and everything after reads the result.
test("the task is written anew between the last answer and the plan, and the audit reads the new one", async () => {
  await withFixture(async (root) => {
    await initProject(root, ["claude"]);
    const read = (file) => fs.readFile(path.join(root, file), "utf8");
    const inOrder = (text, marks, where) => {
      const places = marks.map((mark) => text.indexOf(mark));
      places.forEach((place, i) => assert.ok(place >= 0, `${where} missing ${marks[i]}`));
      assert.deepEqual([...places].sort((a, b) => a - b), places, `${where} keeps the order ${marks.join(" ")}`);
    };

    const lifecycle = await read(".claude/skills/sdd-clojure-flow/SKILL.md");
    inOrder(lifecycle, ["{:research-go", ":restate {", "run by the lifecycle itself", ":implementation-go {:requires #{:restated-task"], "the lifecycle");

    const contract = await read(".sdd-flow/FLOW_CONTRACT.md");
    inOrder(contract, ["(def research-passes\n", "(def restated-task\n", "(def plan\n", ":requires #{:restated-task :plan"], "the contract");
    assert.ok(contract.includes(":source-precedence [:contract-as-last-restated"), "the first wording must not outrank the new one");
    assert.ok(contract.includes("# Confirmed contract changes only on the owner's word"), "the agreed contract must not be rewritten before the owner's word");
    assert.ok(lifecycle.includes("# Restated draft"), "the lifecycle must know where an unanswered restatement waits");

    for (const template of ["FLOW", "OPERATION"]) {
      assert.ok((await read(`.sdd-flow/templates/${template}.md`)).includes(":was ^:optional"), `${template}.md has no place for the turns`);
    }

    const critic = await read(".claude/skills/sdd-code-critic/SKILL.md");
    assert.ok(critic.includes("a contract that carries :was was issued anew"), "the audit must take a contract issued anew as whole");
    assert.ok(critic.includes("the entry the last turn's :closed-by names"), "the audit must still read the answers given after the owner's word");
    assert.ok(critic.includes("with no :closed-by on the last turn"), "a turn with no closing number must fall back to every confirmed answer");
    assert.ok(contract.includes(":consolidated \"every key written again"), "the contract must say that a restatement is a consolidation, not a retelling");
    for (const template of ["FLOW"]) {
      const text = await read(`.sdd-flow/templates/${template}.md`);
      assert.ok(text.includes(":read ^:optional") && text.includes(":change #{:stays :changes :comes :goes}"), `${template}.md has no place for the map of the code and what to read`);
    }
    assert.ok(contract.includes(":reconstruct #{:confirmed-contract :restated-draft"), "a resume must see a restatement that still waits for the owner");
  });
});

for (const { skill, command, markers, companionExamples } of ALGORITHM_SKILLS) {
  test(`installed ${skill} skill carries its procedure and reads the glossary alone`, async () => {
    await withFixture(async (root) => {
      await initProject(root, ["claude"]);
      const text = await fs.readFile(
        path.join(root, `.claude/skills/${skill}/SKILL.md`),
        "utf8",
      );
      for (const marker of markers) {
        assert.ok(text.includes(marker), `${skill} SKILL.md missing ${marker}`);
      }
      // The critic's examples are criteria of its audit subagent, handed over at the critic step (opened in 45 of 55 real runs);
      // the session that launches the audit may be the one that wrote the code and must not read them.
      const hasExamples = skill !== "sdd-code-critic" && await fs
        .access(path.join(root, `.claude/skills/${skill}/examples.md`))
        .then(() => true, () => false);
      // An examples file named only in a description line was opened in 1 of 9 real runs; the glossary, under :requires, in 7 of 9.
      const requires = hasExamples
        ? ':requires [".sdd-flow/references/CLOJURE_NOTATION.md" "examples.md beside this file"]'
        : ':requires [".sdd-flow/references/CLOJURE_NOTATION.md"]';
      assert.ok(
        text.includes(requires),
        `${skill} is a light skill — its # Load requires the glossary${hasExamples ? " and its own examples" : ""}, and nothing else`,
      );
      assert.ok(!hasExamples || !text.includes("the glossary is the only"), `${skill} must not tell the agent that its examples are optional`);
      assert.ok(text.length <= 15 * 1024, `${skill} must stay under 15 KB, it is ${text.length} bytes`);
      const commandText = await fs.readFile(
        path.join(root, `.claude/commands/${command}.md`),
        "utf8",
      );
      assert.ok(commandText.includes(`:command :${command}`));
      assert.ok(commandText.includes(`.claude/skills/${skill}/SKILL.md`));

      if (companionExamples) {
        const examplesText = await fs.readFile(
          path.join(root, `.claude/skills/${skill}/examples.md`),
          "utf8",
        );
        for (const marker of companionExamples) {
          assert.ok(examplesText.includes(marker), `${skill} examples.md missing ${marker}`);
        }
      }

      const contract = await fs.readFile(path.join(root, ".sdd-flow/references/SUBSYSTEM_CONTRACTS.md"), "utf8");
      assert.ok(
        contract.includes(`(def ${skill.replace("sdd-", "")}`),
        `SUBSYSTEM_CONTRACTS.md must mirror the policy of ${skill}`,
      );
      const lifecycle = await fs.readFile(
        path.join(root, ".claude/skills/sdd-clojure-flow/SKILL.md"),
        "utf8",
      );
      assert.ok(lifecycle.includes(`/${command}`), `the lifecycle's # Hand over must name /${command}`);
    });
  });

  test(`uninstall leaves no ${skill} directories behind`, async () => {
    await withFixture(async (root) => {
      await initProject(root, ["antigravity"]);
      await fs.access(path.join(root, `.agents/skills/${skill}/SKILL.md`));

      await uninstallProject(root);

      for (const stray of [
        `.agents/skills/${skill}`,
        ".agents/skills",
        ".agents",
      ]) {
        await assertMissing(path.join(root, stray));
      }
    });
  });
}

test("the project adapter is the project's own file and survives an update", async () => {
  await withFixture(async (root) => {
    await initProject(root, ["claude"]);
    const adapter = path.join(root, ".sdd-flow/project.md");
    await fs.writeFile(adapter, "```clojure\n{:project :mine}\n```\n");

    const report = await doctorProject(root);
    assert.equal(report.ok, true, report.issues.join("\n"));

    await updateProject(root);
    assert.equal(
      await fs.readFile(adapter, "utf8"),
      "```clojure\n{:project :mine}\n```\n",
      "update must not touch a file it does not manage",
    );

    const manifest = JSON.parse(
      await fs.readFile(path.join(root, ".sdd-flow/manifest.json"), "utf8"),
    );
    assert.ok(
      !Object.hasOwn(manifest.managedFiles, ".sdd-flow/project.md"),
      "the adapter must stay out of the manifest",
    );
  });
});

test("without an adapter the skills read exactly what they always read", async () => {
  await withFixture(async (root) => {
    await initProject(root, ["claude"]);
    const skill = await fs.readFile(
      path.join(root, ".claude/skills/sdd-clojure-flow/SKILL.md"),
      "utf8",
    );
    assert.ok(
      skill.includes("(project-adapter-present? \".sdd-flow/project.md\")"),
      "SKILL.md must gate the adapter read on the adapter existing",
    );
    assert.ok(
      skill.includes(":no-adapter"),
      "SKILL.md must state what happens when there is no adapter",
    );
  });
});

test("diff reports drift, local-only rules, and what was never copied", async () => {
  await withFixture(async (root) => {
    await initProject(root, ["claude"]);
    const canon = await fs.readFile(
      path.join(root, ".sdd-flow/FLOW_CONTRACT.md"),
      "utf8",
    );
    const original = canon
      .slice(canon.indexOf("(def go-contract"))
      .slice(0, canon.slice(canon.indexOf("(def go-contract")).indexOf("\n```"));

    await fs.writeFile(
      path.join(root, "PROCESS.md"),
      [
        "```clojure",
        original.replace(":research-go", ":research-go-renamed"),
        "```",
        "```clojure",
        "(def house-rule {:home \"here\"})",
        "```",
      ].join("\n"),
    );

    const result = await diffProject(root, { files: ["PROCESS.md"] });
    const [entry] = result.files;
    const byName = new Map(entry.definitions.map((d) => [d.name, d.status]));
    assert.equal(byName.get("go-contract"), "differs");
    assert.equal(byName.get("house-rule"), "local-only");
    assert.ok(result.canonOnly.includes("hard-gate"));
  });
});

test("diff without an adapter or --file says what it needs", async () => {
  await withFixture(async (root) => {
    await initProject(root, ["claude"]);
    await assert.rejects(diffProject(root), /pass --file/);
  });
});

test("unlink removes marked blocks and leaves the document otherwise intact", async () => {
  await withFixture(async (root) => {
    await initProject(root, ["claude"]);
    await fs.writeFile(
      path.join(root, "CLAUDE.md"),
      [
        "# House rules",
        "<!-- BEGIN SDD-FLOW: pointer -->",
        "sdd-flow lives in .sdd-flow; start with /sdd-flow:start",
        "<!-- END SDD-FLOW: pointer -->",
        "the rest is ours",
        "",
      ].join("\n"),
    );
    await fs.writeFile(
      path.join(root, ".sdd-flow/project.md"),
      "```clojure\n{:footprint #{\"CLAUDE.md\"}}\n```\n",
    );

    const result = await unlinkProject(root);
    assert.deepEqual(result.changed, ["CLAUDE.md"]);
    assert.deepEqual(result.blocks, ["pointer"]);
    assert.equal(
      await fs.readFile(path.join(root, "CLAUDE.md"), "utf8"),
      "# House rules\nthe rest is ours\n",
    );
  });
});

test("installed project-init skill is manual-only and carries both :greenfield and :mature modes", async () => {
  await withFixture(async (root) => {
    await initProject(root, ["antigravity", "claude"]);
    const skill = await fs.readFile(
      path.join(root, ".claude/skills/sdd-project-init/SKILL.md"),
      "utf8",
    );
    for (const marker of [
      "disable-model-invocation: true",
      "MANUAL ONLY",
      ":manual-only",
      "# Mode",
      "ask-mode-first!",
      ":greenfield",
      ":mature",
      "# Greenfield",
      ":origin",
      ":parallel",
      ":base",
      "# Survey",
      "# Report",
      "# Write",
      "# Rollback",
      "BEGIN SDD-FLOW: starter",
      "BEGIN SDD-FLOW: pointer",
    ]) {
      assert.ok(skill.includes(marker), `project-init SKILL.md missing ${marker}`);
    }
    const command = await fs.readFile(
      path.join(root, ".claude/commands/sdd-project-init.md"),
      "utf8",
    );
    assert.ok(command.includes("disable-model-invocation: true"), "sdd-project-init command must disable model auto-invocation");
    assert.ok(command.includes("select-or-ask-mode!"), "sdd-project-init command must select or ask mode first");

    const projectTemplate = await fs.readFile(
      path.join(root, ".sdd-flow/templates/PROJECT.md"),
      "utf8",
    );
    assert.ok(projectTemplate.includes(":adapter-version 2"), "PROJECT.md skeleton must be adapter-version 2");
    assert.ok(projectTemplate.includes(":greenfield | :mature"), "PROJECT.md skeleton must document :greenfield | :mature mode");

    await fs.access(path.join(root, ".claude/commands/sdd-flow/promote.md"));
    await fs.access(path.join(root, ".agents/skills.json"));
  });
});

test("unlink deletes a greenfield starter-only agent doc completely while preserving user-extended docs", async () => {
  await withFixture(async (root) => {
    await initProject(root, ["antigravity", "claude"]);
    const agentsPath = path.join(root, "AGENTS.md");
    const claudePath = path.join(root, "CLAUDE.md");
    await fs.writeFile(
      agentsPath,
      [
        "<!-- BEGIN SDD-FLOW: starter -->",
        "# AGENTS.md",
        "Route requests through sdd-clojure-flow and .sdd-flow/project.md.",
        "<!-- END SDD-FLOW: starter -->",
        "",
      ].join("\n"),
      "utf8",
    );
    await fs.writeFile(
      claudePath,
      [
        "<!-- BEGIN SDD-FLOW: starter -->",
        "Route requests through sdd-clojure-flow.",
        "<!-- END SDD-FLOW: starter -->",
        "# Project notes",
        "Always run npm test.",
        "",
      ].join("\n"),
      "utf8",
    );
    await fs.writeFile(
      path.join(root, ".sdd-flow/project.md"),
      "```clojure\n{:footprint #{AGENTS.md CLAUDE.md}}\n```\n",
      "utf8",
    );

    const result = await unlinkProject(root);
    assert.deepEqual(result.changed.sort(), ["AGENTS.md", "CLAUDE.md"]);
    assert.deepEqual(result.blocks, ["starter", "starter"]);
    await assertMissing(agentsPath);
    assert.equal(
      await fs.readFile(claudePath, "utf8"),
      "# Project notes\nAlways run npm test.\n",
    );
  });
});

test("the contract carries the project seam and the path upward", async () => {
  await withFixture(async (root) => {
    await initProject(root, ["claude"]);
    const contract =
      (await fs.readFile(path.join(root, ".sdd-flow/FLOW_CONTRACT.md"), "utf8")) +
      "\n" +
      (await fs.readFile(path.join(root, ".sdd-flow/references/SUBSYSTEM_CONTRACTS.md"), "utf8"));
    for (const marker of [
      "(def project-adapter",
      "(def coexistence",
      "(def promotion",
      "(def canon-copy",
      ":temporal-not-simultaneous",
    ]) {
      assert.ok(contract.includes(marker), `FLOW_CONTRACT.md missing ${marker}`);
    }
    const skeleton = await fs.readFile(
      path.join(root, ".sdd-flow/templates/PROJECT.md"),
      "utf8",
    );
    for (const section of [
      "# Entry",
      "# Tools",
      "# Meters",
      "# Bans",
      "# Ceremonies",
      "# Shape",
      "# Canon copy",
    ]) {
      assert.ok(skeleton.includes(section), `PROJECT.md missing ${section}`);
    }
  });
});

async function withFixture(callback) {
  const root = await fs.mkdtemp(path.join(os.tmpdir(), "sdd-flow-test-"));
  try {
    await callback(root);
  } finally {
    await fs.rm(root, { recursive: true, force: true });
  }
}

async function filePaths(root, relative = "") {
  const absolute = path.join(root, relative);
  const result = [];
  for (const entry of await fs.readdir(absolute, { withFileTypes: true })) {
    const child = path.join(relative, entry.name);
    if (entry.isDirectory()) {
      result.push(...(await filePaths(root, child)));
    } else {
      result.push(child.split(path.sep).join("/"));
    }
  }
  return result.sort();
}

async function assertDirectory(root, relative) {
  assert.equal((await fs.stat(path.join(root, relative))).isDirectory(), true);
}

async function assertMissing(absolutePath) {
  await assert.rejects(fs.access(absolutePath), { code: "ENOENT" });
}


test("paired claude+antigravity deduplicates via .agents/skills.json while solo antigravity writes .agents/skills", async () => {
  await withFixture(async (pairedRoot) => {
    await initProject(pairedRoot, ["claude", "antigravity"]);
    const skillsJson = JSON.parse(
      await fs.readFile(path.join(pairedRoot, ".agents/skills.json"), "utf8"),
    );
    assert.deepEqual(skillsJson, { entries: [{ path: ".claude/skills" }] });
    await assertMissing(path.join(pairedRoot, ".agents/skills"));
  });

  await withFixture(async (soloRoot) => {
    await initProject(soloRoot, ["antigravity"]);
    await fs.access(path.join(soloRoot, ".agents/skills/sdd-clojure-flow/SKILL.md"));
    await assertMissing(path.join(soloRoot, ".agents/skills.json"));
    await assertMissing(path.join(soloRoot, ".claude"));
  });
});

test("codex is rejected and zero codex or openai.yaml artifacts remain in package sources", async () => {
  await withFixture(async (root) => {
    await assert.rejects(
      initProject(root, ["codex"]),
      /unsupported tools: codex/,
    );
  });

  const pkgRoot = path.resolve(path.dirname(new URL(import.meta.url).pathname), "..");
  const banned = /\bcodex\b|openai\.yaml|request_user_input|\$sdd-/iu;
  async function checkTree(rel) {
    const abs = path.join(pkgRoot, rel);
    const stat = await fs.stat(abs);
    if (stat.isFile()) {
      const content = await fs.readFile(abs, "utf8");
      assert.doesNotMatch(content, banned, `banned Codex token found in ${rel}`);
      return;
    }
    for (const entry of await fs.readdir(abs, { withFileTypes: true })) {
      await checkTree(path.join(rel, entry.name));
    }
  }
  for (const target of ["package.json", "README.md", "src", "templates", ".github"]) {
    await checkTree(target);
  }
});


test("cold-start # Load stays within 20 KB and every SKILL.md stays under 15 KB", async () => {
  await withFixture(async (root) => {
    await initProject(root, ["antigravity", "claude"]);
    const entrySkill = await fs.readFile(
      path.join(root, ".claude/skills/sdd-clojure-flow/SKILL.md"),
      "utf8",
    );
    const coreNotation = await fs.readFile(
      path.join(root, ".sdd-flow/references/CLOJURE_NOTATION.md"),
      "utf8",
    );
    const startupBytes = Buffer.byteLength(entrySkill) + Buffer.byteLength(coreNotation);
    assert.ok(
      startupBytes <= 20 * 1024,
      `sdd-clojure-flow startup load must stay <= 20 KB, got ${startupBytes} bytes`,
    );

    const coreContract = await fs.readFile(
      path.join(root, ".sdd-flow/FLOW_CONTRACT.md"),
      "utf8",
    );
    assert.ok(
      Buffer.byteLength(coreContract) <= 25 * 1024,
      `core FLOW_CONTRACT.md must stay <= 25 KB, got ${Buffer.byteLength(coreContract)} bytes`,
    );

    const skillsDir = path.join(root, ".claude/skills");
    for (const entry of await fs.readdir(skillsDir, { withFileTypes: true })) {
      if (!entry.isDirectory()) continue;
      const skillBytes = Buffer.byteLength(
        await fs.readFile(path.join(skillsDir, entry.name, "SKILL.md"), "utf8"),
      );
      assert.ok(
        skillBytes <= 15 * 1024,
        `${entry.name}/SKILL.md must stay <= 15 KB, got ${skillBytes} bytes`,
      );
    }
  });
});


test("every canonical example document lints with zero errors and leaks no FantasyMayor symbols", async () => {
  await withFixture(async (root) => {
    await initProject(root, ["antigravity", "claude"]);
    const exampleTargets = [
      ".sdd-flow/references/EXAMPLES.md",
      ".claude/skills/sdd-algorithm-sketch/examples.md",
      ".claude/skills/sdd-algorithm-lift/examples.md",
      ".claude/skills/sdd-code-critic/examples.md",
      ".claude/skills/sdd-code-distill/examples.md",
      ".claude/skills/sdd-backbrief/examples.md",
      ".claude/skills/sdd-restate/examples.md",
    ];
    for (const rel of exampleTargets) {
      const result = await lint(path.join(root, rel));
      const errors = result.diagnostics.filter((d) => d.severity === ":error");
      assert.deepEqual(
        errors,
        [],
        `${rel} has lint errors: ${JSON.stringify(errors)}`,
      );
    }
  });

  const pkgRoot = path.resolve(path.dirname(new URL(import.meta.url).pathname), "..");
  const leaked = /\b(?:BuildDistrict|DistrictBuilt|TurnsComponent|HexIdComponent|IModeSystem|AppStateRequestedEvent|EventRingSlot)\b|:one-frame-event/u;
  async function checkNoLeaks(rel) {
    const abs = path.join(pkgRoot, rel);
    const stat = await fs.stat(abs);
    if (stat.isFile()) {
      const content = await fs.readFile(abs, "utf8");
      assert.doesNotMatch(content, leaked, `project-specific leak in ${rel}`);
      return;
    }
    for (const entry of await fs.readdir(abs, { withFileTypes: true })) {
      await checkNoLeaks(path.join(rel, entry.name));
    }
  }
  await checkNoLeaks("templates");
  await checkNoLeaks("README.md");
});

test("installed contract, templates and skills carry the OPORD 5W hybrid (:why, :when, 5W translator brief)", async () => {
  await withFixture(async (root) => {
    await initProject(root, ["antigravity", "claude"]);
    const read = (rel) => fs.readFile(path.join(root, rel), "utf8");

    const notation = await read(".sdd-flow/references/CLOJURE_NOTATION.md");
    assert.ok(notation.includes(':why "broader intent'), "CLOJURE_NOTATION.md missing :why task field");
    assert.ok(notation.includes(':when "optional runtime trigger'), "CLOJURE_NOTATION.md missing :when task field");

    const fields = await read(".sdd-flow/references/ARTIFACT_FIELDS.md");
    assert.ok(fields.includes(":opord"), "ARTIFACT_FIELDS.md missing :opord");

    const contract = await read(".sdd-flow/FLOW_CONTRACT.md");
    assert.ok(contract.includes("with :why beside the single local :goal"), "FLOW_CONTRACT.md missing gated :why rule");
    assert.ok(contract.includes(":compass"), "FLOW_CONTRACT.md missing emergent-decision :why compass");

    const flowTemplate = await read(".sdd-flow/templates/FLOW.md");
    assert.ok(flowTemplate.includes(':why "broader intent'), "templates/FLOW.md missing :why");
    assert.ok(flowTemplate.includes(":when ^:optional"), "templates/FLOW.md missing optional :when");

    const entrySkill = await read(".claude/skills/sdd-clojure-flow/SKILL.md");
    assert.ok(entrySkill.includes(":five-w"), "sdd-clojure-flow/SKILL.md missing :five-w check");
    assert.ok(entrySkill.includes("put two :goal values in one task"), "sdd-clojure-flow/SKILL.md missing two-:goal ban");

    const sketchSkill = await read(".claude/skills/sdd-algorithm-sketch/SKILL.md");
    assert.ok(sketchSkill.includes(":compass"), "sdd-algorithm-sketch/SKILL.md missing # Contra :why compass");

    for (const key of [":who", ":what", ":when", ":where", ":why"]) {
      assert.ok(contract.includes(key), `FLOW_CONTRACT.md (def code-writing) missing 5W brief key ${key}`);
    }
  });
});

test("generator translation examples stay purely positive while sdd-code-critic and project-owned rejections.md survive update and uninstall", async () => {
  await withFixture(async (root) => {
    await initProject(root, ["antigravity", "claude"]);
    const contractText = await fs.readFile(path.join(root, ".sdd-flow/FLOW_CONTRACT.md"), "utf8");
    assert.ok(contractText.includes("two-tier for RAG and symbol navigation"), "FLOW_CONTRACT.md (def code-writing) must carry two-tier RAG summary rule");
    assert.ok(!contractText.includes(":bad-code"), "FLOW_CONTRACT.md must not leak :bad-code snippets");
    const criticExamplesText = await fs.readFile(path.join(root, ".claude/skills/sdd-code-critic/examples.md"), "utf8");
    assert.ok(criticExamplesText.includes(":builtin-summary-drift"), "critic examples must carry :builtin-summary-drift");

    await fs.access(path.join(root, ".sdd-flow/templates/REJECTIONS.md"));
    const rejectionsPath = path.join(root, ".sdd-flow/rejections.md");
    const customLog = '# Entries\n\n```clojure\n[{:id :r-1 :at "2026-11-25" :category :leak :opord {:why "w" :goal "g" :where "x"} :details [{:human-opinion "leaked" :bad-code "static cache"}]}]\n```\n';
    await fs.writeFile(rejectionsPath, customLog, "utf8");

    const manifest = JSON.parse(await fs.readFile(path.join(root, ".sdd-flow/manifest.json"), "utf8"));
    assert.ok(!Object.hasOwn(manifest.managedFiles, ".sdd-flow/rejections.md"));

    await updateProject(root);
    assert.equal(await fs.readFile(rejectionsPath, "utf8"), customLog);

    await uninstallProject(root);
    assert.equal(await fs.readFile(rejectionsPath, "utf8"), customLog);
  });
});

// The framework is measured on real projects and carries none of them: a
// ticket id of somebody's tracker is the cheapest sign that a piece of a
// project came along with a lesson learned there.
test("no file the framework ships carries a ticket id of a project it was measured on", async () => {
  const pkgRoot = path.resolve(path.dirname(new URL(import.meta.url).pathname), "..");
  const ticket = /\b(?!(?:UTF|SHA|ISO|RFC|MD|ES|HTTP|TLS)-)[A-Z]{2,6}-[0-9]{1,5}\b/gu;
  const found = [];
  async function walk(rel) {
    const abs = path.join(pkgRoot, rel);
    const stat = await fs.stat(abs);
    if (stat.isDirectory()) {
      for (const name of await fs.readdir(abs)) await walk(path.join(rel, name));
      return;
    }
    if (!/\.(?:md|js|json|ya?ml)$/u.test(rel)) return;
    for (const match of (await fs.readFile(abs, "utf8")).matchAll(ticket)) found.push(`${rel}: ${match[0]}`);
  }
  for (const rel of ["templates", "src", "bin", "evals", "README.md"]) await walk(rel);
  assert.deepEqual(found, []);
});

// The package took its own name in 0.10; the command keeps its first name as
// a second one, and speaks in whichever name it was called by.
test("the command answers to both names and its usage speaks in the one it was called by", async () => {
  const pkgRoot = path.resolve(path.dirname(new URL(import.meta.url).pathname), "..");
  const pkg = JSON.parse(await fs.readFile(path.join(pkgRoot, "package.json"), "utf8"));
  assert.equal(pkg.name, "agreefirst");
  assert.deepEqual(pkg.bin, { agreefirst: "./bin/sdd-flow.js", "sdd-flow": "./bin/sdd-flow.js" });

  const { main, programName } = await import("../src/cli.js");
  assert.equal(programName("agreefirst"), "agreefirst");
  assert.equal(programName("sdd-flow"), "sdd-flow");
  assert.equal(programName("sdd-flow.js"), "sdd-flow", "node bin/sdd-flow.js reads as the first name");
  assert.equal(programName("agreefirst.cmd"), "agreefirst");
  assert.equal(programName("something-else"), "sdd-flow");

  await assert.rejects(main(["nope"], { program: "agreefirst" }), /agreefirst init \[project\]/u);
  await assert.rejects(main(["nope"]), /sdd-flow init \[project\]/u);
});
