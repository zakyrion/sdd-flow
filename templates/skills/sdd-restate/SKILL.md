---
name: sdd-restate
description: Issue the task anew before code — was and became: the same contract, consolidated from the request, the code that was read, new facts, the owner's answers and ideas, with a map of the code and the decisions dissolved in it — after making the owner's decisions fit each other on real numbers when many have piled up (DECISIONS.puml). Run by the lifecycle between the last answer and the plan, and by the owner at will, just to think. Use when questions and clarifications are over, when an answer, a number or an idea has turned what the task is about, when many decisions have piled up or seem to clash, or when the user invokes sdd-restate or /sdd-restate.
---

# Load

```clojure
{:requires [".sdd-flow/references/CLOJURE_NOTATION.md" "examples.md beside this file"]
 :fields ".sdd-flow/references/ARTIFACT_FIELDS.md — read when writing :was, :supersedes or DECISIONS.puml"
 :examples "what examples.md holds — a contract before and after a turn, an idea turned until it settled, knots told badly and well, the pages of DECISIONS.puml; it is half of this skill, read whole with it"
 :missing (:then (stop!)
                 (tell-user! "run sdd-flow doctor ."))
 :project (when (project-adapter-present? ".sdd-flow/project.md")
            (:then (read-last! ".sdd-flow/project.md")))}
```

# Turn

```clojure
(def turn  ;; the task as it stands, what was learned since, the same contract issued anew
  {:why "answers do more than fill a task in: taken days apart they clash on a real case and change what the task is — an agent that keeps the first wording builds the old task with additions"
   :when {:in-the-lifecycle "the questions of a round are over and no plan is written yet — every time, whether or not a change was noticed; before a sub-mission opens; and when the scope changes while code is being written"
          :reconcile "on the owner's call alone — /sdd-restate reconcile, or their yes to the offer: before the first code of a block, when a sub-mission closes, when decisions of many days have piled up"
          :to-think "the owner calls it — on a running task, an operation or a raw idea with no FLOW yet, as many turns in a row as they like"}
   :operation "an operation is one large thing cut into sub-missions: each has a turn of its own, and # Operation is told anew in the same turn when the cut or the goal has moved"
   :runs-in "the current session — it heard the owner; # Reconcile first reads its chain in a fresh subagent"
   :order (-> (:step-1 "was is the task as it stood when this round began — # Confirmed contract, # Operation, or the owner's own words when nothing is written; gather all that came after it: code that was read, facts and numbers, answers, ideas, what was tried and failed, what the owner called wrong or too much — a finished sub-mission speaks through # Standing decided")
              (:step-2 "nothing new since the last turn → look and ask first, by (def think); # Reconcile runs first only on the owner's call — a pile of decisions or a clash seen on the way is said at the stop, with the offer")
              (:step-3 "try the rules in force together on one case of the product, with real numbers; then put the old text away and issue the task anew in the contract's own keys, as if it were set today with everything known, by (def consolidate)")
              (:step-4 "dissolve every answer of the round into those keys; one that leaves no trace there fell off, and is named in :fell-off with its reason")
              (:step-5 "in a FLOW or an Operation write the new text down as a draft before the stop, by :draft of # Write")
              (:step-6 "lay was and became side by side, key by key — what turned the task, what fell off, what in the new text the owner never said — and stop for the owner, by # Tell")
              (:step-7 "on their word the draft becomes the contract, by # Write"))
   :over "a became that says the same as its was ends the cycle — say so and offer the work, not another turn"})
```

```clojure
(def think  ;; the half of a turn that looks and asks; in the lifecycle the research did it already
  {:look "where the task in force points and nobody has read yet — the project's own tools first, as sdd-code-survey does"
   :ask "at most 3 questions, those whose answer could change what the task is; an open one first, on the case itself, in plain text with no letters and no choice dialog — lettered options are built inside the old wording and keep the owner in it"
   :hear #{"an answer in the owner's own words instead of a letter"
           "a number counted for one question that starts to answer the others"
           "«too much», «not it», «I do not feel it»"
           "a question that no longer makes sense"}
   :means "each of these is a turn of the task, not a note beside it"
   :ideas "yours are told as yours, at most 2, each with what it would take out of the task"})
```

# Reconcile

```clojure
(def reconcile  ;; the owner's decisions made to fit each other
  {:runs-in "one fresh subagent with the registers, # Standing decided, the rejections, the schemes, the goal in the owner's words and the project's real numbers — without the talk of the last hours"
   :order (-> (:step-1 "read the whole chain in the order it was taken, with the owner's words and the options that stood then; give every decision one place: in force, folded under a wider one, replaced, or about the work itself — the four counts add up to the registers")
              (:step-2 "lay those in force out as # Decision map, in blocks by the parts of the product")
              (:step-3 "look for knots, one kind after another, and prove each on a case with the project's real numbers: a rhythm, a share or a schedule by a small script over many runs, boxes and arrows by a script over the scheme — what no case shows is not a knot")
              (:step-4 "untie it the lightest way: let go of a decision whose reason is gone, else change a number, else a rule; a new part of the product comes last and only as a question")
              (:step-5 "run the same case for each way out, so the owner chooses between results")
              (:step-6 "tell the knots and wait, by :telling; each answer goes into the register, with :supersedes where it replaces one; redraw the map; only then the turn goes on from its step-3"))
   :knots {:together "each decision is right by itself, and in one case they give what nobody chose"
           :stopgap "it was decided «until someone answers», and later decisions already stand on it"
           :reason-gone "what the decision stood on is done, over, decided otherwise, or was never so — a value called the document's own is looked up"
           :lost-promise "one mission left a thing to another, and the other never took it"
           :no-choice-left "a rule is in force, and another one leaves it nothing to decide"
           :two-homes "one fact is written in two places and nothing compares them"
           :still-hurts "the owner named a trouble, and no decision since has touched it"
           :price "on a scheme the decision costs boxes that do nothing: blocks that know each other in a ring, boxes with the same members, an interface nobody outside its block uses"}
   :telling {:own-stop "knots are told and answered before became is written — their answers change it; never in one message with the plan"
             :one-block-at-a-time "the map first; then one block: how this part works now, how its decisions came one after another, what they give together, and only then its question"
             :by-who-decides {:owner "at most 3 questions in one go, lettered ways out with their results in numbers, the simplest marked"
                              :someone-else "one message ready to send, for each person"
                              :nobody "untied already: one line, with what was given up"
                              :later "told ahead: what will have to be decided, why it is worth knowing now, the sign that its time has come"}
             :words "at most 300 in one message; things are called what the owner calls them, a decision is said in words"}})
```

# Decision map

```clojure
(def decision-map  ;; a picture for the owner, an index of the registers for the agent
  {:home "DECISIONS.puml beside OPERATION.md or FLOW.md, or the notation of the project's schemes; BRIEF.md points at it instead of a table of its own"
   :pages "examples.md beside this file holds the rules of its pages and a sample — read them before drawing"
   :check "draw it with a tool on this machine, never through a public server, and look at it before the owner does; with no tool here, say that nobody has looked at it"})
```

# Consolidate

```clojure
(def consolidate  ;; the became: the contract itself, not a retelling of it
  {:is "the keys of the first contract, each written again from # Findings, the answers and the ideas — a first guess left as it stood is a key not consolidated"
   :order "from the product down: first the one case with its numbers, then the map that serves it — built up from the code, a contract describes the code"
   :goal-result "what the product does once this is done, on that case, with the numbers the answers gave"
   :where "the map of the code after the task, lifted from # Findings in place of the first glob: each part — its job in a few words, its files or types (the layers the adapter asks of one job are one part), and whether it stays, changes, comes or goes; the neighbours not to touch go to :off-limits"
   :leans-on ":pattern and :exemplars name the recipe and the live code to copy; :read, what to open before writing — a scheme to redraw, an ALGO document, DECISIONS.puml"
   :dissolved "an answer becomes a property of the task: a number in :goal or :accept, a place in :where, a step of :do over real types; :decided keeps only a rule with no other home; who said what and what fell off lives in :was alone"
   :comes "each part that comes names work nobody does today — «written once instead of twice» and «ready for a case that is not here yet» are none; it is told to the owner with its job; one that names none is not written in, whoever asked for it — a confirmed answer does not outrank this, it is asked again at the stop"
   :reads-alone "an executor who gets this contract and what it points at — not the talk, # Request, # Findings or # Decisions — does the right thing; the audit reads it exactly so"
   :told [{:case "the answers turned the task"
           :learned "Letters leave from three places in the code. People who stay get 4 a week, people who left got 11. The owner: «so it is about how much we bother a person»."
           :bad {:goal "a discount letter every morning, at most 3 a week"
                 :where "src/Notifications/**"
                 :decided {:hour "08:00 (1A)" :limit "3 a week, as the owner chose in 4A" :left-over "dropped — the agent's proposal, agreed"}}
           :good {:goal "a person gets at most 3 letters in any 7 days, the most useful first"
                  :where [{:at "Notifications/Outbox.cs" :job "counts a person's letters of 7 days and picks — nobody does it today" :change :comes}
                          {:at "Notifications/Letter.cs" :job "says how useful it is" :change :changes}
                          {:at "DiscountMailer.cs, RefundMailer.cs, DeliveryMailer.cs" :job "hand their letters to the one place" :change :changes}
                          {:at "Notifications/KindSettings.cs" :job "a switch for each kind of letter" :change :goes}]
                  :exemplars {:live-code ["Billing/PaymentGate.cs"]}
                  :read ["docs/schemes/notifications.puml"]
                  :decided {:left-over "a letter that was not picked is dropped and does not wait for the next week"}
                  :accept [{:meter "npm test" :target "of 5 letters waiting in one week the 3 most useful leave"}]}}
          {:case "a part that comes and does no work"
           :bad {:at "Notifications/MailerBase.cs" :job "the start the three mailers share, written once" :change :comes}  ;; bad — from a real run
           :good "Told at the stop: «I did not write in a common base for the three mailers: once letters leave from one place it holds nothing. Your answer about the base falls with it — question 7: without it, or as you answered this morning?»"}]})
```

# Tell

```clojure
{:owner {:brief "one screen of prose, about 350 words with the plan and the questions, in the owner's language, for a reader who knows the product and has not opened the code: was in a sentence or two; became on one case; then how the map differs — what comes, each with its job, what goes, and in a line what stays; what turned it, what fell off, what in it is yours; the whole map stays in the file; run by the lifecycle, the plan in plain words stands in the same message — with the case slice of sdd-backbrief :plan when that runs — so the owner stops once"
         :open-questions "those of (def think) stand in plain prose, with no letters and no choice dialog"
         :questions "at most 2 that the new text opened, then always the last one, the way on: into work, one more turn and what it would look at, or leave it here; numbered by the register, ways lettered and rated, one the simplest; the owner answers «1A, 2B, 3 — as you propose», through the harness's choice dialog where it offers one"}}
```

# Write

```clojure
(def write
  {:draft "before the stop the new text goes under # Restated draft, right after # Confirmed contract or # Operation, and those stay as the owner agreed them — a compaction then loses nothing, and a «no» has something to go back to; a sub-mission not opened yet gets its FLOW with the draft alone; a raw idea stays in the chat until the owner takes it into work"
   :on-the-word "the draft replaces # Confirmed contract (or # Operation; the rules that stay are its # Standing decided) whole, and its own section goes; on «no» or one more turn the draft is rewritten in place and the contract is not touched"
   :was "one map per turn, the oldest first — {:at :task :turned-by :fell-off} — so the owner can go back to any of them; on the owner's word the turn gets :closed-by, the number of that answer in the register (sdd-flow lint, :register/was-closed-by)"
   :register "the owner's word on the new text closes the last question, with :supersedes naming the answers that fell off"
   :truth "from the owner's word on, the contract alone is the task for plan, code, BRIEF.md and audit; # Request, # Findings and # Decisions are its history"
   :later "an answer given after that word stays in the register and binds — the audit reads those one by one; one that changes :goal opens a new turn"
   :code-stands "when code already stands on the old task, the plan says what of it goes, what stays and what is new"
   :check "read it back from the file, then sdd-flow lint"})
```
