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
;; good — SOP clones separated from deviations + exact file:line hotspots for a 5-minute human review
{:mode :delta
 :plan-vs-actual "Held to Plan Backbrief; added 1 validation guard declared in # Added."
 :sop-clones {:count 6
              :exemplar "src/Configs/IconTableLoader.ts"
              :files ["src/Configs/TerrainIconLoader.ts"
                      "src/Configs/BadgeIconLoader.ts"
                      "src/Configs/PortraitIconLoader.ts"
                      "src/Configs/BannerIconLoader.ts"
                      "src/Configs/CursorIconLoader.ts"
                      "src/Configs/PinIconLoader.ts"]}
 :deviations-and-added [{:at "src/Configs/AtlasSpriteLoader.ts:44-58"
                         :kind :deviation
                         :why "Retains LoadOperation handle in _handle until dispose() because sprites stay referenced by UI views"}
                        {:at "src/Configs/AtlasSpriteLoader.ts:61"
                         :kind :added
                         :why "Throws on null atlas page texture (# Added #1) so broken bundles fail at startup"}]
 :verified {:meters "typecheck + lint clean"
            :conform "5/5 task items proven (:wired / :exists), 0 undeclared additions"
            :owner-only ["visual check that atlas icons render in HUD"]}
 :hotspots ["src/Configs/AtlasSpriteLoader.ts:44-63 — handle retention & disposal symmetry"
            "src/Configs/TerrainIconLoader.ts:18-36 — spot-check 1 canonical SOP clone"]}
```
