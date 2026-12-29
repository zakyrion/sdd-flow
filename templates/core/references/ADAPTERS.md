# Shared contract

```clojure
(def adapters
  {:canonical-source {:lifecycle "templates/skills/sdd-clojure-flow/SKILL.md"
                      :deep-research "templates/skills/sdd-deep-research/SKILL.md"
                      :project-init "templates/skills/sdd-project-init/SKILL.md"
                      :algorithm-sketch "templates/skills/sdd-algorithm-sketch/SKILL.md"
                      :algorithm-lift "templates/skills/sdd-algorithm-lift/SKILL.md"
                      :code-survey "templates/skills/sdd-code-survey/SKILL.md"
                      :code-critic "templates/skills/sdd-code-critic/SKILL.md"
                      :code-distill "templates/skills/sdd-code-distill/SKILL.md"
                      :code-review "templates/skills/sdd-code-review/SKILL.md"
                      :tool-skills "templates/skills/sdd-tool-skills/SKILL.md"
                      :backbrief "templates/skills/sdd-backbrief/SKILL.md"
                      :reconcile "templates/skills/sdd-reconcile/SKILL.md"
                      :restate "templates/skills/sdd-restate/SKILL.md"}
   :entry-point :lifecycle ;; the other skills are reached through it, or called by name
   :handoff "the lifecycle skill asks permission before switching the research, the sketch or the lift skill on; the survey is the research's own first leg and the restatement its last, both run without asking; sdd-project-init is manual-only (disable-model-invocation: true) and never auto-triggered"
   :project-core ".sdd-flow/"
   :startup-read [".sdd-flow/references/CLOJURE_NOTATION.md"]
   :then (when (project-adapter-present? ".sdd-flow/project.md")
           (:then (read-last! ".sdd-flow/project.md")))
   :lazy-reads {:gated-flow [".sdd-flow/FLOW_CONTRACT.md" ".sdd-flow/templates/FLOW.md"]
                :subsystems ".sdd-flow/references/SUBSYSTEM_CONTRACTS.md"
                :artifact-fields ".sdd-flow/references/ARTIFACT_FIELDS.md"
                :examples ".sdd-flow/references/EXAMPLES.md"
                :adapter-authoring [".sdd-flow/references/PROJECT_ADAPTER.md" ".sdd-flow/references/ADAPTERS.md"]}
   :agent-docs #{"AGENTS.md" "CLAUDE.md"}
   :never "edit project agent docs during install, update, or uninstall"})
```

# Authority

```clojure
(def authority-split
  {:cli {:is "sdd-flow init | update | doctor | diff | unlink | uninstall"
         :writes "only files it manages, recorded in .sdd-flow/manifest.json"
         :never "touches AGENTS.md or CLAUDE.md — the promise holds unchanged"}
   :project-init-skill {:is "sdd-project-init, invoked manually by the developer in :greenfield or :mature mode"
                        :manual-only "disable-model-invocation: true — never auto-invoked by the model on ordinary tasks"
                        :may "in :greenfield create starter AGENTS.md/CLAUDE.md inside BEGIN/END SDD-FLOW: starter, or in :mature write one BEGIN/END SDD-FLOW: pointer block into an existing document, after the owner confirms each specific file"
                        :records "the file under :footprint in the adapter"
                        :undone-by "sdd-flow unlink"}
   :why "an installer and a gated task are different actors; the collision is in the word init, not in the authority"
   :never "the CLI reaching where only a confirmed task may reach"})
```

# Project adapter

```clojure
(def project-seam
  {:file ".sdd-flow/project.md"
   :owner :project
   :managed false ;; absent from the manifest, so update and uninstall pass it by
   :skeleton ".sdd-flow/templates/PROJECT.md"
   :written-by "sdd-project-init (:greenfield bootstrap or :mature survey), confirmed by the owner"
   :contract ".sdd-flow/references/PROJECT_ADAPTER.md"
   :absent "every skill runs on framework defaults, byte for byte as before the seam existed"})
```

# Antigravity

```clojure
{:agent Antigravity
 :paired {:when "installed alongside ClaudeCode (--tools antigravity,claude)"
          :manifest ".agents/skills.json — points at .claude/skills so every framework skill and project skill is discovered once without duplicating files"}
 :standalone {:when "installed alone (--tools antigravity)"
              :skills #{".agents/skills/sdd-clojure-flow/SKILL.md"
                        ".agents/skills/sdd-deep-research/SKILL.md"
                        ".agents/skills/sdd-project-init/SKILL.md"
                        ".agents/skills/sdd-algorithm-sketch/SKILL.md"
                        ".agents/skills/sdd-algorithm-lift/SKILL.md"
                        ".agents/skills/sdd-code-survey/SKILL.md"
                        ".agents/skills/sdd-code-critic/SKILL.md"
                        ".agents/skills/sdd-code-distill/SKILL.md"
                        ".agents/skills/sdd-code-review/SKILL.md"
                        ".agents/skills/sdd-tool-skills/SKILL.md"
                        ".agents/skills/sdd-backbrief/SKILL.md"
                        ".agents/skills/sdd-reconcile/SKILL.md"
                        ".agents/skills/sdd-restate/SKILL.md"}}
 :rules "AGENTS.md and .agents/rules/*.md load automatically into <user_rules> by directory hierarchy — do not re-read AGENTS.md from disk when already injected"
 :hooks ".agents/hooks.json — project-owned lifecycle hooks (e.g. PreToolUse)"
 :invocation {:implicit "progressive-disclosure skill activation from name and description"
              :explicit "naming the skill or workflow intent in prose (Claude .claude/commands/ files are not Antigravity UI slash commands)"}
 :choice-dialog "ask_question — pass numbered questions with unnumbered options, recommended option first prefixed '(Recommended) <N><Letter> (<0-100>) — ...'; the UI adds numbering and 'Other'"}
```

# Claude Code

```clojure
{:agent ClaudeCode
 :skill #{".claude/skills/sdd-clojure-flow/SKILL.md"
          ".claude/skills/sdd-deep-research/SKILL.md"
          ".claude/skills/sdd-project-init/SKILL.md"
          ".claude/skills/sdd-algorithm-sketch/SKILL.md"
          ".claude/skills/sdd-algorithm-lift/SKILL.md"
          ".claude/skills/sdd-code-survey/SKILL.md"
          ".claude/skills/sdd-code-critic/SKILL.md"
          ".claude/skills/sdd-code-distill/SKILL.md"
          ".claude/skills/sdd-code-review/SKILL.md"
          ".claude/skills/sdd-tool-skills/SKILL.md"
          ".claude/skills/sdd-backbrief/SKILL.md"
          ".claude/skills/sdd-reconcile/SKILL.md"
          ".claude/skills/sdd-restate/SKILL.md"}
 :commands #{".claude/commands/sdd-flow/start.md"
             ".claude/commands/sdd-flow/resume.md"
             ".claude/commands/sdd-flow/close.md"
             ".claude/commands/sdd-flow/promote.md"
             ".claude/commands/sdd-research.md"
             ".claude/commands/sdd-project-init.md"
             ".claude/commands/sdd-sketch.md"
             ".claude/commands/sdd-lift.md"
             ".claude/commands/sdd-survey.md"
             ".claude/commands/sdd-sources.md"
             ".claude/commands/sdd-critic.md"
             ".claude/commands/sdd-distill.md"
             ".claude/commands/sdd-review.md"
             ".claude/commands/sdd-tools.md"
             ".claude/commands/sdd-backbrief.md"
             ".claude/commands/sdd-reconcile.md"
             ".claude/commands/sdd-restate.md"}
 :invocation {:implicit "skill auto-invocation by description"
              :explicit #{"/sdd-flow:start" "/sdd-flow:resume" "/sdd-flow:close"
                          "/sdd-flow:promote" "/sdd-research" "/sdd-project-init"
                          "/sdd-sketch" "/sdd-lift" "/sdd-survey" "/sdd-sources"
                          "/sdd-critic" "/sdd-distill" "/sdd-review" "/sdd-tools"
                          "/sdd-backbrief" "/sdd-reconcile" "/sdd-restate"}}
 :choice-dialog "AskUserQuestion — one to four questions per call, two to four options each, a free «Other» added by the harness; the letter and the rating in each option's label"
 :narrowed (when (adapter-declares? :exclusive)
             (:then (drop-implicit-invocation!)
                    (keep-explicit-only!)))}
```
