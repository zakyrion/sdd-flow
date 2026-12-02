# Identity

```clojure
{:project ?
 :adapter-version 2
 :mode ?               ;; :greenfield | :mature
 :case ^:optional ?    ;; :parallel | :origin (when :mode is :mature)
 :written-at "YYYY-MM-DD"
 :written-by "sdd-project-init, confirmed by the project owner"}
```

# Entry

```clojure
{:entry ^:optional ?   ;; the document reading starts from, when the project decrees one; omit or leave empty on :greenfield
 :patterns ^:optional ? ;; the document that keeps positive code rules; without it distilled rules go to .sdd-flow/patterns.md
 :patterns-form ^:optional ? ;; :framework | :free — how a distilled rule is written; unset, the owner is asked
 :read-always #{}      ;; documents to read every session
 :never-preload #{}    ;; documents that must not be pulled in without their trigger
 :missing "no entry declared — the framework starts from the task, as it does by default"}
```

# Tools

```clojure
;; write [] when the project has no dedicated search or check tools yet; every entry is an order checked by one real call:
[{:tool ?
  :is ?               ;; what the thing is, in one line
  :answers ?          ;; the questions it settles
  :use-when ?         ;; the situation in which it MUST be used — an order
  :because ?          ;; why it beats reading files there
  :instead-of ?       ;; the search or reading it replaces
  :never-for ?        ;; what it must not be used for
  :invoke ?           ;; the literal command or tool name
  :proves ^:optional #{:exists :wired :behavior}}] ;; what it proves in the conformance check; mark only what its answer guarantees
```

# Traps

```clojure
;; write [] on :greenfield or when no expensive traps are verified yet
;; entry shape when populated: {:trap ? :where ? :avoid ? :verified-by ?}
[]
```

# Meters

```clojure
;; write [] when no automated test, lint, or check command exists yet
[{:meter ?            ;; the literal command or observable instrument
  :target ?           ;; the reading that means done
  :when ?}]           ;; the change that makes this meter apply
```

# Bans

```clojure
{:never #{}           ;; actions that must not happen at all
 :ask-first #{}       ;; actions that require the owner's word before running
 :enforced-elsewhere ^:optional ?} ;; bans the project already enforces by hook or by tooling
```

# Ceremonies

```clojure
;; write [] on :greenfield or when the project has no named procedures yet
;; entry shape when populated: {:ceremony ? :runs-at ? :owner ? :steps ^:optional ? :lifecycle-hook ^:optional ?}
[]
```

# Shape

```clojure
{:flow-home "Flows/<TASK>/FLOW.md" ;; where FLOW documents live (archive: Flows/Archive/<TASK>/)
 :sections "the canon's .sdd-flow/templates/"
 :overrides "none"}
```

# Canon copy

```clojure
{:files #{}           ;; project documents carrying a copy of framework canon, if any
 :status :none        ;; :fork | :reference | :none
 :note "sdd-flow diff reads these and reports where the copy and the installed version differ"}
```

# Extension

```clojure
{:footprint #{}       ;; project agent docs touched or created inside BEGIN/END SDD-FLOW markers (e.g. AGENTS.md, CLAUDE.md)
 :exclusive false     ;; true only when another behavioral framework governs unprefixed turns
 :note "anything this project needs that the spine does not cover — declared freely, read as project context"}
```
