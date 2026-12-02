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
    assert.match(txt.report, /all-time: 0 audits \| clean-pass: 0 \(0%\) \| critic-reject: 0 \(catch 0%\) \| pass: 0 \| human-reject: 0 \(escape 0%\)/u);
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
    // All-time: 4 audits (3 pass + 1 critic-reject), catch = 1/4 = 25%, escape = 1/3 = 33.3%
    assert.equal(full.all.audits, 4);
    assert.equal(full.all.criticRejects, 1);
    assert.equal(full.all.criticPasses, 3);
    assert.equal(full.all.humanRejects, 1);
    assert.equal(full.all.cleanPasses, 2);
    assert.equal(full.all.catchRatePct, 25);
    assert.equal(full.all.escapeRatePct, 33.3);

    // Last 2 cycles (cycles 3 & 4): 2 clean passes, 0% escape!
    assert.equal(full.window.audits, 2);
    assert.equal(full.window.criticPasses, 2);
    assert.equal(full.window.humanRejects, 0);
    assert.equal(full.window.escapeRatePct, 0);

    // Full hotspots without window filter:
    const allHotspots = await reportStats(root);
    assert.deepEqual(allHotspots.byCategory, [
      { category: ":component-granularity", critic: 0, human: 1, total: 1 },
      { category: ":structural-change-per-entity", critic: 1, human: 0, total: 1 },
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
    assert.equal((await evalCycleStatus(root)).enabled, true);

    const off = await setEvalCycle(root, false);
    assert.equal(off.enabled, false);
    assert.equal((await evalCycleStatus(root)).enabled, false);
    assert.equal((await doctorProject(root)).ok, true);

    await recordStat(root, "pass", { at: "2026-12-02" });
    const repOff = await reportStats(root, { text: true });
    assert.equal(repOff.evalEnabled, false);
    assert.match(repOff.report, /\[eval: off\]/u);

    const on = await setEvalCycle(root, true);
    assert.equal(on.enabled, true);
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
    assert.ok(badDoctor.issues.some((i) => i.includes("eval must be a boolean")));
  });
});

test("graduation hint triggers at >= 85% clean-pass rate over >= 10 cycles only while eval is on", async () => {
  await withTempProject(async (root) => {
    await initProject(root, ["antigravity", "claude"]);
    // 9 passes + 1 human-reject = 9 clean passes / 10 audits = 90% >= 85%
    await recordStat(root, "pass", { at: "2026-12-02" });
    await recordStat(root, "human-reject", { at: "2026-12-02", reasons: [":r-1"] });
    for (let i = 0; i < 8; i += 1) {
      await recordStat(root, "pass", { at: "2026-12-02" });
    }
    // At 9 total cycles (< 10), graduationReady must still be false
    const nine = await reportStats(root);
    assert.equal(nine.all.audits, 9);
    assert.equal(nine.graduationReady, false);

    // 10th cycle: clean pass -> 9/10 = 90% clean-pass rate -> graduationReady true!
    await recordStat(root, "pass", { at: "2026-12-02" });
    const ten = await reportStats(root, { text: true });
    assert.equal(ten.all.audits, 10);
    assert.equal(ten.all.cleanPasses, 9);
    assert.equal(ten.all.cleanPassRatePct, 90);
    assert.equal(ten.graduationReady, true);
    assert.match(ten.report, /ready to distill rules.*sdd-flow eval off/u);

    // Once switched off, graduationReady becomes false (already coasting)
    await setEvalCycle(root, false);
    const coasting = await reportStats(root, { text: true });
    assert.equal(coasting.graduationReady, false);
    assert.doesNotMatch(coasting.report, /ready to distill rules/u);
  });
});
