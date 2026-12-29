# Example: one idea turned until it settled

```clojure
;; a raw idea with no FLOW, four turns, no code written — nothing is put on disk until the owner takes it into work
[{:turn 1 :told "Was: buyers write reviews. Learned: nobody reads past the third one. You said: «I want fewer returns»."}
 {:turn 2 :told "Became: before paying, a buyer sees why others returned this thing. Learned: every return already carries its reason, the warehouse keeps it."}
 {:turn 3 :told "Became: the page shows the two most common reasons of a return, from what the warehouse keeps; reviews fell off. You asked for one more turn."}
 {:turn 4 :told "Became: the same. The cycle is over — shall I take it into work?"}]
```

```clojure
;; the owner turned the task in passing, between two questions
{:bad "Your idea of a limit is written down in IDEAS.md. Next: the hour of the morning letter, or the list of holidays?"
 :good "That is another task, not a detail of this one. Was: settings for each kind of letter. Became: a limit for a person. Do we go on from the new one?"}
```

# Example: # Confirmed contract before and after sdd-restate

```clojure
;; BEFORE — # Confirmed contract as the owner agreed it, before the research and the questions
{:task :discount-reminders
 :why "keep buyers coming back without anyone planning campaigns by hand"
 :goal "send a discount letter every morning, with settings for each kind of letter"
 :where "src/Notifications/**"
 :off-limits #{"src/Billing/**"}
 :decided {:hour "08:00, the buyer's own time" :kinds "a switch for each kind of letter, and a list of holidays with no letters"}
 :do (-> "keep a switch for each kind" "send at 08:00" "leave the holidays out")
 :skip #{"SMS"}
 :result "a discount letter every morning, by the switches and the holidays"
 :accept [{:meter "npm test" :target "0 failures"}]}
```

```clojure
;; what the round brought — # Findings and # Decisions, in short; none of it is quoted in the new contract
{:read "letters leave from three places: DiscountMailer, RefundMailer and DeliveryMailer, each with its own SMTP call; Billing/PaymentGate.cs already puts three callers behind one place; docs/schemes/notifications.puml draws the three mailers"
 :counted "people who stay get 4 letters a week, people who left got 11"
 :answered {1 "08:00, the buyer's own time" 2 "a delivery or a refund before any discount" 3 "no letters on holidays, by a list" 4 "at most 3 in any 7 days — «so it is about how much we bother a person»" 5 "the way on: into work"}}
```

```clojure
;; AFTER — as it waits under # Restated draft before the stop; on «5A» it replaces # Confirmed contract whole, the draft's section goes and the turn gets :closed-by 5
{:task :discount-reminders
 :was [{:at "2026-12-29"
        :task "a discount letter every morning at 08:00, with a switch for each kind of letter and a list of holidays"
        :turned-by "people who left were getting 11 letters a week, people who stay get 4 — the task is how much we bother a person"
        :fell-off "the hour of the morning letter and the list of holidays (answers 1 and 3) — a limit of 3 a week does their work"}]
 :why "people leave when we write too often; what matters to them must still arrive"
 :goal "a person gets at most 3 letters in any 7 days, the most useful first"
 :where [{:at "src/Notifications/Outbox.cs" :job "counts a person's letters of the last 7 days and picks which leave — nobody does it today" :change :comes}
         {:at "src/Notifications/Letter.cs" :job "a letter says how useful it is: a delivery or a refund above any discount, a bigger discount above a smaller" :change :changes}
         {:at "src/Notifications/DiscountMailer.cs, RefundMailer.cs, DeliveryMailer.cs" :job "write their letters and hand them to Outbox; the SMTP call leaves them" :change :changes}
         {:at "src/Notifications/Smtp.cs" :job "sends one letter" :change :stays}
         {:at "src/Notifications/KindSettings.cs, HolidayList.cs" :job "a switch for each kind of letter, days with no letters" :change :goes}]
 :off-limits #{"src/Billing/**" "src/Notifications/Templates/** — the texts of the letters"}
 :exemplars {:live-code ["src/Billing/PaymentGate.cs"]}
 :read ["docs/schemes/notifications.puml — redrawn: three mailers into one Outbox"]
 :decided {:left-over "a letter that was not picked is dropped and does not wait for the next week"}
 :do (-> "Letter gets its usefulness; the three mailers set it"
         "Outbox: the count of 7 days for a person, the pick, the one call to Smtp"
         "the mailers hand their letters to Outbox; KindSettings and HolidayList go, with their screens"
         "redraw the scheme")
 :skip #{"SMS" "an hour for each kind of letter"}
 :result "a person with 5 letters waiting in one week gets the delivery, the refund and the biggest discount, and no other"
 :accept [{:meter "npm test" :target "Outbox: of 5 waiting the 3 most useful leave; a 4th in the same 7 days never does; 0 failures"}
          {:meter "grep -r KindSettings src" :target "no match"}]}
```

```clojure
;; what to see between the two
{:every-key "what changed is every key, not the wording"
 :where "a guess before the code was read; now the map of the code after the task"
 :answers "a number in :goal, an order in Letter, a step of :do, a row of :accept — nowhere «4A» or «as the owner chose»"
 :decided "the one rule with no other home"
 :comes "the single part that comes names work nobody does today"}
```

# Example: knots proven in numbers

```clojure
[{:case "each right by itself"
  :bad "Three decisions about discounts contradict each other. Which one changes?"
  :good "Reminders, as they work now: one letter a day, at 07:00. 3 March: you set that hour. 5 March: a discount lasts 12 hours. 9 March: reminders tell about discounts. Together, counted over 1,000 evening sales: a discount opened at 18:00 is over at 06:00, an hour before the letter, and 4 buyers of 10 never hear of it. A: the letter goes out when a discount opens — all 10 hear, some get two letters a day. B, the simplest: a discount lasts 24 hours — all 10 hear, no new letters."}
 {:case "the reason is gone"
  :bad "The old mailer stays, as decided."
  :good "You kept the old mailer while the new one was being written. The new one has sent every letter for a month; two settings still belong to the old one, and changing them changes nothing. Does it go?"}
 {:case "the price on a scheme"
  :bad "Everything fits: each export format has its own interface, as decided."
  :good "You decided that each export format has its own interface. On the scheme that is five boxes with the same two methods, and one class calls them all. One interface does the same work. Do the five stay?"}
 {:case "told ahead, nothing to decide yet"
  :bad "Question 4: which currency will prices be stored in? A: one. B: several."
  :good "Not a question yet: prices are stored in one currency. The day a second shop opens abroad, every stored price will need its currency beside it. Worth knowing now, because the export you asked for last week writes prices without one. The sign that its time has come: the second shop is named."}]
```

# Example: DECISIONS.puml sample

```clojure
(def decision-map-pages  ;; the rules of the picture; (def sample) below shows them kept
  {:first-page "the map: at most 20 cards in blocks; a card is one decision in force in at most 8 words, its alias is the number in the register; a knot is a numbered circle tied to its cards; one colour for cards in a knot, one for those that wait for someone"
   :page-per-knot "a small picture of the case — a time strip, or two or three boxes and an arrow — and at most 5 lines: the decisions by date, what they give together in numbers, the question and who decides"
   :last-page "the questions for someone else as one message, and what is told ahead"
   :head "comment lines: the numbers folded under each card, the replaced ones, those about the work itself; a small script checks that every number of the registers stands exactly once"
   :between-runs "rewritten in place: a replaced decision and an untied knot leave the picture, the register keeps the history; archived together with the FLOW or the Operation"
   :reads "every word reads, no line runs over a card, the pages say what the numbers say"})
```

```clojure
;; its look is kept, its subject is not: the map, then one page for the knot
(def sample
  "@startuml map
' folded: 12 holds 4 and 9, 31 holds 30; replaced: 3, 8; about the work itself: 1, 2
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
