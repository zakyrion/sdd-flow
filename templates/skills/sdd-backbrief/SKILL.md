---
name: sdd-backbrief
description: Tell the owner how code works and what was done in it, as to a reader who has not opened the code (:explain), and keep ADP 6-0 / FM 6-0 shared understanding across non-trivial FLOWs and Operations — pre-code Plan Backbrief (:plan), post-code Execution Delta-Backbrief (:delta), mid-operation decision-contradiction sync (:sync) — on one living human-readable board (BRIEF.md). Use when the owner asks to be walked through code or a change, before implementation go on Operation sub-missions or multi-file plans, before the human check in sdd-code-review, when decisions drift, or when the user invokes sdd-backbrief or /sdd-backbrief.
---

# Load

```clojure
{:requires [".sdd-flow/references/CLOJURE_NOTATION.md"]
 :fields ".sdd-flow/references/ARTIFACT_FIELDS.md — read when writing :supersedes on decisions or checking review keys"
 :examples "examples.md beside this file — decision contradiction catch, <= 8-node slice vs whole-state dump, Plan Backbrief, Delta-Backbrief as the owner reads it"
 :light "this file is the whole procedure — the glossary is the only required read"
 :missing (:then (stop!)
                 (tell-user! "run sdd-flow doctor ."))
 :project (when (project-adapter-present? ".sdd-flow/project.md")
            (:then (read-last! ".sdd-flow/project.md")))
 :adapter-gives "# Shape satellite frontmatter rules, # Entry positive-rule homes, and # Ceremonies"}
```

# Activate

```clojure
{:modes [:explain :plan :delta :sync]
 :doctrine "ADP 6-0 Shared Understanding & FM 6-0 Backbrief — # Normalize was the confirmation brief (what was ordered); a backbrief states HOW the subordinate will accomplish, or did accomplish, :why on real surveyed terrain — to a commander who was not on that terrain"
 :by #{"the owner asks, in any words, how code works or what was done in it (:explain)"
       "the lifecycle at the implementation-go gate (:plan) whenever the task is an Operation sub-mission, changes > 2 product files, crosses a module boundary, or introduces a new runtime shape"
       "sdd-code-review right before asking the human operator for acceptance (:delta) whenever :plan ran, BRIEF.md exists, # Added is non-empty, or > 2 product files changed"
       "the user invokes sdd-backbrief or /sdd-backbrief [explain | plan | delta | sync] directly at any time"}
 :light-skip "a uniform 1-2 file local edit with no new contracts and no standing-decision tension skips automatic backbrief unless requested"}
```

# Reader

```clojure
(def reader  ;; whom every text here is written for, the board included
  {:knows "the product, the goal they set, the schemes they approved, and programming"
   :has-not-seen "the code and the decision log — a class, a field, a folder or a decision number tells them nothing by itself"
   :job-before-name "say what has to happen, then who does it; a name the story can do without stays out"
   :check "before sending, go through the code names one by one — the sentence where a name first appears says its job, or the name goes; a decision number gives way to what was decided"})
```

# Explain

```clojure
(def explain-code  ;; :explain on its own, and how :delta tells a change
  {:order (-> (:step-1 "read the code in scope whole and its scheme; pick one case from the product, with real numbers, that runs through the main path")
              (:step-2 "open with what this code does for the player or user and what they would see without it — no code name yet")
              (:step-3 "draw the path of the case, <= 8 boxes — the job in the box, the code name under it — where the owner sees it: in the chat when it renders there, otherwise a scheme file in the project's own format")
              (:step-4 "walk the case in the order things happen, not by folders or layers; a class enters when its turn comes — its job, its name, a link to its file")
              (:step-5 "give each why as what the simpler way would break in this same case; when nothing would break, say it is a doubt")
              (:step-6 "stop after one part and name the next in a line; the owner interrupts, asks, or says go on"))
   :part "one screen, at most 7 new code names"
   :every-class "when the owner wants every class, case follows case until each has had its turn; a class no case reaches is named at the end as a doubt"
   :told {:bad "`IOutboxSystem` (Core). The interface has three commands (`StartSession`, `Enqueue`, `Remove`), a `Pending` list and two events. `Enqueue` reads no config: all are taken once in `StartSession`. Explicit fields instead of an array are what you rejected in r-7, determinism is decision 12."
          :good "A purchase must survive a lost connection. Take one: at 10:00 the player buys a hat in a tunnel.
                 1. Before anything is sent, the purchase is written to the phone's disk; one class owns that list, `Outbox`.
                 2. Every 30 seconds the oldest purchase goes to the server; `OutboxSender` does it. At 10:00 there is no network, so the hat stays on the list.
                 3. At 10:01 the server accepts it, and only now the hat leaves the list.
                 Why the disk and not memory: the player may close the game in the tunnel, and a paid hat would be gone.
                 A doubt: the 30 seconds are written in the code, so a designer cannot change them.
                 Next: what the player sees while the hat is on its way."}})  ;; bad — from a real run, the subject changed
```

# Board

```clojure
(def human-board
  {:home "Flows/<OP>/BRIEF.md for an Operation (one living board across all sub-missions), or Flows/<TASK>/BRIEF.md for a standalone FLOW"
   :for "human eyes — plain Markdown prose, flat Markdown tables, and one small Mermaid (or project-standard) maneuver slice diagram; zero Clojure EDN fences"
   :snapshot-law "overwrite BRIEF.md as a current <= 90-second snapshot on every run — never append chronological logs or let it grow into a diary"
   :frontmatter "where the project adapter's # Shape requires frontmatter on task-folder files, mark BRIEF.md as a reference satellite while active (never session-start read: always) and archive when the FLOW or Operation archives"
   :sections ["1. What we are doing and why — the task as last written anew (sdd-restate), 2-3 plain sentences linking :why to the active :goal and mission progress"
              "2. Rules in force — flat table (Topic | Rule | Why | Source / Supersedes) in plain words, zero bare ids"
              "3. How it works — the path of one case, <= 8 nodes on a single axis, only this mission's part; a node says the job, the code name stands under it"
              "4. Where to look — what repeats a known pattern and can be skimmed, what departs from it and why (file:line), # Added, and risks"]})
```

# Plan

```clojure
(def plan-backbrief  ;; FM 6-0 backbrief after survey/planning, before implementation go
  {:order (-> (:step-1 "audit # Standing decided (OPERATION.md) and # Decisions (FLOW.md) against the proposed plan — collapse chronological votes into one active rule per topic in plain words")
              (:step-2 "contradiction check: if any planned step conflicts with, narrows, or replaces an earlier confirmed decision or standing rule, flag it as an explicit conflict (:supersedes) question for the commander instead of burying or silently overriding it")
              (:step-3 "separate SOP clones (:exemplars / recipes) from deviations and friction; check cognitive batch size — when a new unverified code shape spans > 3 files, propose piloting 1 exemplar file first before stamping clones")
              (:step-4 "draw one maneuver concept sketch (<= 8 nodes, one axis: trigger -> touched units/data -> observable effect, marking [NEW]/[MOD] vs immediate neighbor) — cut out unrelated systems and never mix DI registration with runtime event flow")
              (:step-5 "write or overwrite BRIEF.md and deliver the one-screen Plan Backbrief in chat before waiting for implementation go"))
   :never #{"citing bare decision numbers ('decision 17@2', ':d-4') without restating the rule in words"
            "whole-state or whole-module UML dumps over 8 nodes"
            "bundling an unpiloted new pattern across a large file wave without offering a 1-file pilot"}})
```

# Delta

```clojure
(def delta-backbrief  ;; execution AAR / human review map after meters & audit, before human-pass
  {:when "after deterministic meters and sdd-code-critic pass in sdd-code-review, before asking the commander for human-pass"
   :order (-> (:step-1 "tell the change as # Explain does — what the product does now that it did not do before, then one case through the changed path")
              (:step-2 "compare the actual diff and # Added against the agreed Plan Backbrief — state in one honest sentence whether execution held to plan or where code reality forced an adjustment")
              (:step-3 "triage every changed product file into two review buckets: SOP Clones (1-to-1 with the named exemplar — safe to skim) vs Deviations, Friction & # Added (every departure from SOP, lifetime/state edge, or addition with exact file:line and why)")
              (:step-4 "state quality signals in plain words: what meters and :conform proved automatically vs what stays :owner or :unproven")
              (:step-5 "pick 2-4 places worth 5 minutes of the owner's reading — file:line, what happens there, and what would go wrong if it were wrong")
              (:step-6 "refresh BRIEF.md with the post-code triage and present the brief in chat, in this same order"))})
```

# Sync

```clojure
(def sync-backbrief  ;; on-demand shared-understanding recovery for long FLOWs and Operations
  {:when "the commander runs /sdd-backbrief sync, resumes after a long gap or compaction, or suspects conflicting decisions"
   :order (-> (:step-1 "read OPERATION.md (when present), the active FLOW.md, and current git status/diff")
              (:step-2 "unify # Standing decided and # Decisions by topic, hunting for contradictions, duplicate rules, or rules pointing at retired contracts")
              (:step-3 "rebuild BRIEF.md from scratch as one clean snapshot: progress, active topic decisions, <= 8-node slice of current work, and current SOP vs deviations")
              (:step-4 "report any detected contradiction or drift to the commander with rated options to settle via decision-revisit or :supersedes"))
   :standalone "with no active FLOW, a closed operation or a diff is told in chat for # Reader, without writing BRIEF.md; a named module is :explain"})
```

# Tell

```clojure
{:owner {:brief "one screen of prose for # Reader, in the owner's language and in the order of the mode that ran — the product first, the code after, a caught conflict (:supersedes) never buried; BRIEF.md holds the full scannable board on disk"
         :questions "numbered — inside a FLOW by the register, the numbers running through the flow; options lettered and rated, one the simplest; the owner answers «1A, 2B, 3 — as you propose», through the harness's choice dialog where it offers one"
         :never #{"Clojure EDN walls in the human brief"
                  "diagrams > 8 nodes or mixing registration and runtime axes"
                  "silently superseding a prior confirmed decision"}}}
```
