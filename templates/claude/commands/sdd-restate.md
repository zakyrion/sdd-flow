---
description: Issue the task anew from everything learned — was and became, the same contract consolidated, with a map of the code — as often as you like, just to think; with reconcile, first make the decisions that piled up fit each other (DECISIONS.puml)
---

```clojure
{:command :sdd-restate
 :requires ".claude/skills/sdd-restate/SKILL.md"
 :input "$ARGUMENTS"   ;; [reconcile] [task, operation or a raw idea]; empty takes the active one, or the talk itself
 :then (:then (invoke-skill!)
              (untie-knots-first-when-asked!)
              (issue-the-contract-anew!)
              (keep-it-as-a-draft!)
              (show-was-and-became!)
              (wait-for-the-owner!))}
```
