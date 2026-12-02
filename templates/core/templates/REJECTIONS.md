# About

```clojure
{:document :rejection-log
 :home ".sdd-flow/rejections.md"
 :owner :project ;; never in manifest.json; update and uninstall preserve it
 :purpose "real operator rejections that slipped past automated meters and the critic — read only by sdd-code-critic and sdd-code-distill, never by the code generator"
 :cap "five entries of one error by meaning are distilled (/sdd-distill) into a linter, a positive rule, or a {:id :ban-N :category :distilled-at :ban :examples :rule :from} entry; originals move to .sdd-flow/rejections-archive.md"}
```

# Entries

```clojure
[{:id :r-1
  :at "YYYY-MM-DD"
  :category :example-category
  :opord {:why "broader intent of the task"
          :goal "single local objective"
          :where "files or module in scope"}
  :details [{:human-opinion "what was wrong from the human operator's point of view"
             :context "where it stands and when it runs, in words"
             :bad-code "only the fragment that shows the fault, or a skeleton for a structural one"
             :acceptable-when "optional boundary stating when a similar shape is valid"}]}]
```
