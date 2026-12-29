---
description: Walk through code for a reader who has not opened it (:explain), or maintain FM 6-0 / ADP 6-0 shared understanding (BRIEF.md) before code (:plan) and before human review (:delta)
---

```clojure
{:command :sdd-backbrief
 :requires ".claude/skills/sdd-backbrief/SKILL.md"
 :input "$ARGUMENTS"   ;; [explain | plan | delta] [scope, task or operation]; empty picks the stage that fits
 :then (:then (invoke-skill!)
              (walk-one-case-job-before-name!)
              (write-or-refresh-brief-board!)
              (present-commander-backbrief!))}
```
