---
description: Verify and close an active SDD Clojure FLOW
---

```clojure
{:command :sdd-flow/close
 :requires ".claude/skills/sdd-clojure-flow/SKILL.md"
 :input "$ARGUMENTS"
 :note "for a sub-mission under OPERATION.md: verify # Acceptance, promote cross-mission rules to # Standing decided, archive to Flows/Archive/<OP>/<MISSION>/, and advance or close OPERATION.md"
 :then (:then (invoke-skill!)
              (check-all-acceptance!)
              (archive-only-when-done!))}
```
