---
description: Write the task anew from everything learned — was and became — and turn the cycle again as often as you like, just to think
---

```clojure
{:command :sdd-restate
 :requires ".claude/skills/sdd-restate/SKILL.md"
 :input "$ARGUMENTS"   ;; [task, operation or a raw idea]; empty takes the active one, or the talk itself
 :then (:then (invoke-skill!)
              (gather-what-was-learned!)
              (write-the-task-from-zero!)
              (show-was-and-became!)
              (wait-for-the-owner!))}
```
