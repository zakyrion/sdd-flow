---
description: Distill repeated rejections of one kind into a linter, a positive rule for the author, and a short back-tested ban for the critic
---

```clojure
{:command :sdd-distill
 :requires ".claude/skills/sdd-code-distill/SKILL.md"
 :input "$ARGUMENTS"   ;; a class, or what the owner keeps rejecting; empty — every class that holds five
 :then (:then (invoke-skill!)
              (draft-away-from-the-author!)
              (back-test!)
              (settle-on-the-owners-word!))}
```
