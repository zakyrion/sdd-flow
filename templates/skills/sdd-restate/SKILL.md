---
name: sdd-restate
description: End a round of questions with the task written anew — was and became — from the first request, the code that was read, new facts, the owner's answers and everyone's ideas, so that plan, code and audit start from what the task has become. The lifecycle runs it by itself between the last answer and the plan; the owner turns the same cycle again as often as they like, just to think. Use when questions and clarifications are over, when an answer, a number or an idea has turned what the task is about, when the owner wants to think a task or a raw idea through once more, or when the user invokes sdd-restate or /sdd-restate.
---

# Load

```clojure
{:requires [".sdd-flow/references/CLOJURE_NOTATION.md"]
 :light "this file is the whole procedure — the glossary is the only required read"
 :missing (:then (stop!)
                 (tell-user! "run sdd-flow doctor ."))
 :project (when (project-adapter-present? ".sdd-flow/project.md")
            (:then (read-last! ".sdd-flow/project.md")))}
```

# Turn

```clojure
(def turn  ;; the task as it stands, what was learned since, the task written anew
  {:why "answers do more than fill a task in, they change what it is: after a hundred of them the first wording describes another task"
   :when {:in-the-lifecycle "the questions of a round are over and no plan is written yet — every time, whether or not a change was noticed; before a sub-mission opens, in one turn with # Operation, which gets a sentence of its own — the same, or was and became; and when the scope changes while code is being written"
          :to-think "the owner calls it — on a running task, an operation or a raw idea with no FLOW yet, as many turns in a row as they like"}
   :runs-in "the current session — it heard the owner"
   :order (-> (:step-1 "was is the task as it stood when this round began — # Confirmed contract, # Operation, or the owner's own words when nothing is written; gather all that came after it: code that was read, facts and numbers, answers, ideas, what was tried and failed, what the owner called wrong or too much — a finished sub-mission speaks through # Standing decided, its records are not reread")
              (:step-2 "nothing new since the last turn → look and ask first, by (def think)")
              (:step-3 "put the old text away and write the task from zero, by (def statement)")
              (:step-4 "give every confirmed answer of this round one place: inside the new text, among the rules that stay, or fallen off with its reason — the three counts add up, and an answer that fell in part is named among the fallen; an older answer is named only when the new text lets go of it")
              (:step-5 "lay was and became side by side: what turned the task, what fell off, what in the new text the owner never said")
              (:step-6 "stop for the owner, by # Tell")
              (:step-7 "on their word write it down, by # Write"))
   :over "a became that says the same as its was ends the cycle — say so and offer the work, not another turn"})
```

```clojure
(def think  ;; the half of a turn that looks and asks; inside the lifecycle the research has done it already
  {:look "where the task in force points and nobody has read yet — the project's own tools first, as sdd-code-survey does"
   :ask "at most 3 questions, those whose answer could change what the task is; an open one first, on the case itself — lettered options are built inside the old wording and keep the owner in it"
   :hear #{"an answer in the owner's own words instead of a letter"
           "a number counted for one question that starts to answer the others"
           "«too much», «not it», «I do not feel it»"
           "a question that no longer makes sense"}
   :means "each of these is a turn of the task, not a note beside it"
   :ideas "yours are told as yours, at most 2, each with what it would take out of the task"})
```

# Statement

```clojure
(def statement  ;; the became
  {:opens-with "what the product does once this is done, on one case, with the numbers already at hand"
   :made-of "then every part that will do this work once it is done, the old ones too — a part is a job said in a few words, not a class or a file; beside them, how many of those stand now and after — here the owner sees that a thing is too big, and it has to be before the code"
   :too-many "more than 4 parts → which of them do no work of their own, which one could hold the others; the task is written with the fewer, as your proposal; when an answer of this very round would fall with it, that is a question at the stop"
   :borders "what is left out"
   :reads-alone "someone who knows the product and heard none of this talk could do the right thing from it — answers stand in words, a name comes with its job"
   :fits "one screen"
   :told [{:case "the answers turned the task"
           :was "Reminders about discounts: a letter a day, in the morning, with settings for each kind of letter."
           :learned "Letters leave from three places in the code. Counted for one of the questions: people who stay get 4 a week, people who left got 11. The owner: «so it is about how much we bother a person»."
           :bad "Reminders about discounts: a letter a day, in the morning (3A), settings for each kind of letter (7B), none on holidays (18), at most 3 letters a week (44)."
           :good "A person gets at most 3 letters a week, whatever they are about. Anna has 5 waiting: the delivery, the refund and the biggest discount go out, the other two never do. Three parts do it — a letter says how useful it is, a person has a limit, one place picks — and there are nine now, with the settings of each kind. Fell off: the hour and the settings of each kind of letter, and the rule for holidays — the limit does their work. Mine, not yours: a letter that was not picked is dropped and does not wait for the next week."}
          {:case "the answers fit, the parts are too many"
           :bad "Became: the senders take a letter through an interface, with one implementation for now; their settings are described once, their start is shared. 9 classes change, 3 are added, 1 goes."  ;; bad — from a real run: the old task in better words; the owner asked for three parts when the code was already written
           :good "Became: a letter is sent by eight parts — the calendar, the queue, the base of the senders, the sender by hour and the sender by event, the interface of picking, the picker, its settings. Three do work of their own: the queue says who is next, and each sender has its rules. I propose these three; the other five go, and with them your answer about the interface — question 7: three parts, or as you answered this morning?"}
          {:case "the owner turned the task in passing"
           :bad "Your idea of a limit is written down in IDEAS.md. Next: the hour of the morning letter, or the list of holidays?"
           :good "That is another task, not a detail of this one. Was: settings for each kind of letter. Became: a limit for a person. Do we go on from the new one?"}
          {:case "one idea turned three times, no code written"
           :turns ["Was: buyers write reviews. Learned: nobody reads past the third one. The owner: «I want fewer returns»."
                   "Became: before paying, a buyer sees why others returned this thing. Learned: every return already carries its reason, the warehouse keeps it."
                   "Became: the page shows the two most common reasons of a return, from what the warehouse keeps; reviews fell off. The owner asked for one more turn."
                   "Became: the same. The cycle is over, and the agent said so."]}]})
```

# Tell

```clojure
{:owner {:brief "one screen of prose for the whole message, about 350 words with the plan and the questions on top, in the owner's language, for a reader who knows the product and has not opened the code: was in a sentence or two, became with its parts, what turned it, what fell off, what in it is yours; run by the lifecycle, the plan in plain words stands in the same message, so the owner stops once"
         :questions "at most 2 that the new text opened, then always the last one, the way on: into work, one more turn and what it would look at, or leave it here; numbered by the register, ways lettered and rated, the owner answers «1A, 2B, 3 — as you propose», through the harness's choice dialog where it offers one"}}
```

# Write

```clojure
(def write  ;; on the owner's word
  {:home {:flow "# Confirmed contract, rewritten whole"
          :operation "# Operation, rewritten whole; the rules that stay are its # Standing decided"
          :raw-idea "the chat; when the owner takes it into work or asks to keep it, a FLOW opens with the new text as its contract"}
   :words "the contract's own keys; the rules that stay go under :decided, in words, by topic"
   :was "one line per turn, the oldest first — {:at :task :turned-by :fell-off} — so the owner can go back to any of them"
   :register "the owner's word on the new text closes the last question, with :supersedes naming the answers that fell off"
   :truth "from here on the contract is the whole task for plan, code and audit; # Request and # Decisions keep the first words and every answer as history"
   :later "an answer given after the turn goes under :decided in words as well; one that changes :goal opens a new turn"
   :code-stands "when code already stands on the old task, the plan says what of it goes, what stays and what is new"
   :check "read it back from the file, then sdd-flow lint"})
```
