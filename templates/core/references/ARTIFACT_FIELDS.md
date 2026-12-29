# Task and review fields

```clojure
(def review-fields
  {:finding {:verified-by "what established it — the tool and its call, or the read and the file; a search or whole-file read where a registered tool answers says why the tool could not"}
   :trap {:trap "what misbehaves" :where "file, symbol or library" :avoid "what to do instead" :verified-by "how it was established"}
   :review-failure {:what "what failed"
                    :level "#{:task :survey :algorithm :code} — where the fault lives"
                    :returns-to "the step to revisit"}
   :rejection {:id "an :r- keyword"
               :at "the date the human operator rejected the code"
               :category "error class keyword — unified by meaning when the class is distilled"
               :opord "{:why :goal :where} of the task where the code failed"
               :details "[{:human-opinion :context :bad-code :acceptable-when}] — what was wrong, where it stands, the fragment alone, and optional false-positive boundary"}
   :ban {:id "a :ban- keyword" :category "the class" :distilled-at "the date" :ban "one sentence" :examples "one or two {:context :bad-code :acceptable-when}" :rule "where the positive rule stands, or :none" :from "the archived :r- ids"}
   :patterns-form "#{:framework :free} — a rule as the :pattern map below, or as the agent judges best, opening with the code it governs"
   :pattern {:pattern "keyword" :where "the code it governs" :do "the rule" :template "clean code" :why "what it protects"}
   :conform-row {:item "what the task asked, in its words" :status "#{:present :missing :partial :contradicts :off-limits :unproven :owner}" :at "file:line" :proof "#{:exists :wired :behavior}" :by "the tool call that showed it"}
   :from-code {:from-code "what the code holds that no item asks for" :at "file:line" :by "the tool call that showed it"}
   :added {:added "an addition its author declared in # Added" :at "file:line" :why "why the task could not be done without it" :status "#{:open :accepted :removed}"}
   :audit-report {:conform "{:verdict #{:pass :reject :pending} :rows :from-code :ambiguous :discovered}"
                  :critic "{:verdict #{:pass :reject} :findings [{:file :matched :why-bad :level}]} — present only when the step ran"}
   :eval-stat "{:at :outcome #{:conform-pass :conform-reject :pass :critic-reject :human-pass :human-reject} :on [:reason ...] :task :id :why} — one-line telemetry event in .sdd-flow/evals.edn, aggregated by sdd-flow stats; :pass is the critic's; :conform-reject always carries :why"
   :supersedes "optional integer id or vector of ids on a # Decisions entry when a newly confirmed decision replaces an earlier distinct decision's rule — written by sdd-restate"
   :brief-board "Flows/<OP>/BRIEF.md or Flows/<TASK>/BRIEF.md — living human-prose shared-understanding board maintained by sdd-backbrief (rules in force, <= 8-node case slice, SOP clones vs file:line deviations)"
   :decision-map "Flows/<OP>/DECISIONS.puml or Flows/<TASK>/DECISIONS.puml — the picture sdd-restate (# Reconcile) draws when many decisions piled up: cards in force aliased by register id, numbered circles for knots proven on real numbers, comment header indexing every register id"
   :was "[{:at :task :turned-by :fell-off :closed-by int}] on a contract or an operation — one map per turn of sdd-restate, the oldest first; :fell-off names in words what no longer holds, an answer among it by its number; :closed-by is written on the owner's word on the new text and names that confirmed entry — of the register in the same file or, for a sub-mission, of its operation's in OPERATION.md (:register/was-closed-by); the contract holds the answers given before that word, and the answers and # Amendments after it bind beside it and are audited by themselves"
   :where-map "[{:at \"file, type or folder\" :job \"what it does, in a few words\" :change #{:stays :changes :comes :goes}}] — :where of a contract after sdd-restate: the code as it stands once the task is done; a part that :comes names work nobody does today"
   :restated-draft "# Restated draft in FLOW.md or OPERATION.md — the task written anew and not yet agreed; on the owner's word it replaces # Confirmed contract or # Operation and its section goes; found on resume, it means the stop was not answered"
   :amendment {:amendment "an :a- keyword" :received-at "the date" :raw-request "verbatim" :normalized "the IR" :confirmed "the owner's word"}
   :authority "FLOW_CONTRACT.md, sdd-code-critic, sdd-code-review, sdd-backbrief, and sdd-restate define the rules; this map is the reading of the keys"})
```

# Algorithm fields

```clojure
(def algorithm-fields
  {:document "Flows/<TASK>/ALGO_<NAME>.md or Flows/ALGO_<NAME>.md — one algorithm"
   :makes "the result in one phrase"
   :criterion "the selection rule"
   :data "structures: {:key {:type RealType :holds \"what lies in it\" :from \"where it comes from\"}}"
   :flow "the spine: (-> (:step-N \"one phrase\") ...) — one completed action per step"
   :branch "a step that really branches: (:step-N (cond \"condition\" \"what happens\" :else \"otherwise\")) — a loop says «and back here» in its result"
   :step-detail "an optional map after the phrase — {:reads #{} :writes #{} :state \"what now exists\" :world :read} — only where the phrase alone hides what the step changes"
   :exits "conditions under which the task is not performed, each with its occasion"
   :numbers "named numbers with formulas"
   :note "on any entry: a detail that does not fit the entry's one phrase"
   :contra-outcome ":outcome on a contra entry — what the owner chose, once chosen"
   :lift-subject {:lifted-from "the files in scope"
                  :mode "#{:bound :clean} — with the code map beside the algorithm, or without it"
                  :at "the date of the reading"
                  :commit "the revision the code was read at"}
   :flag {:flag "an :f- keyword"
          :kind "#{:bug :inaccuracy :dangling-tail :unclear}"
          :where "the place in the code — a string, never a bare symbol"
          :what "what is wrong, in one phrase"
          :touches "the phrase of the step it touches, restated in place, or :none"}
   :code-map-entry {:code "the unit — file and member, a string"
                    :serves "the phrase of the step the unit serves, restated in place; a vector when it serves several; :none when it serves no step"
                    :verdict "#{:serves :plumbing :dangling :unclear}"}
   :authority "sdd-algorithm-sketch and sdd-algorithm-lift define the rules; this map is the reading of the keys"})
```

# Operation fields

```clojure
(def operation-fields
  {:document "Flows/<OP>/OPERATION.md — coordinates sequential single-:goal sub-missions under one :why"
   :operation "stable operation keyword identifier"
   :standing-decided "map of cross-mission invariants promoted on sub-mission close or set at start — inherited by every subsequent sub-mission"
   :mission-entry {:mission "keyword identifier of the sub-mission, unique in # Missions"
                   :goal "non-empty string stating the single uniform capability of this sub-mission"
                   :status "#{:pending :active :done :dropped} — at most one :active entry in # Missions (:form/missions-shape)"
                   :folder "active path Flows/<OP>/<MISSION> while :pending or :active"
                   :archive "archived path Flows/Archive/<OP>/<MISSION> once :done or :dropped"}
   :progress-keys "closed schema enforced by :form/progress-shape: #{:status :completed :current :remaining :stage :variant :mode :next :next-invocation :blocker :blocked-by :operation :active-mission :resume-context}"
   :authority "FLOW_CONTRACT.md (def operation) and .sdd-flow/templates/OPERATION.md"})
```
