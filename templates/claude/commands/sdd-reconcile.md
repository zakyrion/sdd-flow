---
description: Make the owner's decisions fit each other — one picture of the decisions in force, the knots between them proven on real numbers, and questions sorted by who decides
---

```clojure
{:command :sdd-reconcile
 :requires ".claude/skills/sdd-reconcile/SKILL.md"
 :input "$ARGUMENTS"   ;; [operation, task or block]; empty takes the active one
 :then (:then (invoke-skill!)
              (read-the-chain-of-decisions!)
              (draw-the-decision-map!)
              (tell-the-owner!))}
```
