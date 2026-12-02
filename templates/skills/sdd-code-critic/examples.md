# Built-in code traps

```clojure
[{:id :builtin-hidden-step
  :category :plot-violation
  :details [{:human-opinion "A spine step is nested inside another call's argument instead of standing on its own line in the entry point's table of contents."
             :bad-code "return this.appendNewest(this.ensureRing(payload), payload);"
             :acceptable-when "pure mechanics formatting a single primitive argument that is not a spine step"}]}

 {:id :builtin-silent-state
  :category :undeclared-state
  :details [{:human-opinion "The author added a mutable private cache or field that the task did not ask for and # Added does not declare."
             :bad-code "private readonly _cache = new Map(); // omitted from # Added"
             :acceptable-when "stateless local variable inside a single method paragraph"}]}

 {:id :builtin-intent-shortcut
  :category :intent-drift
  :details [{:human-opinion "Local goal met by coupling two modules that OPORD :why explicitly intended to keep decoupled."
             :bad-code "RetryQueue imports SmtpAlertClient directly instead of publishing RetryExhaustedNotice"
             :acceptable-when "OPORD :decided explicitly chose inline synchronous delivery"}]}

 {:id :builtin-over-decomposition
  :category :over-decomposition
  :details [{:human-opinion "Split a short 15-line linear entry method into one-use helpers whose names restate two lines of code, or hid state-machine guards ('if (_state != X) return;') inside callees instead of branching on state in the entry method."
             :bad-code "public void Initialize() { var group = FindGroup(); ConnectGroup(group); } // each helper is 2-6 lines called once"
             :acceptable-when "a helper is called from two or more places, names a branch of a visible state switch in the entry method (with zero state re-check inside the callee), or keeps the caller under ~40 lines"}]}

 {:id :builtin-summary-drift
  :category :doc-summary
  :details [{:human-opinion "Omitted the 1-2 sentence summary on a declared type / public entry point, wrote only mechanics without stating in sentence one what callers or the product get from it, or spammed <param>/<returns> tags and restated a method's own name."
             :bad-code "/// <summary>Once every other worker is off, creates ReadySignal and disables the group.</summary>\n/// <param name=\"group\">The group.</param>"
             :acceptable-when "sentence one states what callers or the domain get from the type/entry point and sentence two states how it works; no comment on self-evident private helpers or Dispose"}]}]
```

# Example: operator rejection entry

```clojure
[{:id :r-1
  :at "2026-11-25"
  :category :hot-path-allocation
  :opord {:why "keep per-tick event consumption zero-allocation under steady load"
          :goal "drain unread retry notices in Alerts.Dispatcher"
          :where "src/Alerts/Dispatcher.ts"}
  :details [{:human-opinion "Allocated a fresh array with .filter() inside the per-tick Update loop instead of iterating the cursor ring in place."
             :context "Alerts.Dispatcher, inside Update, once per tick"
              :bad-code "ring.toArray().filter(x => x.attempts === 0)"
             :acceptable-when "one-shot startup initialization outside repeated tick paths"}]}]
```

# Example: conformance, bad and good

```clojure
;; bad — an impression: nothing says where, nothing says by what call
{:conform {:verdict :pass}}
```

```clojure
;; bad — the symbol exists, but nobody looked at whether it is wired; the sink never receives the notice
{:conform {:verdict :pass
           :rows [{:item "the alert sink receives the notice" :status :present :at "src/Alerts/Sink.ts:4" :proof :exists :by "grep -n RetryExhaustedNotice src/Alerts"}]}}
```

```clojure
;; good — the same code, rejected with a row the author can act on
{:conform {:verdict :reject
           :rows [{:item "a notice is emitted when the retry budget is exhausted" :status :present :at "src/Jobs/RetryQueue.ts:88" :proof :behavior :by "npm test -- retry-exhausted, 3 passed"}
                  {:item "the alert sink receives the notice" :status :partial :at "src/Alerts/Sink.ts:4" :proof :wired :by "find_references AlertSink.onRetryExhausted — 0 callers"}
                  {:item "the dashboard badge stays untouched (:skip)" :status :present :at "src/Dashboard" :proof :exists :by "git diff --stat -- src/Dashboard — empty"}]
           :from-code [{:from-code "a new setting retry.noticeDelayMs" :at "config/jobs.json:12" :by "git diff; grep -rn noticeDelayMs src — no hits"}]
           :ambiguous []
           :discovered [{:tool "language server find_references" :proves #{:wired}}]}}
```

```clojure
;; the launcher then compares :from-code with # Added of the FLOW: the setting is not there
{:logged "sdd-flow stats conform-reject :partial :invented --task add-retry-exhausted-notice --why \"the sink has no caller; the setting retry.noticeDelayMs was not asked for\""}
```

```clojure
;; not an addition — a private helper the asked code needed
{:from-code [] :seen "private formatNotice() in RetryQueue.ts"}
```

# Example: the cheapest call that guarantees

```clojure
;; bad — paid for certainty that was already in hand
{:from-code "a new setting retry.noticeDelayMs" :by "find_references, then the test suite" :had "the added line stood in the diff, and the task text has no such setting"}
```

```clojure
;; good — the diff lists it, the task text does not ask for it, nothing uses it: two free looks and one empty grep
{:from-code "a new setting retry.noticeDelayMs" :at "config/jobs.json:12" :by "git diff; grep -rn noticeDelayMs src — no hits"}
```

```clojure
;; bad — cheap, but a hit is not a caller
{:item "the alert sink receives the notice" :status :present :at "src/Alerts/Sink.ts:4" :proof :wired :by "grep -rn onRetryExhausted src — 1 hit"}
```

```clojure
;; good — wiring is asked and an exact query exists, so grep is skipped
{:item "the alert sink receives the notice" :status :present :at "src/Alerts/wire.ts:19" :proof :wired :by "find_references AlertSink.onRetryExhausted — 1 caller"}
```

```clojure
;; good — no exact query here and the name is built at run time: say so instead of guessing
{:item "the alert sink receives the notice" :status :unproven :at "src/Alerts/Sink.ts:4" :by "grep — 0 callers, but sinks are registered by reflection in wire.ts:7; no test covers it"}
```

# Example: a fragment, bad and good

```clojure
;; bad — forty lines of a method, thirty-eight of them fine; the critic learns to distrust all of it
{:human-opinion "allocates every tick" :bad-code "update() { const now = clock.now(); this.cursor.advance(now); ... const failed = ring.toArray().filter(...); ... this.flush(); }"}
```

```clojure
;; good — the fault alone, the place in words
{:human-opinion "allocates every tick" :context "Alerts.Dispatcher, inside Update, once per tick" :bad-code "ring.toArray().filter(...)"}
```

```clojure
;; good — a structural fault as a skeleton
{:human-opinion "split into helpers used once" :context "Setup, entry method of fifteen lines" :bad-code "Initialize() -> FindGroup() -> ConnectGroup(); each called once, two lines long"}
```

# Example: critic verdict

```clojure
{:pass-reply "{:conform {:verdict :pass :rows [...]} :critic {:verdict :pass}}"
 :reject-reply "{:conform {:verdict :pass :rows [...]} :critic {:verdict :reject :findings [{:file \"src/Alerts/Dispatcher.ts\" :matched :r-1 :why-bad \"allocates a temporary array via .filter() on every tick, violating OPORD :why zero-allocation steady load\" :level :code}]}}"}
```
