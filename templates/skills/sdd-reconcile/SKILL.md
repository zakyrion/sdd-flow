---
name: sdd-reconcile
description: Make the owner's own decisions fit each other — read the whole chain of a FLOW or an Operation in the order it was taken, lay the decisions in force out as one picture (DECISIONS.puml), find the knots where decisions that are right one by one give together what nobody chose, prove each on real numbers, untie it the lightest way, and tell the owner what is theirs to decide, what waits for someone else and what comes later. Use when many decisions have piled up, before the first code of a block, when a sub-mission closes, or when the user invokes sdd-reconcile or /sdd-reconcile.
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

# Reconcile

```clojure
(def reconcile  ;; the owner's decisions are made to fit each other
  {:why "decisions are taken one at a time, days apart, each right by itself; nowhere is it seen how they stand together, and by now there may be a better one"
   :when "the owner calls it; offer it before the first code of a block and when a sub-mission closes"
   :runs-in "one fresh subagent that gets the registers, the schemes, the goal in the owner's words and the project's real numbers, without the discussion of the last hours"
   :order (-> (:step-1 "read the whole chain in the order it was taken: every # Decisions register with the owner's words and the options that stood then, # Standing decided, # Rejections, the troubles the owner named")
              (:step-2 "give every decision one place: in force, folded under a wider one, replaced, or about the work itself — the four counts add up to the registers")
              (:step-3 "lay those in force out as # Decision map, in blocks by the parts of the product")
              (:step-4 "look for knots, one kind after another")
              (:step-5 "prove each knot on a case with the project's real numbers: a rhythm, a share or a schedule by a small script over many runs, boxes and arrows by a script over the scheme; what no case shows is not a knot")
              (:step-6 "untie it the lightest way: let go of a decision whose reason is gone, else change a number, else a rule; a new part comes last and only as a question")
              (:step-7 "run the same case for each way out, so the owner chooses between results"))
   :knots {:together "each decision is right by itself, and in one case they give what nobody chose"
           :stopgap "it was decided «until someone answers», and later decisions already stand on it"
           :reason-gone "what the decision stood on is done, over, was decided otherwise, or was never so — a value called the document's own is looked up"
           :lost-promise "one mission left a thing to another, and the other never took it"
           :no-choice-left "a rule is in force, and another one leaves it nothing to decide"
           :two-homes "one fact is written in two places and nothing compares them"
           :still-hurts "the owner named a trouble, and no decision since has touched it"
           :price "on a scheme the decision costs boxes that do nothing: blocks that know each other in a ring, boxes with the same members, an interface nobody outside its block uses"}
   :telling {:one-block-at-a-time "first how this part works now and how its decisions came one after another, then what they give together, then the question"
             :by-who-decides {:owner "at most 3 questions in one go, lettered ways out with their results, the simplest marked"
                              :someone-else "one message ready to send, for each person"
                              :nobody "untied already: one line, with what was given up"
                              :later "told ahead: what will have to be decided, why it is worth knowing now, the sign that its time has come"}}
   :told [{:case "each right by itself"
           :bad "Three decisions about discounts contradict each other. Which one changes?"
           :good "3 March: a reminder goes out once a day, in the morning. 5 March: a discount lasts 12 hours. 9 March: reminders tell about discounts. Together: a discount opened in the evening is over before the morning, and 4 buyers of 10 never hear of it. A: the reminder goes out when a discount opens — all hear, some get two letters a day. B, the simplest: a discount lasts 24 hours — all hear, the sale costs more."}
          {:case "the reason is gone"
           :bad "The old mailer stays, as decided."
           :good "You kept the old mailer while the new one was being written. The new one has sent every letter for a month; two settings still belong to the old one, and changing them changes nothing. Does it go?"}
          {:case "the price on a scheme"
           :bad "Everything fits: each export format has its own interface, as decided."
           :good "You decided that each export format has its own interface. On the scheme that is five boxes with the same two methods, and one class calls them all. One interface does the same work. Do the five stay?"}]})
```

# Decision map

```clojure
(def decision-map  ;; the reconciler's own document: a picture for the owner, an index of the registers for the agent
  {:home "DECISIONS.puml beside OPERATION.md or FLOW.md, or the notation of the project's schemes; BRIEF.md points at it instead of a table of its own"
   :first-page "the map: at most 20 cards in blocks; a card is one decision in force in at most 8 words, its alias is the number in the register; a knot is a numbered circle tied to its cards; one colour for cards in a knot, one for those that wait for someone"
   :page-per-knot "a small picture of the case — a time strip, or two or three boxes and an arrow — and at most 5 lines: the decisions by date, what they give together in numbers, the question and who decides"
   :last-page "the questions for someone else as one message, and what is told ahead"
   :head "comment lines: the numbers folded under each card, the replaced ones, those about the work itself; a small script checks that every number of the registers stands exactly once"
   :between-runs "rewritten in place: a replaced decision and an untied knot leave the picture, the register keeps the history; archived together with the FLOW or the Operation"
   :check "draw it with a tool on this machine, never through a public server, and look at the picture yourself before the owner does: every word reads, no line runs over a card, the pages say what the numbers say; with no tool here, say that nobody has looked at it"
   :sample "(def sample) below — its look is kept, its subject is not"})
```

```clojure
(def sample
  "@startuml map
title Discounts: the decisions in force and one knot
<style>
root {
 FontName Helvetica
 FontSize 13
}
package {
 LineColor #9AA7B4
 BackgroundColor #F7F9FB
}
card {
 LineColor #C3CCD5
 BackgroundColor #FFFFFF
}
usecase {
 LineColor #C0392B
 BackgroundColor #E4572E
 FontColor #FFFFFF
}
arrow {
 LineColor #E4572E
 LineThickness 2
}
legend {
 BackgroundColor #FFFFFF
 LineColor #FFFFFF
}
</style>
left to right direction
package Reminders {
 card d12 #FFF1C9 [
 one a day,
 in the morning
 ]
 card d40 #FFF1C9 [
 they tell
 about discounts
 ]
 card d18 [
 none on
 holidays
 ]
}
package Discounts {
 card d31 #FFF1C9 [
 a discount lasts
 12 hours
 ]
 card d33 #D9E9FB [
 its size: the shop
 owner will say
 ]
}
usecase (1) as k1
d12 -- k1
d40 -- k1
k1 -- d31
legend bottom
 yellow — in a knot, blue — waits for someone
endlegend
@enduml

@startuml knot-1
title Knot 1: a discount opened in the evening is over before the reminder
<style>
root {
 FontName Helvetica
 FontSize 13
}
timingDiagram {
 LineColor #7A8793
}
legend {
 FontStyle plain
 BackgroundColor #FFFFFF
 LineColor #FFFFFF
}
</style>
hide time-axis
concise \"Discount\" as D
binary \"Reminder\" as R
scale 1 as 24 pixels
@0
D is {-}
R is low
@7
R is high
@7.4
R is low
@18
D is open #FBD9CF
@30
D is {-}
@31
R is high
@31.4
R is low
@34
highlight 18 to 31 #FFF1C9 : nobody is told
legend bottom left
 3 March: a reminder goes out once a day, in the morning. 5 March: a discount lasts 12 hours.
 <b>Together:</b> 4 buyers of 10 never hear of the discount.
 <b>Question 1, yours:</b> A, the reminder goes out when a discount opens. B, the simplest, a discount lasts 24 hours.
endlegend
@enduml")
```

# Tell

```clojure
{:owner {:brief "one screen of prose in the owner's language, for a reader who knows the product and has not opened the code: the map first, then one block — how it works now, how its decisions came, what they give together — then its questions, at most 300 words in one message; things are called what the owner calls them, a decision is said in words, never by its number"
         :questions "numbered by the register, ways out lettered and rated, each with its result in numbers, one marked the simplest; the owner answers «1A, 2B, 3 — as you propose», through the harness's choice dialog where it offers one"
         :after "each answer goes into the register as a decision, with :supersedes where it replaces one; then the map is redrawn, and a turn of sdd-restate writes the task these decisions now make"}}
```
