# Example: decision table and contradiction catch

```clojure
;; bad — chronological opaque references; a stale rule from mission 1 quietly contradicts mission 4
{:standing-decided {:loader "use shared BaseLoader (decisions 3, 7, 11)"
                    :audit "critic replies bare :pass (decision 17@2)"}}
```

```clojure
;; good — flat topic rows in plain words; contradiction caught BEFORE code is written
{:active-decisions
 [{:topic "Loader shape"
   :rule "One standalone loader class per config; no shared base class"
   :why "Keeps per-config lifecycle explicit without generic-base indirection"
   :supersedes "decision #3 (early BaseLoader draft)"}
  {:topic "Asset release"
   :rule "Copy primitive fields and release asset in finally; retain handle until OnDestroy only when holding live sub-asset refs"
   :why "Prevents dangling GPU texture/prefab handles while freeing pure data configs"}
  {:topic "Conflict flagged for commander"
   :conflict "Standing rule :audit still demands bare :pass, but sdd-flow 0.8.3 audit returns {:conform :critic}"
   :question "1A (95): update standing :audit rule to {:conform :critic} (:supersedes #17)"}]}
```

# Example: maneuver slice diagram, bad and good

```clojure
;; bad — 27-node whole-state dump mixing DI installers, unrelated systems, and every event queue
{:diagram-anti-pattern "all 10 installers + all 27 runtime systems + 12 queues on one canvas — human sees spaghetti, not the mission"}
```

```clojure
;; good — <= 8 nodes, single runtime axis, only this mission's vertical slice + immediate neighbors
{:slice-nodes 5
 :axis :runtime-flow
 :mermaid "flowchart LR
  Bridge["AddressableBridge (existing)"] --> Loader["[NEW] CityConfigLoader"]
  Loader --> Buffer["[NEW] StartingResourceRow entities"]
  Loader --> Done["CompletionSystem (existing)"]
  Done --> Gate["ConfigsLoaded signal"]"}
```

# Example: Plan Backbrief and cognitive batch cap

```clojure
{:mode :plan
 :intent "Materialize starting city resources into unmanaged rows during startup so economy bootstrap reads pure data (:why: remove managed config lookups)."
 :by-sop "Follows approved table-loader exemplar (OnCreate prebuilt archetype + pollable load + disable before Validate)."
 :deviations [{:where "CityResourceLoader"
               :deviation "Validates unique non-unknown resource kind via IValidatableConfig before entity creation"
               :why "Duplicate rows would corrupt initial treasury sums"}]
 :batch-guard "Only 1 config in this sub-mission (within cognitive review cap; had there been 10 unpiloted nested-list loaders, propose a 1-file pilot first)."}
```

# Example: Execution Delta-Backbrief for human review

```clojure
;; bad — black-box hand-off over a 1,600-line diff; human either rubber-stamps or drowns
{:review-handoff "14 files compiled cleanly, arch-check clean, critic :pass. Ready for approval?"}
```

```clojure
;; good — what the owner reads: the change first, then what can be skimmed, then the places worth opening
{:mode :delta
 :told "Icons in the interface no longer vanish when the level changes. The case: the shop is open, the level changes behind it, and the shop keeps its pictures.
        The work held to the plan. Six loaders repeat the known pattern — read the table, copy the numbers, free the file — and can be skimmed; `src/Configs/IconTableLoader.ts` is the model.
        One departs from it. The sheet with the pictures cannot be freed after loading, because the pictures on the screen are still cut out of it; `AtlasSpriteLoader` keeps it until the screen closes. Were that release missed, memory would grow with every visit to the shop: `src/Configs/AtlasSpriteLoader.ts:44-58`.
        Added without being asked: a broken sheet stops the game at the start instead of showing empty squares later, line 61 of the same file.
        Tools proved the types, the lint and all 5 items of the task. Only your eyes can prove that the icons show up."}
```
