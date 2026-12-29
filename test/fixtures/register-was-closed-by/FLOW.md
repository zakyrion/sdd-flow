# Confirmed contract

```clojure
{:task :weekly-mail-limit
 :was [{:at "2026-12-29"
        :task "daily morning discount mail with per-kind settings"
        :turned-by "churn numbers showed 11 mails/week drove unsubscribes"
        :fell-off "the holiday list — the cap for a person does its work"
        :closed-by 9}]
 :why "reduce customer churn from mail fatigue"
 :goal "cap outbound notifications to 3 per person per week"}
```

# Decisions

```clojure
[{:id 1
  :asked "cap per person"
  :status :confirmed
  :at "2026-12-29"
  :options [{:id :a :option "3 per week" :confidence 90}]
  :chosen :a
  :verified-by "owner: «1A»"}
 {:id 2
  :asked "drop unpicked letters instead of queueing for next week"
  :status :confirmed
  :at "2026-12-29"
  :options [{:id :a :option "drop" :confidence 85}]
  :chosen :a
  :verified-by "owner: «2A»"}
 {:id 3
  :asked "holiday calendar"
  :status :confirmed
  :at "2026-12-29"
  :options [{:id :a :option "skip holidays" :confidence 60}]
  :chosen :a
  :verified-by "owner: «3A»"}]
```
