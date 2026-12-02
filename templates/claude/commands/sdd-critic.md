---
description: Audit code changes in one fresh subagent — conformance to the task, then quality against OPORD and .sdd-flow/rejections.md — or record human rejections
---

```clojure
{:command :sdd-critic
 :requires ".claude/skills/sdd-code-critic/SKILL.md"
 :input "$ARGUMENTS"   ;; audit [task|diff], conform [task|diff], record, on, or off
 :then (:then (invoke-skill!)
              (select-critic-mode!)
              (run-audit-or-update-rejections!))}
```
