import assert from "node:assert/strict";
import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import test from "node:test";
import { readAll } from "../src/clojure-reader.js";
import { doctorProject, evalCycleStatus, initProject, setEvalCycle, uninstallProject, updateProject } from "../src/core.js";
import { parseArguments } from "../src/cli.js";
import { EVALS_PATH, recordStat, reportStats } from "../src/stats.js";

async function withTempProject(run) {
  const root = await fs.mkdtemp(path.join(os.tmpdir(), "sdd-flow-stats-"));
  try {
    await run(root);
  } finally {
    await fs.rm(root, { recursive: true, force: true });
  }
}

test("empty project reports zero stats in valid Clojure EDN and text without creating evals.edn", async () => {
  await withTempProject(async (root) => {
    const edn = await reportStats(root);
    assert.equal(edn.all.audits, 0);
    assert.equal(edn.all.catchRatePct, 0);
    assert.equal(edn.all.escapeRatePct, 0);
    assert.equal(readAll(edn.report).length, 1);
    await assert.rejects(() => fs.stat(path.join(root, EVALS_PATH)));

    const txt = await reportStats(root, { text: true });
    assert.match(txt.report, /all-time: conform: 0 pass, 0 reject \| 0 audits \| clean-pass: 0 \(0% of judged, 0 unjudged\)/u);
  });
});

test("stats records one-line EDN, resolves :r-N to rejections.md :category without double-counting, and computes rolling --last N cycles", async () => {
  await withTempProject(async (root) => {
    await fs.mkdir(path.join(root, ".sdd-flow"), { recursive: true });
    await fs.writeFile(
      path.join(root, ".sdd-flow/rejections.md"),
      `# Entries

\`\`\`clojure
[{:id :r-10 :at "2026-11-27" :category :component-granularity :opord {:why "w" :goal "g" :where "x"} :details [{:human-opinion "h" :bad-code "b"}]}
 {:id :r-13 :at "2026-11-28" :category :structural-change-per-entity :opord {:why "w" :goal "g" :where "x"} :details [{:human-opinion "h" :bad-code "b"}]}]
\`\`\`
`,
      "utf8",
    );

    // Cycle 1: pass, then human-reject on both category + its :r-10 (must count as 1 category hit, not 2!)
    await recordStat(root, "pass", { at: "2026-12-01", task: "01-pilot" });
    await recordStat(root, "human-reject", {
      at: "2026-12-01",
      reasons: [":component-granularity", ":r-10"],
      task: "01-pilot",
    });

    // Cycle 2: critic-reject on :r-13 (auto-resolves to :structural-change-per-entity)
    await recordStat(root, "critic-reject", { at: "2026-12-02", reasons: [":r-13"] });

    // Cycle 3 & 4: two clean passes
    await recordStat(root, "pass", { at: "2026-12-02", task: "05-city-config" });
    await recordStat(root, "pass", { at: "2026-12-02", task: "06-district-build" });

    const rawLines = (await fs.readFile(path.join(root, EVALS_PATH), "utf8")).trim().split("\n");
    assert.equal(rawLines.length, 5);
    for (const line of rawLines) {
      assert.equal(readAll(line).length, 1);
    }

    const full = await reportStats(root, { last: 2 });
    // 4 audits, catch 1/4; the two passes nobody judged are neither clean nor escaped
    assert.equal(full.all.audits, 4);
    assert.equal(full.all.criticRejects, 1);
    assert.equal(full.all.criticPasses, 3);
    assert.equal(full.all.humanRejects, 1);
    assert.equal(full.all.cleanPasses, 0);
    assert.equal(full.all.catchRatePct, 25);
    assert.equal(full.all.escapeRatePct, 100);
    assert.equal(full.all.unjudged, 2);

    // Last 2 cycles (cycles 3 & 4): 2 clean passes, 0% escape!
    assert.equal(full.window.audits, 2);
    assert.equal(full.window.criticPasses, 2);
    assert.equal(full.window.humanRejects, 0);
    assert.equal(full.window.escapeRatePct, 0);

    // Full hotspots without window filter:
    const allHotspots = await reportStats(root);
    assert.deepEqual(allHotspots.byCategory, [
      { category: ":component-granularity", conform: 0, critic: 0, human: 1, total: 1 },
      { category: ":structural-change-per-entity", conform: 0, critic: 1, human: 0, total: 1 },
    ]);
    assert.equal(readAll(full.report).length, 1);
  });
});

test("cycle grouping keeps :pass + :human-reject together at --last 1 boundary", async () => {
  await withTempProject(async (root) => {
    await recordStat(root, "pass", { at: "2026-12-02" });
    await recordStat(root, "pass", { at: "2026-12-02" });
    await recordStat(root, "human-reject", { at: "2026-12-02", reasons: [":r-1"] });

    const win = await reportStats(root, { last: 1 });
    assert.equal(win.window.audits, 1);
    assert.equal(win.window.criticPasses, 1);
    assert.equal(win.window.humanRejects, 1);
    assert.equal(win.window.escapeRatePct, 100);
  });
});

test("stats validates arguments and survives sdd-flow update and uninstall", async () => {
  await withTempProject(async (root) => {
    await initProject(root, ["antigravity", "claude"]);
    await assert.rejects(() => recordStat(root, "critic-reject", { reasons: [] }), /requires at least one :reason/u);
    await assert.rejects(() => recordStat(root, "pass", { reasons: [":r-1"] }), /does not accept failure reason/u);

    const parsed = parseArguments(["stats", "critic-reject", ":r-13", "--on", "builtin-summary", "--task", "05-city"]);
    assert.equal(parsed.statsAction, "critic-reject");
    assert.deepEqual(parsed.reasons, [":r-13", "builtin-summary"]);
    assert.equal(parsed.task, "05-city");

    await recordStat(root, "pass", { at: "2026-12-02" });
    await updateProject(root, { force: true });
    assert.equal((await reportStats(root)).all.audits, 1);

    await uninstallProject(root);
    assert.equal((await reportStats(root)).all.audits, 1);
  });
});

test("eval cycle toggles cleanly in .sdd-flow/config.json, validates in doctor, and preserves rejections and stats", async () => {
  await withTempProject(async (root) => {
    await initProject(root, ["antigravity", "claude"]);
    assert.equal((await evalCycleStatus(root)).mode, "on");

    const off = await setEvalCycle(root, "off");
    assert.equal(off.mode, "off");
    assert.equal((await evalCycleStatus(root)).mode, "off");
    assert.equal((await doctorProject(root)).ok, true);

    await recordStat(root, "pass", { at: "2026-12-02" });
    const repOff = await reportStats(root, { text: true });
    assert.equal(repOff.evalMode, "off");
    assert.match(repOff.report, /\[eval: off\]/u);

    const on = await setEvalCycle(root, "on");
    assert.equal(on.mode, "on");
    assert.equal((await doctorProject(root)).ok, true);
    assert.equal((await reportStats(root)).all.audits, 1);

    assert.deepEqual(parseArguments(["eval", "off"]), {
      command: "eval",
      evalMode: "off",
      project: ".",
      help: false,
    });

    // Invalid non-boolean eval in config.json is caught by doctor
    const cfgPath = path.join(root, ".sdd-flow/config.json");
    const badCfg = JSON.parse(await fs.readFile(cfgPath, "utf8"));
    badCfg.eval = "invalid";
    await fs.writeFile(cfgPath, JSON.stringify(badCfg, null, 2), "utf8");
    const badDoctor = await doctorProject(root);
    assert.equal(badDoctor.ok, false);
    assert.ok(badDoctor.issues.some((i) => i.includes("eval must be one of on, conform, off")));
  });
});

test("graduation counts only passes the owner judged, and only while eval is on", async () => {
  await withTempProject(async (root) => {
    await initProject(root, ["antigravity", "claude"]);
    for (let i = 0; i < 10; i += 1) await recordStat(root, "pass", { task: `t${i}` });
    const silent = await reportStats(root);
    assert.equal(silent.all.unjudged, 10);
    assert.equal(silent.all.cleanPasses, 0);
    assert.equal(silent.graduationReady, false);

    for (let i = 0; i < 9; i += 1) await recordStat(root, "human-pass", { task: `t${i}` });
    assert.equal((await reportStats(root)).graduationReady, false);
    await recordStat(root, "human-reject", { task: "t9", reasons: [":r-1"] });
    const ten = await reportStats(root, { text: true });
    assert.equal(ten.all.cleanPassRatePct, 90);
    assert.equal(ten.graduationReady, true);
    assert.match(ten.report, /sdd-flow eval conform/u);

    await setEvalCycle(root, "conform");
    assert.equal((await reportStats(root)).graduationReady, false);
  });
});

test("the owner's word joins its own task, and stages of one attempt make one cycle", async () => {
  await withTempProject(async (root) => {
    for (const task of ["a", "b"]) {
      await recordStat(root, "conform-pass", { task });
      await recordStat(root, "pass", { task });
    }
    await recordStat(root, "human-reject", { task: "a", reasons: [":x"] });
    await recordStat(root, "human-reject", { task: "a", reasons: [":x"] }); // no new audit: not a second escape
    await recordStat(root, "human-pass", { task: "b" });
    const { all } = await reportStats(root);
    assert.equal(all.conformPasses, 2);
    assert.equal(all.audits, 2);
    assert.equal(all.cleanPasses, 1);
    assert.equal(all.escapeRatePct, 50);
    assert.equal(all.humanRejects, 2);
  });
});

test("conform-reject says what was not fulfilled and never reaches the critic's numbers", async () => {
  await withTempProject(async (root) => {
    await assert.rejects(() => recordStat(root, "conform-reject", { reasons: [":missing"] }), /requires --why/u);
    await assert.rejects(() => recordStat(root, "conform-reject", { reasons: [":ugly"], why: "x" }), /must be one of/u);
    await assert.rejects(() => recordStat(root, "conform-pass", { why: "x" }), /does not accept --why/u);
    const { entry } = await recordStat(root, "conform-reject", { task: "a", reasons: [":invented"], why: 'a "new"\nsetting' });
    assert.match(entry, /:why "a \\"new\\" setting"/u);
    await recordStat(root, "conform-pass", { task: "a" });
    await recordStat(root, "pass", { task: "a" });
    const report = await reportStats(root);
    assert.equal(report.all.conformRejects, 1);
    assert.equal(report.all.audits, 1);
    assert.equal(report.byCategory[0].conform, 1);
    assert.equal(readAll(report.report).length, 1);
    assert.equal(parseArguments(["stats", "conform-reject", ":missing", "--why", "no sink"]).why, "no sink");
  });
});

test("eval has three modes and reads the booleans of 0.8", async () => {
  await withTempProject(async (root) => {
    await initProject(root, ["claude"]);
    const file = path.join(root, ".sdd-flow/config.json");
    const config = JSON.parse(await fs.readFile(file, "utf8"));
    for (const [value, mode] of [[true, "on"], [false, "off"], ["conform", "conform"]]) {
      await fs.writeFile(file, JSON.stringify({ ...config, eval: value }));
      assert.equal((await evalCycleStatus(root)).mode, mode);
      assert.equal((await doctorProject(root)).ok, true);
    }
    assert.equal(parseArguments(["eval", "conform"]).evalMode, "conform");
    await assert.rejects(() => setEvalCycle(root, "maybe"), /must be one of/u);
  });
});

test("a distilled class keeps its archived ids and shows what returned after its ban", async () => {
  await withTempProject(async (root) => {
    await fs.mkdir(path.join(root, ".sdd-flow"), { recursive: true });
    const doc = (form) => `# Entries\n\n\`\`\`clojure\n[${form}]\n\`\`\`\n`;
    await fs.writeFile(path.join(root, ".sdd-flow/rejections-archive.md"), doc("{:id :r-1 :category :old-name}"));
    await fs.writeFile(
      path.join(root, ".sdd-flow/rejections.md"),
      doc('{:id :ban-1 :category :alloc :distilled-at "2026-12-02" :ban "b" :examples [{:bad-code "x"}] :from [:r-1]}'),
    );
    await recordStat(root, "human-reject", { at: "2026-12-02", reasons: [":r-1"] });
    const before = await reportStats(root);
    assert.equal(before.byCategory[0].category, ":alloc");
    assert.equal(before.byCategory[0].sinceBan, undefined);

    await recordStat(root, "critic-reject", { at: "2026-12-03", reasons: [":ban-1"] });
    const after = await reportStats(root);
    assert.deepEqual(after.byCategory[0].sinceBan, { critic: 1, human: 0 });
    assert.equal(readAll(after.report).length, 1);
  });
});
