# Deep research

```clojure
(def deep-research
  {:is "a research pass for a question with no fast right answer — a pool of trade-offs rather than a lookup"
   :skill "sdd-deep-research"
   :activated-by #{"the user, directly"
                   "the agent asking permission the moment it sees the answer is not quick"}
   :rule "only the user switches it on"
   :standalone "runs without a FLOW; then the research document is the whole deliverable"
   :artifact "Flows/<TASK>/RESEARCH_<TOPIC>.md inside a task, linked from the # Findings of its FLOW; Flows/RESEARCH_<TOPIC>.md when standalone"
   :archive "moves to Flows/Archive/ together with the FLOW that links it"
   :map "option -> forces -> when it applies -> known uses -> evidence and what weakens it -> confidence -> what it buys -> cost to build against cost to adopt -> reversibility"
   :conditions "our own regime is written before anything is read — applicability is an axis of its own, not a shade of truth"
   :no-verdict "returning a map without a recommendation is a valid result"
   :sources-mode "(def sources-mode) — the light version, reachable as /sdd-sources"
   :never "manufacturing a recommendation the sources do not carry"})
```

```clojure
(def sources-mode
  {:is "the light mode of sdd-deep-research: for every rule a design leans on, its primary source; for the problem itself, whether a ready solution exists"
   :activated-by #{"the user, directly — /sdd-sources"}
   :rule-source "author, title and section — or the official document and its place; what it says, in one phrase; whether it applies here and under which condition — never «the common understanding of» a principle"
   :ready-solution "an engine feature, a library or a framework mechanism that already solves the problem — with its cost to adopt against the cost to build"
   :gate "the outbound gate stands (def outbound-gate); the project's own documents and tools come first (def tools-first)"
   :stop "every rule has a primary source, or says plainly that none was found and the ground is the agent's knowledge"
   :artifact "rows in # Findings of the active FLOW, each with its :source; standalone, the list is the deliverable — Flows/SOURCES_<TOPIC>.md"
   :is-not "a trade-off map — a question with no fast right answer still takes the full pass"})
```

```clojure
(def evidence-weight
  {:attaches-to "every option offered and every finding a search produced"
   :confidence "the integer 0-100 of (def option-confidence) — unchanged, and no second number beside it"
   :grounded-in "in prose, next to the number: where the belief came from — documentation, a confirmed answer, a study that measured it, a practitioner report, or the agent's own knowledge"
   :weakened-by "the named reason the evidence is thin: one source, no measurement, another context, agent inference"
   :order (-> "measured it" "ran it and reported the outcome" "asserts it" "agent knowledge")
   :agent-knowledge :lowest-weight
   :bar "reversibility sets how much evidence an option must carry — a one-way door demands strong, a two-way door tolerates thin"
   :never "collapsing the number and its ground into one figure"})
```

```clojure
(def disconfirmation
  {:before-search "record the agent's own guess, specific enough to be provable wrong"
   :then "search for what would kill the leading option, never for what would confirm it"
   :deviation "when the search turns the question into a different one, write down what changed"
   :because "a belief recorded after the search always agrees with it, and a source that merely agrees is not a finding"
   :never "a vague hunch — it cannot be killed and buys nothing"})
```

# Algorithm

```clojure
(def algorithm-sketch
  {:is "a small algorithm worked out as one Clojure document — the algorithm and its data, amended in discussion until the owner agrees"
   :skill "sdd-algorithm-sketch — also reachable as /sdd-sketch"
   :activated-by #{"the user, directly"
                   "the agent asking permission the moment it sees a task turn on an algorithm worth stating first"}
   :rule "only the user switches it on"
   :standalone "runs without a FLOW; then the algorithm document is the whole deliverable"
   :artifact "Flows/<TASK>/ALGO_<NAME>.md inside a task; Flows/ALGO_<NAME>.md when standalone — a file from its first version"
   :runs-in "the current session — no runner"
   :ends-with "one question to the owner: keep the document, write the code through sdd-clojure-flow, or derive another form"
   :to-code "a task map with the algorithm document named in :decided, handed to sdd-clojure-flow — shown and gated like any other (def go-contract)"
   :other-form "the Clojure document stays the only source; another form is a view derived from it, named by the owner in the moment"
   :never #{"code written from the sketch skill itself"}})
```

```clojure
(def algorithm-lift
  {:is "the algorithm of existing code lifted into one Clojure document for a human reader — as the code performs it, in the words of the task, with bugs, inaccuracies and dangling tails flagged"
   :skill "sdd-algorithm-lift — also reachable as /sdd-lift"
   :activated-by #{"the user, directly"
                   "the agent asking permission the moment it sees a task stall on code nobody can read"}
   :rule "only the user switches it on"
   :standalone "runs without a FLOW; then the lifted algorithm is the whole deliverable"
   :artifact "Flows/<TASK>/ALGO_<NAME>.md inside a task, linked from the # Findings of its FLOW; Flows/ALGO_<NAME>.md when standalone"
   :runs-in "the current session — no runner"
   :modes "bound adds a code map beside the algorithm, clean goes without it; the algorithm reads the same in both; an unnamed mode is asked of the owner"
   :priority "human perception — every value one phrase, the code's names kept out of the algorithm"
   :result "the lifted algorithm itself — nothing follows it; by a separate invocation it may feed sdd-algorithm-sketch or a gated FLOW"
   :is-not "a living document — it names the revision the code was read at and promises nothing after it"
   :other-form "the Clojure document stays the only source; another form is a view derived from it, named by the owner in the moment"
   :never #{"a change to the code"
            "the code respelled in Clojure"
            "an algorithm repaired on the way up"}})
```

# Code skills

```clojure
(def code-survey
  {:is "what the code and the project already say about the task — found with the project's own tools first, stopped when every question of the task has an answer or has become a question for the owner"
   :skill "sdd-code-survey — also reachable as /sdd-survey"
   :tools "(def tools-first) — the generated tool skills first; it never writes a tool skill itself (def tool-skills)"
   :writes-adapter "one entry at a time into # Traps of .sdd-flow/project.md — only what is expensive to rediscover, each confirmed (PROJECT_ADAPTER.md (def adapter-writers))"
   :runs-in "the current session — no runner"
   :artifact "# Findings of the active FLOW (or OPERATION.md); standalone, the findings are told and saved only when the owner asks"
   :ends-with "the findings and the questions they opened — the findings gate"
   :never #{"reading everything for completeness" "a finding without its ground"}})
```

```clojure
(def tool-skills
  {:is "a project's search tools turned into small generated skills, one per kind of question — each an order with its reason and a checked call — so the agent meets the tool at the moment it chooses how to search"
   :skill "sdd-tool-skills — also reachable as /sdd-tools"
   :why "a tool listed in a file read once is a suggestion; a skill description stands in the agent's context every turn"
   :generated "tool-<question> skills in .claude/skills (shared with Antigravity via .agents/skills.json, or .agents/skills when Antigravity runs alone), five to eight per project, hidden from the / menu where the agent reads that flag"
   :registry ".sdd-flow/tool-skills.md — every generated skill, its question, the tools it orders, its files, the date and the call of its last check, :active or :stale"
   :owned-by "the project — outside sdd-flow's manifest; update and uninstall never touch them"
   :operations #{"build" "refresh" "change one" "remove one" "check all"}
   :confirmed "the owner confirms the set of questions before a file is written, and every change or removal"
   :no-hook "no hook enforces the order yet — if the survey's tally shows grep staying, a PreToolUse hook is its own task"
   :never #{"one skill per tool" "a skill whose call was never checked" "a tool name written into canon"}})
```

```clojure
(def code-critic
  {:is "one fresh subagent, two steps over one reading of the diff — conformance, whether the code holds everything the task asked and nothing unasked; then the critic, whether it is good code by the 5W OPORD and the operator-rejection log — keeping negative examples out of the generator"
   :skill "sdd-code-critic — also reachable as /sdd-critic"
   :modes #{:audit :conform :record :on :off}
   :toggle "sdd-flow eval [on|conform|off|status] sets eval in .sdd-flow/config.json (default on): on runs both steps, conform the first alone, off neither; a legacy true reads as on, false as off. Once sdd-flow stats reaches >= 85% clean-pass-rate over >= 10 cycles the owner judged, the owner may distill rules (def code-distill) or set conform, and return to on whenever regressions return — rejections.md and evals.edn stay intact"
   :conform "each item of the task has a row with its place in the code and the call that proved it — the cheapest call that guarantees the answer, one step up only when it does not, :unproven to the owner when none does; additions are found from the diff and compared with # Added of the FLOW: declared ones go to the owner, undeclared ones reject as :invented"
   :audit "conformance, and when it passes the critic step over the 5W OPORD, sdd-code-critic/examples.md and .sdd-flow/rejections.md; the reply is one map {:conform :critic}"
   :recorder "the audit's subagent or a fresh one, from the operator's words handed over verbatim, before the fix — the session that writes code never opens the log"
   :record "whenever the critic passed code that the human operator then rejects, appends {:id :at :category :opord {:why :goal :where} :details [{:human-opinion :context :bad-code :acceptable-when}]} to .sdd-flow/rejections.md"
   :log ".sdd-flow/rejections.md — owned by the project outside manifest.json; update and uninstall never touch it"
   :stats ".sdd-flow/evals.edn — project-owned one-line telemetry, one event per stage (conform, critic, human) with its task; a pass the owner has not judged counts as unjudged, never as clean; survives update and uninstall; never read into generator or critic context"
   :never #{"feeding rejections.md or :bad code snippets into the generator"
            "editing product source files from the critic"
            "summarizing concrete code rejections into vague prose platitudes"}})
```

```clojure
(def code-distill
  {:is "five rejections alike by meaning become what they teach — a linter, a positive rule where the project keeps its patterns (adapter :patterns, else .sdd-flow/patterns.md) and a short ban for the critic — never a shorter copy of them"
   :skill "sdd-code-distill — also reachable as /sdd-distill"
   :roles {:critic-subagent "drafts" :main-session "has it drafted, launches the back-test, asks the owner, writes the rule"}
   :separation "a session that writes code gets the rule and the ban's sentence, never the rejected fragments"
   :archive ".sdd-flow/rejections-archive.md — the originals, project-owned"
   :never #{"writing without the owner's word" "a ban that was not back-tested replacing recorded rejections"}})
```

```clojure
(def code-review
  {:is "the check that the change does what the task asked — by running the project's meters and checks, not by rereading the code as a stranger"
   :skill "sdd-code-review — also reachable as /sdd-review"
   :runs "the adapter's meters and check tools, sdd-code-critic (:audit when eval is on, :conform when it is conform, :record if the human rejects), and every row of # Acceptance"
   :verdict "behavior — met, failed or pending; a failure names its level (:task, :survey, :algorithm, or :code) so the root cause is fixed rather than patched"
   :runs-in "the current session"
   :never #{"a green that rests on a deferral" "a failure without a level"}})
```

```clojure
(def backbrief
  {:is "ADP 6-0 / FM 6-0 shared-understanding discipline across long FLOWs and Operations — code told to an owner who has not opened it (:explain), pre-code Plan Backbrief (:plan), post-code Execution Delta-Backbrief (:delta), and mid-operation decision-contradiction sync (:sync)"
   :skill "sdd-backbrief — also reachable as /sdd-backbrief"
   :modes #{:explain :plan :delta :sync}
   :board "Flows/<OP>/BRIEF.md for an Operation or Flows/<TASK>/BRIEF.md for a standalone FLOW — overwritten as a scannable <= 90-second human Markdown snapshot (flat active-decisions table with :supersedes, <= 8-node single-axis maneuver slice, SOP clones vs file:line deviations and hotspots); zero Clojure EDN"
   :runs-in "the current session"
   :never #{"whole-state diagrams over 8 nodes or mixing DI wiring with runtime flow"
            "bare decision numbers without restating the active rule in plain words"
            "black-box multi-file review hand-offs that hide SOP deviations"}})
```

```clojure
(def reconcile
  {:is "the owner's decisions made to fit each other: the whole chain of a FLOW or an Operation is read in the order it was taken, and the places where decisions that are right one by one give together what nobody chose are proven on real numbers and untied the lightest way"
   :why "decisions are taken one at a time, days apart; without one picture the owner meets the clash in the code or in the product"
   :skill "sdd-reconcile — also reachable as /sdd-reconcile"
   :document "DECISIONS.puml beside OPERATION.md or FLOW.md, or the notation of the project's schemes — the decisions in force as cards, the knots between them, a page for each knot; the registers stay the only source of what was decided"
   :runs-in "one fresh subagent for the reading and the map; the current session tells the owner and writes the answers down"
   :never #{"a decision of the owner changed without the owner's word"
            "a knot no case with real numbers shows"
            "a new part of the product where a decision could be let go"}})
```

```clojure
(def restate
  {:is "the end of a round of questions: the task written anew — was and became — from the request, the code that was read, new facts, answers and ideas"
   :why "answers change what a task is; an agent that keeps the first wording hangs them on it and builds the old task with additions"
   :skill "sdd-restate — also reachable as /sdd-restate"
   :by {:lifecycle "by itself, every time the questions are over and no plan is written yet"
        :owner "at will, as many turns in a row as they like, with a FLOW or without one"}
   :document "# Confirmed contract or # Operation rewritten whole, with one :was line per turn — then the contract alone is the task for plan, code and audit"
   :runs-in "the current session"
   :never #{"the old text with the answers added to it"
            "an answer that fell off without being named"
            "the agent's own idea shown as the owner's"}})
```

# Promote

```clojure
(def promotion
  {:is "the path upward — a rule that matured inside one project becomes canon for every project"
   :why "the canon came from project work in the first place; without a way up, every project pays for its own copy and every release costs a backport per project"
   :trigger (or (rule-proved-itself-in-a-project? rule)
                (user-asks-to-lift-it? rule))
   :do (:then (name-the-rule!)
              (strip-project-context!)
              (propose-canon-wording!)
              (show-the-delta!)
              (wait-for-go!))
   :lands-in "the canon file whose subject the rule belongs to"
   :leaves "whatever stays project-specific in that project's adapter"
   :direction "general rules travel up once and down by version — never sideways by hand into each project"
   :never #{"promoting a rule that only makes sense in one project"
            "editing canon without showing the delta first"}})
```

```clojure
(def canon-copy
  {:is "a project document carrying a copy of this canon rather than a reference to it"
   :cost "every release must then be re-specialized into that copy by hand, once per project"
   :detect "sdd-flow diff — compares the copy against the installed version by definition name"
   :resolve (-> (:step-1 "run the diff and read what actually differs")
                (:step-2 "separate the project's own residue woven into the copied text")
                (:step-3 "move the residue into the adapter")
                (:step-4 "replace the copy with a reference")
                (:step-5 "keep a deliberate local patch only while working to remove it"))
   :never "treating a hand-maintained copy as a stable arrangement"})
```

```clojure
(def coexistence
  {:problem "two behavioral frameworks loaded at once do not give the user a choice — they blend, and the model arbitrates where nobody asked it to"
   :rule :temporal-not-simultaneous
   :selects "the user's explicit invocation decides which framework governs the turn"
   :footprint {:allowed "one pointer, in a place the project already reads"
               :requires "the owner sees where it lands and confirms it before it is written"
               :form "a removable marked block"}
   :never #{"a silent edit inside a document the project owns"
            "auto-triggering beside another behavioral framework"}})
```
