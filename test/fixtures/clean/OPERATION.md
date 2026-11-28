# Operation

```clojure
{:operation :clean-operation
 :why "coordinate sequential sub-missions under one intent"
 :where "src/"
 :off-limits #{"vendor/"}
 :result "all sub-missions archived"}
```

# Standing decided

```clojure
{:one-active "at most one sub-mission is active at a time"}
```

# Missions

```clojure
[{:mission :01-pilot
  :goal "validate the base contract on one slice"
  :path :cascade
  :status :done
  :archive "Flows/Archive/CLEAN_OP/01_PILOT"}
 {:mission :02-batch
  :goal "apply the confirmed exemplar across remaining items"
  :path :direct
  :status :active
  :folder "Flows/CLEAN_OP/02_BATCH"}]
```

# Progress

```clojure
{:status :active
 :completed #{:01-pilot}
 :current :02-batch
 :remaining #{:02-batch}
 :active-mission "Flows/CLEAN_OP/02_BATCH"
 :resume-context "running 02-batch"}
```
