---
description: Walk the owner through code they have not opened, or build and refresh FM 6-0 / ADP 6-0 shared understanding — Plan Backbrief before code, Execution Delta-Backbrief for code review, or decision-conflict sync + BRIEF.md
---

```clojure
{:command :sdd-backbrief
 :requires ".claude/skills/sdd-backbrief/SKILL.md"
 :input "$ARGUMENTS"   ;; [explain | plan | delta | sync] [module, change, task or operation]; empty picks the stage that fits
 :then (:then (invoke-skill!)
              (check-decision-contradictions!)
              (write-or-refresh-brief-board!)
              (present-commander-backbrief!))}
```
