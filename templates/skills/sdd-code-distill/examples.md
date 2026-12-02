# Example: a distilled class

```clojure
;; bad — the five entries copied, two of them dropped: nothing was learned
{:category :hot-path-allocation :kept [:r-1 :r-4 :r-7]}
```

```clojure
;; good — for the critic, in rejections.md
{:id :ban-1
 :category :hot-path-allocation
 :distilled-at "2026-12-02"
 :ban "a new collection on every tick"
 :examples [{:context "a method that runs once per tick" :bad-code "source.toArray().filter(p)" :acceptable-when "one-shot initialization"}
            {:context "a per-tick loop building text" :bad-code "lines = lines.concat(line)" :acceptable-when "debug build only"}]
 :rule ".sdd-flow/patterns.md :per-tick-reading"
 :from [:r-1 :r-4 :r-7 :r-8 :r-11]}
```

```clojure
;; good — for the author, in patterns.md; nothing bad is shown
{:pattern :per-tick-reading
 :where "any method that runs once per tick"
 :do "walk the buffer in place and keep the cursor between ticks"
 :template "while (cursor.next(ring)) handle(cursor.current)"
 :why "steady load allocates nothing"}
```

```clojure
;; the same rule, :free, in a project document — prose of that document's own style
{:text "Per-tick methods: walk the buffer in place and keep the cursor between ticks — `while (cursor.next(ring)) handle(cursor.current)`. Steady load then allocates nothing."}
```

# Example: what the author's session hears

```clojure
;; bad — the rejected fragments themselves; the session that writes the next code has now read them
{:from-draft [:r-1 "ring.toArray().filter(x => x.attempts === 0)" :r-4 "new List<Entity>(query)"]}
```

```clojure
;; good — the rule whole, the ban in one sentence, the fragments left in the files
{:class :hot-path-allocation
 :rule "walk the buffer in place and keep the cursor between ticks"
 :ban "a new collection on every tick"
 :back-test "5 of 5 rejected; 4 of 4 corrected versions passed"
 :drafts-at "Flows/Distill/HOT_PATH_ALLOCATION.md"}
```
