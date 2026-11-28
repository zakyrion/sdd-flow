---
description: Resume an active SDD Clojure FLOW
---

```clojure
{:command :sdd-flow/resume
 :requires ".claude/skills/sdd-clojure-flow/SKILL.md"
 :input "$ARGUMENTS"
 :discover "active standalone Flows/<TASK>/FLOW.md, or Flows/<OP>/OPERATION.md + its single :active Flows/<OP>/<MISSION>/FLOW.md"
 :then (:then (invoke-skill!)
              (read-active-flow!)
              (validate-resume-state!)
              (apply-resume-contract!))}
```
