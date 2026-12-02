---
disable-model-invocation: true
description: Manually bootstrap sdd-flow on a clean project (:greenfield) or integrate it into an existing project (:mature)
---

```clojure
{:command :sdd-project-init
 :manual-only true
 :requires ".claude/skills/sdd-project-init/SKILL.md"
 :input "$ARGUMENTS" ;; optional: greenfield | mature; when omitted, ask the developer first
 :then (:then (invoke-skill!)
              (select-or-ask-mode!)
              (cond
                (greenfield-mode?) (scan-stack-and-tools!)
                :else (survey-the-project!))
              (report-before-writing!))}
```
