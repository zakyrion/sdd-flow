# Entry

```clojure
(def entry-contract
  {:input #{:prose :clojure}
   :first-action "normalize the request into Clojure IR"
   :classify "read the deliverable kind from the user's words (def deliverable-kind)"
   :answer-task {:kind :answer
                 :show "classification inline, together with the answer"
                 :then "answer within the asked scope (def answer-contract); no gate, no FLOW"}
   :gated-task {:kind #{:plan :mutation}
                :requires "show the complete normalized task statement with :why beside the single local :goal (propose one concise :why line when plain from context, otherwise ? and ask)"
                :then "stop and wait for explicit confirmation"}
   :casual-request {:normalization :internal
                    :persistence :not-required}
   :missing-field "represent as ? and ask in one consolidated pass"
   :when :optional
   :pattern :optional
   :exemplars :optional
   :read :optional
   :accept :optional})
```

```clojure
(def engineering-task?
  {:true-when (or (asks-for-an-engineering-answer?)
                  (creates-or-edits-files?)
                  (changes-architecture-or-docs?)
                  (requires-research-before-answer?))
   :false-when (or (smalltalk?)
                   (question-about-the-flow-itself?)
                   (status-or-progress-question?))
   :note "an engineering answer is a full deliverable even without code edits"
   :ambiguous (:then (state-classification!)
                     (ask-user!))
   :reason "the user knows their intent better than the agent"})
```

```clojure
(def deliverable-kind
  {:axis [:answer :plan :mutation]
   :answer "how something works or should be done — the answer itself is the artifact"
   :plan "design or prepare future work — the plan document is the artifact, no mutation"
   :mutation "change files, code, configuration, or external state"
   :source "the user's words in this request set the kind — nothing else"
   :escalation {:never "the agent promotes the kind on its own"
                :only "the user's explicit ask escalates answer -> plan -> mutation"}
   :ambiguous (:then (state-classification!)
                     (ask-user!))})
```

# Project

```clojure
(def project-adapter
  {:is "the project's declaration of entry documents, knowledge tools, meters, bans, ceremonies, and shape"
   :home ".sdd-flow/project.md"
   :owner :project
   :optional true
   :read :last
   :missing "the lifecycle runs on its own defaults, unchanged"
   :fills "deliberately abstract slots — never a gate, never a lane"
   :pointing "names where the project's truth lives; read that source rather than a paraphrase"
   :conflict (:then (say-so!)
                    (ask-user!))
   :authority "PROJECT_ADAPTER.md holds the full contract"
   :never #{"a second copy of this canon"
            "a licence to switch a gate off"}})
```

# Agent output

```clojure
(def agent-output
  {:artifacts "Clojure in chat only for the small normalized task map at confirmation, framed by prose; FLOW records live in files and reach chat only on ask"
   :answers "prose for explanations, diagnoses, statuses, and answers"
   :stops "every stop for the owner's word is an owner's brief (def owner-brief)"
   :forms "small: nesting <= 2, readable strings over invented keyword chains"
   :options "every offered option set carries confidence ratings (def option-confidence)"
   :never #{"answer a question with a Clojure form"
            "reference a previously introduced label bare (:d-4, :c-2) — restate its content in place"}})
```

```clojure
(def option-confidence
  {:when "whenever the agent offers the user a choice"
   :carries "an integer 0-100 on every option"
   :measures "how likely this option is the right decision"
   :is-not "fact certainty — ground is stated by :verified-by instead"
   :estimated-before "options reach the user, never after"
   :survives "written into the FLOW beside the option"
   :handle "letter :id per option under the register's question number — the owner answers «3A» (def owner-brief)"
   :simplest "every set holds the simplest option that works; an unrequested layer is rated down"
   :never #{"an unrated set of options"
            "a number the agent would not defend"
            "collapsing likelihood and evidence quality into one figure"}})
```

```clojure
(def owner-brief
  {:when "every stop awaiting the owner's word — confirmation, findings, plan, closing questions"
   :fits "one screen — up to ~20 lines of prose before the questions"
   :parts ["what changes for whoever uses the product"
           "what changes in the code, in plain words"
           "what is uncertain — why the questions exist"]
   :questions {:number "the register's :id running through the whole flow (def decision-register)"
               :options "lettered A, B, C with rating (def option-confidence) and one-line consequence"
               :answer "«1A, 2B, 3 — as you propose»"}
   :dialog (cond
             (harness-offers-a-choice-dialog?) "brief in prose, questions via the harness dialog (ADAPTERS.md); keep >max-option sets in prose"
             :else "numbered and lettered questions in prose")
   :revisit "«in question 3 you chose A — now Y is known; keep A?» (def decision-revisit)"
   :recorded "after the answer, report one line from the register read back"
   :files "the owner never needs to open a file first to answer"
   :never #{"unseen labels, keywords, or stage names"
            "a question the register already answers"
            "walls of findings or Clojure maps past task confirmation"}})
```

# Answer lane

```clojure
(def answer-contract
  {:artifact "the answer itself — complete, direct, scoped to what was asked"
   :premise "verify the question's premise first and say plainly when it is wrong"
   :close "end by handing control back to the user"
   :follow-up "a possible task may be offered in one line — never developed or started"
   :never #{"unsolicited roadmaps, step plans, or migration guides"
            "designing or executing changes the question did not request"
            "silently escalating :answer into :plan or :mutation"
            "burying the asked answer under adjacent advice"}})
```

# Gates

```clojure
(def go-contract
  {:authorizes "only actions required by :result of the current confirmed task map"
   :kind-bound "a go inherits the confirmed deliverable kind — answer/plan never opens mutation"
   :research-go "opens research and planning, never implementation"
   :implementation-go "requires the task written anew, its plan (def restated-task) and a fresh go"
   :expires (or (result-reached?)
                (scope-materially-changed?))
   :revoked-by (or (user-question?)
                   (user-interrupt?))
   :after-revocation "answer only; wait for a fresh go"})
```

```clojure
(def hard-gate
  {:before-confirmation {:never #{"implementation research"
                                  "planning"
                                  "file edits"
                                  "external mutations"}}
   :findings-gate {:when "the first research pass is done"
                   :present "findings and pointed questions told as an owner's brief (def owner-brief) — never a plan yet"
                   :then "stop and wait"}
   :after-research {:requires "the task written anew and its plan, told together as one owner's brief (def restated-task)"
                    :then "stop and wait for fresh go"}
   :questions {:priority :higher-than-speed
               :batch "all known open decisions in one pass"
               :follow-up "ask pointed follow-up questions opened by previous answers"
               :stop-rule "when the user says enough, questions end and the task is carried out"}})
```

# Persistent FLOW

```clojure
(def flow-document
  {:home "Flows/<TASK>/FLOW.md standalone, or Flows/<OP>/<MISSION>/FLOW.md under Flows/<OP>/OPERATION.md (def operation); optional ALGO_*, RESEARCH_* or DECISIONS.puml documents sit beside FLOW"
   :archive "Flows/Archive/<TASK>/ standalone; Flows/Archive/<OP>/<MISSION>/ per finished sub-mission, plus Flows/Archive/<OP>/OPERATION.md when the operation finishes"
   :legacy "Flows/FLOW_<TASK>.md is read as a one-file folder; resume and close discover all shapes"
   :first-write "create immediately after confirmed task statement (research go) before research artifacts"
   :contains #{:raw-request :confirmed-normalized-contract :plan :findings :research-document
               :decisions :disproven :attempted :added :progress :acceptance :resume-context}
   :progress-keys "closed schema (:status :completed :current :remaining :stage :variant :mode :next :next-invocation :blocker :blocked-by :operation :active-mission :resume-context) — enforced by :form/progress-shape"
   :satellites "BRIEF.md, DECISIONS.puml, ALGO_*, and RESEARCH_* stay reference/on-demand — never in global session-start read: always"
   :roles #{:cross-session-memory :change-history :execution-contract}
   :source-precedence [:contract-as-last-restated :later-confirmed-amendments :raw-request]
   :never #{"replace raw request"
            "silently rewrite a confirmed decision"
            "grow # Progress into a per-item diary"
            "mark complete before acceptance"}})
```

```clojure
(def operation
  {:is "two-tier coordination when one :why requires sequential sub-missions with distinct local :goal shapes"
   :when (or "at # Normalize, when the request spans distinct phases or capabilities under one :why"
             "at the # Findings gate after Survey, when research reveals distinct data shapes or pilot-then-waves")
   :single-goal-default "when one uniform :goal achieves :why, keep a single Flows/<TASK>/FLOW.md — never wrap a uniform task in OPERATION.md"
   :home "Flows/<OP>/OPERATION.md (.sdd-flow/templates/OPERATION.md) + at most ONE :active Flows/<OP>/<MISSION>/FLOW.md (:form/missions-shape)"
   :convert-after-survey (-> "propose # Missions at the findings gate"
                             "on confirmation, write Flows/<OP>/OPERATION.md with shared # Findings and # Standing decided"
                             "open only the first sub-mission Flows/<OP>/<MISSION-1>/FLOW.md")
   :inheritance "sub-missions inherit :why and # Standing decided; tactical votes stay local to the sub-mission"
   :sub-mission-close (-> "verify every # Acceptance meter of the sub-mission"
                          "promote cross-mission rules into # Standing decided by topic in plain words (updating superseded ones in place)"
                          "move Flows/<OP>/<MISSION>/ to Flows/Archive/<OP>/<MISSION>/"
                          "mark :done in # Missions; restate # Operation (def restated-task) and open the next :pending sub-mission, or close OPERATION.md")
   :operation-close "when every # Missions entry is :done or :dropped, set # Progress :status :complete and move OPERATION.md to Flows/Archive/<OP>/OPERATION.md"
   :never #{"more than one :active sub-mission at once"
            "keeping finished sub-missions or satellite docs in active session-start"
            "copying tactical turn-by-turn votes into # Standing decided"}})
```

```clojure
(def disproven
  {:home "# Disproven of the active FLOW"
   :entry {:hypothesis "the refuted assumption"
           :refuted-by "observation or experiment that killed it"
           :at "date refuted"
           :details "anchor to the diagnostic story"}
   :write "immediately when a hypothesis is refuted"
   :read "reread before formulating any new hypothesis"
   :why "prevent compacted or resumed sessions from re-entering paid-for dead ends"})
```

```clojure
(def provenance
  {:attaches-to #{:findings :decisions :disproven :attempted}
   :verified-by "prose ground: tool call, source read, runtime observation, docs, or agent hunch"
   :at "date established or decided"
   :why "separates measured facts from guesses across compactions"
   :never "a recorded claim whose ground is unstated"})
```

```clojure
(def attempted
  {:home "# Attempted of the active FLOW"
   :entry {:approach "what was tried"
           :confidence "rating it carried when offered"
           :dropped-because "what made it unusable"
           :problems "cost and breakage observed"
           :verified-by "how failure was observed"
           :at "date dropped"}
   :differs-from :disproven
   :write "the moment an approach is abandoned"
   :read "before offering any approach (def recurrence-guard)"
   :why "prevents paying twice for dropped approaches"})
```

```clojure
(def recurrence-guard
  {:before "offering any approach or option"
   :read #{"# Attempted" "# Disproven"}
   :when (already-tried? approach)
   :then (:then (say-so-before-offering-it!)
                (state-what-changed-since!)
                (offer-it-as-a-return!))
   :never "presenting a tried approach as a new idea"})
```

```clojure
(def decision-revisit
  {:trigger (or (new-details?)
                (new-request?)
                (outcome-contradicts-the-decision?))
   :form "new dated entry under the same :id with next :round and :new-fact"
   :asked "old answer, new fact, pointed question (def owner-brief)"
   :leaves "earlier round untouched"
   :never #{"editing a confirmed decision in place"
            "re-deciding without stating what changed"}})
```

```clojure
(def decision-register
  {:home "# Decisions of the active FLOW"
   :id "running integer the owner answers with; options inside carry :a :b :c"
   :entry "{:id :asked :status :at :options :chosen :value :verified-by}"
   :before-asking (:then (read-the-register!)
                         (when (already-answered? question)
                           (:then (use-the-answer!)))
                         (write-an-open-entry!))
   :open "write :open entry with rated options before asking; compose brief questions from the file"
   :answered "close to :confirmed with :chosen letter and owner quote in :verified-by; unasked owner decisions take the next id"
   :write (-> "write entries"
              "read back from file"
              "sdd-flow lint runs on the FLOW — a :register or :form finding is fixed before anything goes on"
              "show one-line confirmation to the owner")
   :no-lint "when CLI cannot run, read back and tell the owner lint did not run"
   :re-ask "only via (def decision-revisit) under the same :id"
   :reads "every skill asking inside a FLOW reads the register first"
   :legacy "older :decision entries stand as written; new entries use integer :id"
   :why "chat-only decisions vanish on compaction"})
```

# Research and plan

```clojure
(def research
  {:goal "replace assumptions with verified facts"
   :method (-> "project-native knowledge tools (def tools-first)"
               "targeted source reads"
               "prior art beyond this project (def prior-art)"
               "distilled findings")
   :depth {:port "inventory suffices — semantics preserved by construction"
           :replace "characterization + divergence hypotheses mandatory"
           :new "hypotheses at integration points"}
   :characterize {:only-when "deleting or replacing an existing mechanism"
                  :what "observable behavior over time, all use sites, invariants"
                  :source #{"git history" "live behavior"}
                  :gate "cannot confirm replacement while original contract is missing"}
   :hypotheses "each contract clause -> divergence hypothesis -> cheap check"
   :observability "empirical residue gets self-diagnosing guards, not predictions"
   :passes "two passes separated by a gate (def research-passes)"
   :record "write distilled findings into # Findings with provenance (def provenance)"
   :never #{"accumulate raw dumps"
            "treat stale docs as proof"
            "edit implementation"
            "confirm replacement on unverified claims"
            "record a finding without ground"}})
```

```clojure
(def tools-first
  {:registry "generated skills in .sdd-flow/tool-skills.md (def tool-skills) and # Tools of .sdd-flow/project.md"
   :order (-> "matching generated tool skill"
              "registered tool covering the question"
              "project-named source document"
              "targeted search + line-bounded read")
   :reason "searching or reading whole files where a registered tool answers must state why in :verified-by"
   :ground "every finding names the tool call or file read that established it"
   :binds #{"lifecycle research" "sdd-code-survey" "first leg of sdd-deep-research"}
   :missing-registry "ask owner whether to run sdd-tool-skills (/sdd-tools) before reading"
   :never #{"tool names hardcoded in canon" "grep first out of habit"}})
```

```clojure
(def research-passes
  {:pass-1 (-> "sharpen task with user"
               "search"
               "return findings and opened questions")
   :gate "findings gate — no plan written before user sees findings and answers"
   :pass-2 {:opened-by "user answers"
            :collapses "when answers open nothing — planning starts immediately"}
   :to-plan "only when user agrees with pass-2 findings, and through (def restated-task)"
   :binds "every research phase at every depth"
   :why "prevents planning before the user can correct the framing"})
```

```clojure
(def prior-art
  {:is "how the same problem is solved outside this repository"
   :scope :beyond-project
   :framing "set by the task at hand, never a fixed list"
   :relation "added leg of (def research), never replacing project-native tools"
   :depth-bound "all depths, :port included"
   :recorded-as "a finding with provenance"
   :deep "becomes (def deep-research) when no fast right answer exists"
   :ungated #{"documentation for a library already named by the task"
              "context7 queries"}
   :never "silent outbound search (def outbound-gate)"})
```

```clojure
(def outbound-gate
  {:applies-to #{:web-search :foreign-repository}
   :requires "explicit user confirmation before reaching outside the project"
   :ask "name what will be searched or read and what question it settles"
   :granularity "one confirmation per research pass"
   :window "after pass 2, ask whether outbound search may continue ungated until research ends"
   :when (materially-different-from-what-was-confirmed? next-query)
   :then (:then (reformulate-with-user!)
                (wait-for-go!))
   :never #{"silent outbound search"
            "reading another local project unasked"}})
```

```clojure
(def restated-task
  {:is "the same contract issued anew when the questions of a round are over — was and became — after the rules in force were tried together on one real case"
   :consolidated "every key written again from the code that was read, the facts and the answers: :where becomes the map of the code after the task, :pattern, :exemplars and :read name what to lean on, and the answers are dissolved in the keys, not quoted"
   :skill "sdd-restate — the lifecycle runs it by itself every time before a plan; the owner turns the cycle again at will, and /sdd-restate reconcile first makes a long chain of decisions fit (DECISIONS.puml)"
   :draft "before the stop the new text stands under # Restated draft; # Confirmed contract changes only on the owner's word"
   :written "on that word # Confirmed contract is replaced whole, with :was and its :closed-by (:register/was-closed-by) — from here on it alone is the task for plan, code and audit"
   :later "an answer given afterwards stays in the register and binds — the audit reads it beside the contract; one that changes :goal opens a new turn"
   :skipped-only "nothing was asked and the search brought nothing new — say so in a line"})
```

```clojure
(def plan
  {:input #{:restated-task :research-findings}
   :contains #{:scope :decisions :ordered-steps :risks :acceptance}
   :questions "consolidate unresolved decisions"
   :record "write the restated draft, the plan and the open decisions into the active FLOW before stopping"
   :backbrief "on Operation sub-missions or > 2-file / cross-boundary changes, sdd-backbrief :plan (<= 8-node case slice, SOP vs deviations, BRIEF.md) joins the same stop as sdd-restate"
   :result "ordered steps of the restated task"
   :then "wait for fresh implementation go"})
```

# Execute

```clojure
(def execute
  {:requires #{:restated-task :plan :fresh-go :active-flow}
   :order (-> "smallest safe change following (def code-writing)"
              "proportional verification"
              "acceptance meters, then the audit eval asks for — conformance, critic"
              "diagnostic reread"
              "FLOW close")
   :scope "only the restated task and its plan"
   :emergent "a choice absent from them is a late-discovered ? (def emergent-decision)"
   :when (scope-materially-changes?)
   :then (:then (record-change!)
                (stop!)
                (restate-the-task!)
                (request-new-confirmation!))})

```

```clojure
(def code-writing
  {:read "open what the contract's :read names before the first line"
   :exemplars "anchor on positive :exemplars (:patterns, :templates, {:live-code [...]}, or :none) — never feed rejections.md, its archive, or bad snippets into generation"
   :patterns "check the project's positive rules (adapter :patterns, else .sdd-flow/patterns.md) and read only entries covering the touched scope; they bind alongside :exemplars"
   :inline-threshold "keep a short linear flow (< ~35 lines where each step runs once) inline in the entry method — no single-use pass-through helpers"
   :state-machine "branch on state in the entry method (condition -> method) without repeated guards inside callees; poll operations directly"
   :state-lifetime "values used within one step or frame stay locals or parameters — fields hold only state surviving across steps or frames"
   :summaries "two-tier for RAG and symbol navigation: every declared type and public/entry method carries a 1-2 sentence summary — sentence one states purpose, sentence two states mechanism/contract; no <param>/<returns> bloat"
   :added "any behavior, public contract, surviving state, dependency, or setting beyond the task goes into # Added with :why while writing; undeclared additions fail :conform as :invented"
   :delegation "delegate disjoint files with a compact 5W brief {:who :what :when :where :why} plus positive :exemplars — never raw chat"})
```

```clojure
(def emergent-decision
  {:is "a mid-execution choice absent from the confirmed task map"
   :examples #{"runtime or SDK version" "a name" "a format default" "deleting obstacles"}
   :compass "weigh options against :why so a local shortcut never defeats the broader intent"
   :rule "surface as a late-discovered ? and wait — never resolve silently"
   :batch "collect emergent decisions when ordering allows"
   :no-alternative "even with one viable option, state it before acting"})
```

# Done

```clojure
(def done-contract
  {:result :required
   :accept :when-present
   :diagnostic :when-code-changed
   :conformance "when code changed and sdd-flow eval is on or conform — every asked item proven in the code, nothing unasked left unaccepted"
   :critic "when code changed and sdd-flow eval is on"
   :runtime :when-only-user-can-verify
   :commit :only-when-requested
   :research-document "archived with its linking FLOW"
   :never #{"edited files alone"
            "unchecked boxes"
            "almost passing acceptance"
            "a failure without a level"}})
```

```clojure
(cond
  (all-acceptance-met?) (:then (set-flow-status! :complete)
                               (cond
                                 (sub-mission-of-operation?) (:then (promote-standing-decisions!)
                                                                    (move-flow! "Flows/Archive/<OP>/<MISSION>/")
                                                                    (advance-or-close-operation!))
                                 :else (move-flow! "Flows/Archive/")))
  (blocked-by-external-authority?) (:then (record-blocker!)
                                         (keep-flow-active!))
  :else (:then (continue-work!)))
```

# Resume

```clojure
(def resume-contract
  {:read-first "active standalone Flows/<TASK>/FLOW.md, or Flows/<OP>/OPERATION.md + its single :active Flows/<OP>/<MISSION>/FLOW.md (or legacy Flows/FLOW_<TASK>.md)"
   :reconstruct #{:confirmed-contract :restated-draft :standing-decided :missions :findings :research-document :decisions :disproven :attempted :progress :acceptance}
   :restated-draft "a # Restated draft still standing in FLOW.md or OPERATION.md is a stop the owner has not answered — tell it again and wait; it is never taken for the contract"
   :validate "check current project state against FLOW and OPERATION claims"
   :never "repeat completed work or archived sub-missions"
   :then (cond
           (implementation-go-still-valid?) (:then (continue-execution!))
           :else (:then (present-resume-state!)
                        (wait-for-go!)))})
```
