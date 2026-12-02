# Task and review fields

```clojure
(def review-fields
  {:finding {:verified-by "what established it — the tool and its call, or the read and the file; a search or whole-file read where a registered tool answers says why the tool could not"}
   :trap {:trap "what misbehaves" :where "file, symbol or library" :avoid "what to do instead" :verified-by "how it was established"}
   :review-failure {:what "what failed"
                    :level "#{:survey :algorithm :code} — where the fault lives"
                    :returns-to "the step to revisit"}
   :rejection {:id "an :r- keyword"
               :at "the date the human operator rejected the code"
               :category "error class keyword used to cap examples at 3-4 canonical cases per class"
               :opord "{:why :goal :where} of the task where the code failed"
               :details "[{:human-opinion :bad-code :acceptable-when}] — what was wrong, the rejected snippet, and optional false-positive boundary"}
   :critic-report {:verdict "#{:pass :reject}"
                   :findings "[{:file :matched :why-bad :level}] — concrete violations against OPORD or rejections.md"}
   :eval-stat "{:at :outcome #{:pass :critic-reject :human-reject} :on [:reason ...] :task :id} — one-line telemetry event in .sdd-flow/evals.edn, aggregated by sdd-flow stats"
   :amendment {:amendment "an :a- keyword" :received-at "the date" :raw-request "verbatim" :normalized "the IR" :confirmed "the owner's word"}
   :authority "FLOW_CONTRACT.md, sdd-code-critic, and sdd-code-review define the rules; this map is the reading of the keys"})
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
