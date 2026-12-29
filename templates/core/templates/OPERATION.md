# Operation

```clojure
;; before the next sub-mission opens sdd-restate puts it anew under # Restated draft; on the owner's word that replaces this whole
{:operation :operation-id
 :was ^:optional ? ;; [{:at "YYYY-MM-DD" :task "before this turn" :turned-by "what changed it" :fell-off "what no longer holds" :closed-by 7}] — :closed-by is the register entry with the owner's word
 :why "broader intent shared across all sub-missions"
 :where ?
 :off-limits ?
 :exemplars ^:optional #{:patterns :templates :live-code :none}
 :skip ?
 :result "observable end-state of the whole operation"}
```

# Standing decided

```clojure
;; cross-mission invariants only — tactical chatter stays in each archived sub-mission
{:rule-id "standing invariant set at start or promoted when a sub-mission closes"}
```

# Missions

```clojure
;; at most one sub-mission carries :status :active; :done and :dropped move immediately to Flows/Archive/<OP>/<MISSION>/
[{:mission :01-pilot
  :goal "single uniform capability of this sub-mission"
  :status :active
  :folder "Flows/<OP>/01_PILOT"}]
```

# Findings

```clojure
[{:finding :finding-id
  :at "YYYY-MM-DD"
  :fact "operation-wide verified fact from the survey"
  :verified-by "how this was established, in prose"
  :consequence "how this shapes the sub-mission split or standing rules"}]
```

# Decisions

```clojure
;; operation-level split and standing-rule decisions; tactical sub-mission choices live in the sub-mission's own FLOW.md
[{:id 1
  :asked "the operation-level question in the words the owner saw"
  :status :confirmed
  :at "YYYY-MM-DD"
  :options [{:id :a :option "split into sequential sub-missions by shape" :confidence 80}
            {:id :b :option "keep as a single FLOW" :confidence 20}]
  :chosen :a
  :value "what was decided, in words"
  :verified-by "the owner's answer, quoted — «1A»"}]
```

# Progress

```clojure
{:status :active
 :completed #{}
 :current :01-pilot
 :remaining #{:01-pilot}
 :active-mission "Flows/<OP>/01_PILOT"
 :resume-context "active sub-mission folder and what comes next"}
```
