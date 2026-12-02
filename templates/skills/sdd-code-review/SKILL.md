---
name: sdd-code-review
description: Check that a change does what the task asked by running the project's own meters and checks — build, tests, the checks the project registers — and reading each row of the task's acceptance, then give the behavior verdict with the level every failure returns to. Use when the user invokes sdd-code-review or /sdd-review, or during execution verification.
---

# Load

```clojure
{:requires [".sdd-flow/references/CLOJURE_NOTATION.md"]
 :light "this file is the whole procedure — the glossary is the only other read"
 :missing (:then (stop!)
                 (tell-user! "run sdd-flow doctor ."))
 :project (when (project-adapter-present? ".sdd-flow/project.md")
            (:then (read-last! ".sdd-flow/project.md")))
 :adapter-gives "# Meters — the instruments that mean done here — and the check tools of # Tools"}
```

# Activate

```clojure
{:fits "code that was just written or changed, and a statement of what it must do"
 :by #{"the user invokes the skill or /sdd-review, naming the change — a diff, files, a task"
       "the lifecycle, during execution verification"}
 :runs-in "this session — it reads what the instruments print, not every file as a stranger"
 :mutates "# Acceptance of the active FLOW and nothing else; a fix is a new task step, never done from the review"}
```

# Run

```clojure
(-> (:step-1 "run what the project says means done — the adapter's meters, its registered check tools, the build and tests the structure names")
    (:step-2 "read every row of # Acceptance and write its :actual and :status from what ran")
    (:step-3 "where a meter points into a file, read those lines — only those")
    (:step-4 "when eval is on (.sdd-flow/config.json eval != false; check 'sdd-flow eval'), run sdd-code-critic in :audit mode (fresh subagent over diff + 5W OPORD + .sdd-flow/rejections.md) and log 'sdd-flow stats pass' or 'sdd-flow stats critic-reject <:matched...>' — a :reject fails before troubling the owner; when eval is off, skip :audit and proceed to :step-5")
    (:step-5 "ask the owner for the check only the owner can make — play the scene, try the screen — when the task names one; if the owner rejects code, run sdd-code-critic :record (including 'sdd-flow stats human-reject') and when eval was off offer 'sdd-flow eval on'"))
```

# Verdict

```clojure
{:behavior #{:met :failed :pending}
 :met "every acceptance row at target, every addition accepted, the owner's own check passed where one is named"
 :pending "a row that only the owner can read has not been read yet"
 :failure "{:what \"what failed\" :level #{:survey :algorithm :code} :returns-to \"the step the chain runs again from\"}"
 :levels {:survey "a fact the change stood on was false — the survey, then everything after it"
          :algorithm "the algorithm computes the wrong thing — the algorithm, then the structure and the code"
          :code "the translation slipped — the code alone"}
 :boundary "a behavioral failure is returned to the level where the fault lives (:survey, :algorithm, or :code) rather than patched with workarounds"}
```

# Report

```clojure
{:tell "in prose: the verdict, every failure with its level, what ran and what it printed in one line each"
 :record "# Acceptance of the active FLOW — :actual and :status per row, :level on a failed one; standalone, the report is told and nothing is written"
 :never #{"a green that rests on a row nobody read"
          "a failure without a level"
          "rereading every touched file whole by default — the owner calls for that explicitly when they want it"}}
```
