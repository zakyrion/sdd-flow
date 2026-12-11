---
name: sdd-backbrief
description: Build and maintain ADP 6-0 / FM 6-0 shared understanding between commander and agent across non-trivial FLOWs and Operations — pre-code Plan Backbrief (:plan), post-code Execution Delta-Backbrief (:delta), and mid-operation decision-contradiction sync (:sync), backed by one living human-readable board (BRIEF.md) with flat active decisions, SOP vs deviations, and a <= 8-node maneuver slice diagram. Use before implementation go on Operation sub-missions or multi-file plans, before the human check in sdd-code-review, when decisions drift, or when the user invokes sdd-backbrief or /sdd-backbrief.
---

# Load

```clojure
{:requires [".sdd-flow/references/CLOJURE_NOTATION.md"]
 :fields ".sdd-flow/references/ARTIFACT_FIELDS.md — read when writing :supersedes on decisions or checking review keys"
 :examples "examples.md beside this file — decision contradiction catch, <= 8-node maneuver slice vs whole-state dump, Plan Backbrief, and SOP-vs-deviation Execution Delta-Backbrief"
 :light "this file is the whole procedure — the glossary is the only required read"
 :missing (:then (stop!)
                 (tell-user! "run sdd-flow doctor ."))
 :project (when (project-adapter-present? ".sdd-flow/project.md")
            (:then (read-last! ".sdd-flow/project.md")))
 :adapter-gives "# Shape satellite frontmatter rules, # Entry positive-rule homes, and # Ceremonies"}
```

# Activate

```clojure
{:modes [:plan :delta :sync]
 :doctrine "ADP 6-0 Shared Understanding & FM 6-0 Backbrief — # Normalize was the confirmation brief (what was ordered); a backbrief states HOW the subordinate will accomplish :why on real surveyed terrain, anchored on SOP (:exemplars / recipes) vs deviations"
 :by #{"the lifecycle at the implementation-go gate (:plan) whenever the task is an Operation sub-mission, changes > 2 product files, crosses a module boundary, or introduces a new runtime shape"
       "sdd-code-review right before asking the human operator for acceptance (:delta) whenever :plan ran, BRIEF.md exists, # Added is non-empty, or > 2 product files changed"
       "the user invokes sdd-backbrief or /sdd-backbrief [plan | delta | sync] directly at any time"}
 :light-skip "a uniform 1-2 file local edit with no new contracts and no standing-decision tension skips automatic backbrief unless requested"}
```

# Board

```clojure
(def human-board
  {:home "Flows/<OP>/BRIEF.md for an Operation (one living board across all sub-missions), or Flows/<TASK>/BRIEF.md for a standalone FLOW"
   :for "human eyes — plain Markdown prose, flat Markdown tables, and one small Mermaid (or project-standard) maneuver slice diagram; zero Clojure EDN fences"
   :snapshot-law "overwrite BRIEF.md as a current <= 90-second snapshot on every run — never append chronological logs or let it grow into a diary"
   :frontmatter "where the project adapter's # Shape requires frontmatter on task-folder files, mark BRIEF.md as a reference satellite while active (never session-start read: always) and archive when the FLOW or Operation archives"
   :sections ["1. Intent & Current Mission — 2-3 plain sentences linking :why to the active :goal and mission progress"
              "2. Active Decisions & Standing Rules — flat table (Topic | Active Rule | Why | Source / Supersedes) restated in plain words, zero bare ids"
              "3. Maneuver Slice — one diagram of <= 8 nodes on a single axis showing only this mission's flow or data slice"
              "4. SOP vs Deviations & Inspection Hotspots — files cloning SOP 1-to-1 vs exact file:line deviations, # Added, and risks"]})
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
   :order (-> (:step-1 "compare the actual diff and # Added against the agreed Plan Backbrief — state in one honest sentence whether execution held to plan or where code reality forced an adjustment")
              (:step-2 "triage every changed product file into two review buckets: SOP Clones (1-to-1 with the named exemplar — safe to skim) vs Deviations, Friction & # Added (every departure from SOP, lifetime/state edge, or addition with exact file:line and why)")
              (:step-3 "state quality signals in plain words: what meters and :conform proved automatically vs what stays :owner or :unproven")
              (:step-4 "pick 2-4 Commander Inspection Hotspots — exact file:line anchors where 5 minutes of human reading gives the highest quality leverage")
              (:step-5 "refresh BRIEF.md with the post-code triage and present the concise review brief in chat"))
   :never #{"black-box 'N files compiled, critic :pass' hand-offs on multi-file diffs"
            "forcing the human to hunt through 15 identical boilerplate clones to find the 2 tricky deviations"}})
```

# Sync

```clojure
(def sync-backbrief  ;; on-demand shared-understanding recovery for long FLOWs and Operations
  {:when "the commander runs /sdd-backbrief sync, resumes after a long gap or compaction, or suspects conflicting decisions"
   :order (-> (:step-1 "read OPERATION.md (when present), the active FLOW.md, and current git status/diff")
              (:step-2 "unify # Standing decided and # Decisions by topic, hunting for contradictions, duplicate rules, or rules pointing at retired contracts")
              (:step-3 "rebuild BRIEF.md from scratch as one clean snapshot: progress, active topic decisions, <= 8-node slice of current work, and current SOP vs deviations")
              (:step-4 "report any detected contradiction or drift to the commander with rated options to settle via decision-revisit or :supersedes"))
   :standalone "with no active FLOW, summarize the named scope or diff as a one-screen shared-understanding brief in chat without writing BRIEF.md"})
```

# Tell

```clojure
{:owner {:brief "one screen of prose: how the plan or diff fulfills :why, active decisions & any caught conflict (:supersedes), SOP clones vs deviations/hotspots (with file:line on :delta), and the <= 8-node maneuver slice — BRIEF.md holds the full scannable board on disk"
         :questions "numbered — inside a FLOW by the register, the numbers running through the flow; options lettered and rated, one the simplest; the owner answers «1A, 2B, 3 — as you propose», through the harness's choice dialog where it offers one"
         :never #{"Clojure EDN walls in the human brief"
                  "diagrams > 8 nodes or mixing registration and runtime axes"
                  "silently superseding a prior confirmed decision"}}}
```
