# sdd-flow

[![CI](https://github.com/zakyrion/sdd-flow/actions/workflows/ci.yml/badge.svg)](https://github.com/zakyrion/sdd-flow/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/License-MIT-green.svg)](LICENSE)
[![Node >= 20](https://img.shields.io/badge/node-%3E%3D20-brightgreen)](package.json)

**Spec-Driven Development for AI coding agents.** `sdd-flow` installs a workflow into your project that makes agents like **Claude Code** and **Antigravity** treat every engineering request as a contract: normalize the request into an explicit spec, ask about everything that is unclear, wait for your explicit *go*, research before planning, plan before touching a single file — and record all of it in a persistent FLOW document that survives across sessions.

> **You don't need to know Clojure.** The workflow writes specs in a tiny instruction notation that borrows Clojure's *syntax* because it is compact and unambiguous — nothing is ever executed, there is no language to install, and the agent both writes and reads it for you. You always answer in plain prose if you want to.

## Why

Anyone who works with coding agents keeps hitting the same failure modes:

- **The agent runs ahead.** You describe a problem — it starts editing files.
- **The agent invents scope.** Unclear points get silently "resolved" instead of asked.
- **The agent answers a question with a project.** Ask *how it should be done* — get a migration roadmap, or the migration itself.
- **The agent forgets.** Close the session, and tomorrow's agent re-derives (or contradicts) yesterday's decisions.
- **The agent walks in circles.** On a long R&D task it re-proposes the approach that already failed last week — as a fresh idea.
- **Your own decisions stop fitting each other.** Each was right on the day it was taken; together they give something nobody chose — and you meet it in the code, or in the product.
- **The agent builds the task you started with.** Fifty answers later you both mean something else — and it still works from the first wording, with your answers hung on it.
- **The agent answers from vibes.** Ask about a genuine trade-off — terrain generation, netcode synchronization, service topology — and get a confident summary of its own training data, or the first article it found, handed over as the answer.
- **The agent writes the code before the algorithm exists.** Ask for a system with a real algorithm inside — it produces thirteen methods where you would have written six, names nothing in the words of the task, and the only design document is the diff.

`sdd-flow` counters all of them with structure:

1. **Normalization (5W hybrid + positive exemplars).** Every request becomes an explicit task map that separates broader intent (`:why` — *in order to…*) from the single local objective (`:goal`), optional runtime triggers (`:when`), and owner-selected positive exemplars (`:exemplars` — `:patterns`, `:templates`, or specific `:live-code` files during migrations). Anything unknown becomes a literal `?` — and a `?` must be *asked about*, never guessed.
   - **The audit (`/sdd-critic`).** One fresh subagent reads the diff once and answers twice. *Conformance:* is everything you asked for in the code, and nothing you did not — every row with its place and the tool call that proved it (the cheapest call that guarantees the answer: the diff, a grep, one exact query such as Roslyn, a test; unprovable rows come to you); an addition its author declared comes to you, an undeclared one is rejected. *Critic:* only then, is it good code — against the 5W OPORD and your own past rejections in `.sdd-flow/rejections.md`. Five rejections of one kind are distilled (`/sdd-distill`): a positive rule the author reads where your project keeps its patterns — in the framework's form or freely, your choice — and a short ban for the critic, tried against the originals before it replaces them. Generators see only clean positive exemplars. `sdd-flow eval on|conform|off` runs both, conformance alone, or neither.
2. **Deliverable kinds.** Your words classify every request as *answer*, *plan*, or *mutation* — and the agent may never escalate the kind on its own. A question's deliverable is the answer itself, not the change it hints at.
3. **Two gates and a checkpoint.** A *research go* lets the agent read code and write a plan — nothing else. A separate *implementation go*, given on a written plan, is required before any change. Between them, research runs in two passes: the agent comes back with findings and the questions they opened *before* any plan is written. When the questions are over, the task is issued anew — *was* and *became* — in the same contract it was first set in, every key consolidated from your first request, the code that was read, new facts, your answers and the ideas on both sides: the first guess of where the work lies becomes a map of the code after the task, the patterns and schemes to lean on are named, and your answers are part of the task itself instead of a list beside it. You see the two side by side together with the plan, and from then on plan, code and audit start from the new one alone. The same cycle is a skill of its own, `/sdd-restate`: turn it as many times as you like, just to think.
4. **A persistent FLOW.** Every task lives in its own folder, `Flows/<TASK>/FLOW.md`: raw request, confirmed contract, research findings, plan, decisions, disproven hypotheses, attempted-and-dropped approaches, progress, acceptance checks. Any future session resumes from that file instead of from memory.
5. **Nothing is recorded without its ground.** Every finding and every decision carries a dated `:verified-by` line saying how it was established — ran it and watched, read the source, the documentation says so, or nothing but a hunch. On the second pass a guess no longer reads like a measurement.
6. **Options come rated.** Whenever the agent offers you a choice, each option carries a confidence number: how likely *it* is the right decision. Evidence quality is a separate axis, and the two are never collapsed into one figure.
7. **You read the chat, not the files.** Every stop that waits for your word is one screen of prose — what will change for whoever uses the product, what will change in the code in plain words, and what the agent is not sure of — followed by numbered questions with lettered, rated options. You answer `1A, 2B, 3 — as you propose`, or through your harness's own choice dialog where it has one. The numbers run through the whole task and are the ids of the decision register, so `3A` means the same thing a week later; a question already answered comes back only as *"in question 3 you chose A — now Y is known; keep A?"*. After every answer the agent reads the register back from the file and tells you in one line what it now says. The files are for the agents.
8. **Deep research when there is no fast answer.** For questions that only have trade-offs, a second skill runs a source-verified pass: real sources first, the agent's own knowledge last, and a trade-off map instead of a manufactured recommendation.
9. **Work too big for one task is split, not staged — with shared understanding maintained.** When the intent needs several different kinds of work, the agent proposes an *operation*: a list of sub-missions with one goal each, at most one active at a time, each with its own FLOW, plus one living human-readable board (`BRIEF.md`) kept current via FM 6-0 / ADP 6-0 backbriefs (`/sdd-backbrief`: the rules in force in plain words, a `<= 8`-node maneuver slice diagram, and SOP-clones vs `file:line` deviations triage before and after code). When the decisions pile up, `/sdd-restate reconcile` has a fresh subagent read the whole chain of them, draw those in force as one picture (`DECISIONS.puml`) and show the *knots* — places where decisions that are right one by one give together what nobody chose. Each knot is proven on your project's real numbers and comes with ways out and what each would change; what is not yours to decide becomes one message for whoever decides it.

## What a session looks like

You write, in plain prose:

> Add a "retry exhausted" notification to the job retry queue.

Before doing anything, the agent shows you the normalized contract:

```clojure
{:task :add-retry-exhausted-notice
 :kind :mutation
 :goal "emit a notification when a job exhausts its retry budget"
 :where Jobs.RetryQueue
 :decided {:delivery :bounded-ring-log}
 :skip "dashboard badge"
 :result RetryExhaustedNotice
 :off-limits ?}   ;; unknown -> the agent must ask, not guess
```

Reading it is easy: `:key value` pairs are facts ("its goal is…"), bare symbols like `RetryExhaustedNotice` are literal code anchors, quoted strings are plain prose, and `?` marks a hole the agent is *not allowed* to fill on its own.

Open questions come back to you in one batch — and if the discussion runs over several rounds, the agent keeps asking the pointed follow-ups rather than guessing; "enough" ends the questions and starts the work. You answer and say **go** — the agent researches the codebase, looks for how the same problem is already solved outside your project, and comes back with its findings and the sharper questions they opened. Only after you answer those does it write the task anew — what it was, what it became, what fell off — put the plan beside it in Flows/ADD_RETRY_EXHAUSTED_NOTICE/FLOW.md, and stop; ask for one more turn if you want to think it over. Reaching outside is itself gated: a web search or another repository is named and confirmed before it happens, while documentation lookups stay open. Only a second, fresh **go** on that written plan opens implementation. When the acceptance checks pass, the task folder is archived to `Flows/Archive/` — a permanent, greppable history of what was decided and why.

## Install

Requirements: **Node.js >= 20** and **git**.

```bash
npm install --global github:zakyrion/sdd-flow
```

> Install from GitHub only. The `sdd-flow` name on the npm registry belongs to an unrelated package.

Then, inside any project you want the workflow in:

```bash
sdd-flow init . --tools claude,antigravity
```

Pick `claude`, `antigravity`, or both. One-off usage without a global install also works:

```bash
npx --yes github:zakyrion/sdd-flow init . --tools claude
```

`init` is safe by design: it refuses to overwrite files it does not manage, never touches your `AGENTS.md` / `CLAUDE.md`, and records a checksum manifest of everything it installed.

That promise belongs to the CLI. Writing into a document your project owns is a different actor's job — the `sdd-project-init` skill, under your explicit go, and only ever inside a marked block that `sdd-flow unlink` can remove.

## Using it with Claude Code

With `--tools claude`, your project gets twelve skills and sixteen slash commands:

| Command | What it does |
| --- | --- |
| `/sdd-flow:start <request>` | Normalize the request, show the contract, collect open questions, wait for *go*. |
| `/sdd-flow:resume` | Reload the active FLOW and continue exactly where the last session stopped. |
| `/sdd-flow:close` | Check every acceptance meter; archive the FLOW only when all of them pass. |
| `/sdd-flow:promote <rule>` | Lift a rule that matured in this project into the canon, delta first. |
| `/sdd-research <question>` | Run a source-verified research pass and return a trade-off map. |
| `/sdd-sources <rules or problem>` | The light research: the primary source of every rule a design leans on, and whether a ready solution exists. |
| `/sdd-survey <task>` | Survey the code with the project's own tools first — through its generated tool skills — grep last and only with a reason. |
| `/sdd-tools [change\|remove\|check]` | Turn the project's search tools into generated skills, one per kind of question, and keep their registry. |
| `/sdd-critic [audit\|conform\|record\|on\|off]` | Audit a change in one fresh subagent — conformance to the task, then quality — record a rejection, or set the eval cycle. |
| `/sdd-distill [class]` | Distill repeated rejections of one kind into a linter, a positive rule for the author, and a short back-tested ban for the critic. |
| `/sdd-backbrief [explain\|plan\|delta]` | Walk you through code you have not opened (`explain`), or keep FM 6-0 / ADP 6-0 shared understanding (`BRIEF.md`): pre-code Plan Backbrief and post-code SOP-vs-deviations review map. |
| `/sdd-restate [reconcile] [task, operation or idea]` | Issue the task anew from everything learned — *was* and *became*: the same contract consolidated, with a map of the code and your answers dissolved in it — and turn the cycle again as often as you like; the lifecycle runs it by itself once the questions are over, and your agreed contract changes only on your word. With `reconcile`, your decisions are first made to fit each other: one picture of those in force (`DECISIONS.puml`), the knots between them proven on real numbers. |
| `/sdd-review <change>` | Check a change by running the project's meters and checks against every acceptance row. |
| `/sdd-sketch <what it is about>` | Work out a small algorithm as one Clojure document, in this session; when you agree to it, ask what happens next. |
| `/sdd-lift [bound\|clean] <what to lift>` | Lift the algorithm out of existing code into a Clojure document a person can read — with a code map beside it, or without. |
| `/sdd-project-init [greenfield\|mature]` | **Manual only** — bootstrap a clean project (`:greenfield`) or survey and integrate an existing project (`:mature`). |

The workflow skills trigger implicitly on normal conversation — except `sdd-project-init` (`disable-model-invocation: true`), which runs only when you invoke it directly.

## Using it with Antigravity

With `--tools claude,antigravity`, `sdd-flow` writes `.agents/skills.json` pointing to `.claude/skills`, so Antigravity discovers all twelve framework skills — plus any project skills in `.claude/skills` — without duplicating files. With `--tools antigravity` alone, the twelve `SKILL.md` files are installed directly into `.agents/skills/`.

- **Progressive disclosure**: Antigravity loads only skill names and descriptions at startup and reads a skill's body on demand.
- **Choice dialog**: Every gate uses Antigravity's native `ask_question` dialog with numbered questions and rated options.

## What gets installed

```
your-project/
├── .sdd-flow/                      # shared contract, agent-agnostic
│   ├── FLOW_CONTRACT.md            #   the lifecycle: gates, research, plan, done
│   ├── references/
│   │   ├── CLOJURE_NOTATION.md     #   the complete notation glossary
│   │   ├── EXAMPLES.md             #   normalization + conditional examples
│   │   ├── ADAPTERS.md             #   how each agent maps onto the contract
│   │   └── PROJECT_ADAPTER.md      #   how a project declares what it already has
│   ├── templates/
│   │   ├── FLOW.md                 #   template for new FLOW documents
│   │   ├── OPERATION.md            #   template for multi-mission operations (:why -> single-:goal sub-missions)
│   │   ├── RESEARCH.md             #   template for a trade-off research document
│   │   ├── REJECTIONS.md           #   template for negative eval memory (.sdd-flow/rejections.md)
│   │   └── PROJECT.md              #   skeleton for your project adapter (:adapter-version 2)
│   ├── project.md                  #   YOUR adapter — tools as orders, traps (yours; unmanaged, optional)
│   ├── tool-skills.md              #   YOUR registry of generated tool skills (yours; unmanaged)
│   ├── config.json                 #   your settings (yours; never overwritten)
│   └── manifest.json               #   checksums of managed files
├── .claude/                        # only with --tools claude
│   ├── skills/sdd-clojure-flow/SKILL.md
│   ├── skills/sdd-deep-research/SKILL.md
│   ├── skills/sdd-project-init/SKILL.md
│   ├── skills/sdd-algorithm-sketch/SKILL.md
│   ├── skills/sdd-algorithm-lift/SKILL.md
│   ├── skills/sdd-code-{survey,critic,distill,review}/SKILL.md
│   ├── skills/sdd-backbrief/SKILL.md
│   ├── skills/sdd-restate/SKILL.md
│   ├── skills/sdd-tool-skills/SKILL.md
│   ├── skills/tool-<question>/SKILL.md  #   YOUR generated tool skills (yours; unmanaged)
│   ├── commands/sdd-flow/{start,resume,close,promote}.md
│   ├── commands/sdd-{research,sources,survey,tools,sketch,critic,distill,backbrief,restate,review,lift}.md
│   └── commands/sdd-project-init.md
├── .agents/                        # with --tools antigravity
│   ├── skills.json                 #   paired with claude: points at .claude/skills (zero duplication)
│   └── skills/sdd-*/SKILL.md       #   antigravity alone: installed directly into .agents/skills/
└── Flows/                          # one folder per task
    ├── <TASK>/
    │   ├── FLOW.md                 #   every task — the contract, findings, the decision register
    │   ├── DECISIONS.puml          #   optional picture of the decisions in force and the knots between them
    │   └── ALGO_<NAME>.md          #   optional algorithm sketch or lift document
    └── Archive/                    #   completed task folders
```

## Commands

| Command | What it does |
| --- | --- |
| `sdd-flow init [dir] --tools antigravity,claude` | Install the shared contract and the selected adapters. |
| `sdd-flow update [dir]` | Regenerate managed files after upgrading the package. |
| `sdd-flow doctor [dir]` | Report missing, modified, stale, or invalid managed files. |
| `sdd-flow diff [dir] [--file path]` | Compare your copy of the canon against the installed version. |
| `sdd-flow unlink [dir] [--file path]` | Strip sdd-flow marked blocks from documents you own. |
| `sdd-flow uninstall [dir]` | Remove unmodified managed files; keep your config and FLOWs. |
| `sdd-flow lint <path> [--text]` | Check the Clojure forms of a task folder or one document: parse errors, duplicate keys, open values, malformed conditionals, `# Progress` / `# Missions` shape, and the decision register. |
| `sdd-flow stats [dir] [--last N] [--text]` | Report pass/reject telemetry per stage — conformance, critic, owner — over `.sdd-flow/evals.edn`. |
| `sdd-flow eval [on\|conform\|off\|status] [dir]` | Inspect or set the audit: both steps, conformance alone, or neither. |

`update` and `init` fail loudly if you modified a managed file, and `--force` is the explicit way to overwrite. `uninstall` is atomic: if anything was modified, nothing is removed.

`doctor` goes further than checksums: the installed documents are themselves written in the notation, so it parses every Clojure form with a built-in reader and rejects normative prose outside the fences — the spec stays machine-checkable.

## Bringing it into a project that already has its own way of working

sdd-flow is meant to be additive. A project that already has its own entry document, its own knowledge tools, its own acceptance commands and its own ceremonies keeps all of them — the framework adapts to those facts instead of asking the project to adapt to it.

Run `/sdd-project-init` manually (`greenfield` or `mature`; if omitted, it asks which mode to run first). On a clean project (`:greenfield`) it scans stack manifests and live MCP tools, proposes starter `AGENTS.md` / `CLAUDE.md` plus a clean `.sdd-flow/project.md`, and waits. On an existing project (`:mature`) it surveys what the project already has, shows you slot by slot what it found and where each fact came from, and waits. Only after you confirm does it write `.sdd-flow/project.md` — **your** file, absent from the manifest, untouched by `update` and `uninstall`.

The adapter resolves the places the canon leaves deliberately abstract:

| Slot | What it resolves |
| --- | --- |
| `:entry` | where reading starts, when your project decrees an entry point |
| `:tools` | your knowledge tools — what each answers, when to prefer it, when not to use it |
| `:meters` | the commands that mean *done* here |
| `:bans` | what must never be run, read, or written |
| `:ceremonies` | named procedures you already have, and when they run |
| `:shape` | where FLOW documents live and how their sections are arranged |

Anything past that spine you declare freely. Two rules hold it together: the adapter **points at** your sources instead of reproducing them, and it fills abstract slots without ever switching a gate off.

With no adapter present, nothing changes: every skill runs on framework defaults, byte for byte as before.

**Already running another workflow framework?** Declare `:exclusive` in the adapter. Implicit invocation switches off and your explicit command decides which framework governs the turn — two behavioral frameworks loaded together do not give you a choice, they blend.

**Carrying a hand-maintained copy of the canon?** `sdd-flow diff` measures it by definition name — not by markers, so it reads the copy however you arranged the prose around it — and sorts every rule into in-sync, drifted, local-only, and never-copied. Drifted is where your own residue got woven into general text: move it into the adapter. Local-only is what you invented: send it upward with `/sdd-flow:promote`, so it arrives by version from then on instead of by hand.


## The notation in 90 seconds

Full glossary: [`CLOJURE_NOTATION.md`](templates/core/references/CLOJURE_NOTATION.md) · examples: [`EXAMPLES.md`](templates/core/references/EXAMPLES.md)

| Form | Read as | Example |
| --- | --- | --- |
| `{:key value}` | facts of one subject: "its key is value" | `{:task :add-notice :where Jobs.RetryQueue}` |
| `[m1 m2]` | ordered list; in a batch, one map = one deliverable | `[{:task :a} {:task :b}]` |
| `#{a b}` | unordered alternatives: "one of" | `#{antigravity claude}` |
| `:keyword` | self-evident label / verdict / enum | `:bounded-ring-log` |
| `BareSymbol` | literal code anchor, taken verbatim | `RetryExhaustedNotice` |
| `"string"` | plain prose; all fuzziness lives inside quotes | `"forward to the alert channel"` |
| `70` | a literal number; a confidence percentage is an integer 0-100 | `{:option "reactive system" :confidence 70}` |
| `?` | deliberately unknown — ask, never invent | `{:off-limits ?}` |
| `:by-<source>` | agent proposes from the named source, user can veto | `{:name :by-naming-policy}` |
| `(-> a b c)` | pipeline: a produces b produces c | `(-> click Event view)` |
| `(cond t1 r1 :else d)` | branch: first true test wins | — |
| `(when c (:then a!))` | conditional actions, no fallback | — |
| `(and …)` / `(or …)` | condition composition, conditions only | — |
| `(:then a1! a2!)` | ordered actions; `!` marks a mutation | `(:then (refund!) (delete!))` |
| `^:new` / `^:optional` / `^:risky` | decoration: must be created / nice-to-have / discuss first | `^:new RetryExhaustedNotice` |
| `;;` | comment, usually the "why" | `;; cleanup would destroy it` |

Why this instead of free-form Markdown specs? Three properties Markdown cannot give you: every form is **machine-parseable** (`doctor` verifies the installed docs), holes are **explicit** (`?` cannot be silently filled), and the reading is **deterministic** — one glossary, no tone to misread.

## When there is no fast answer

Some questions have no correct answer, only a pool of trade-offs: how to generate terrain, how to synchronize netcode, how to shape a service topology. Answering those from a model's own knowledge is guessing with good grammar, and taking the first article you find is barely better.

`/sdd-research <question>` runs a different kind of pass:

- **Your conditions first.** Scale, platform, budget, team, deadline get written down before anything is read — an option is never right in general, only right inside a regime.
- **The hunch goes on record before the search.** Specific enough to be provable wrong, so the search can kill it. A belief written afterwards always agrees with what was found.
- **Sources outrank the model.** Something that was measured beats something that was run and reported, which beats something merely asserted — and the agent's own knowledge ranks last, because it is a statistical squeeze of text, not an observation.
- **Disconfirmation is a step, not a mood.** The agent searches for what would kill the leading option, not for what would confirm it.
- **You get a map, not a verdict.** Each option carries the forces it balances, where it applies, where it has actually run, what weakens its evidence, what it buys, what it costs to build *versus* to adopt, and whether the decision is reversible. Coming back with no recommendation is an allowed result — an honest map beats a manufactured answer.

The result is a `RESEARCH_<TOPIC>.md` document in the task folder (or under `Flows/` when nothing asked for it), linked from the FLOW that asked for it and archived alongside it. Reaching outside stays gated: the search area is named and confirmed first, and after the second confirmed pass the agent asks whether it may keep searching without checking in each time.

`/sdd-sources` is the light mode of the same skill. It draws no map: for every rule a design leans on it finds the primary source — the book and the chapter, the official document and its section, never "the common understanding of" a principle — and for the problem itself, whether an engine feature or a library already solves it, with the cost to adopt set against the cost to build.

## When the change is not small

When the intent behind a request needs several different kinds of work, the agent proposes an **operation**: `Flows/<OP>/OPERATION.md` holds the shared intent, the standing rules and an ordered list of sub-missions, each with a single goal and its own FLOW. At most one is active; a finished one is archived and only its standing decisions stay. A uniform task, however large, stays one FLOW.

Around it stand skills that each work alone: `/sdd-survey` before the plan, `/sdd-sources` for the rules a design leans on, `/sdd-sketch` for the algorithm, `/sdd-review` after the code. A failed review names the level it returns to: the task, the survey, the algorithm or the code.

Two things hold them together. The **decision register** — `# Decisions` of the task's FLOW — gives every question its number before it is asked, and every step reads it first, so an answered question is never asked again as if new. The **tool skills** turn a project's own tools into orders the agent meets at the moment it chooses how to search: `/sdd-tools` scans what the session and the project offer and writes one small skill per kind of question.

0.5.0 retired the staged cascade and 0.8.1 the short chain that replaced it: their measured cost did not pay for what they caught. What they caught best — work left out, and work nobody asked for — is now the conformance step of the audit.

## When the algorithm is small — or already written

Two light tools both run in your session and both end in one Clojure document, `ALGO_<NAME>.md`: a file from its first version, so it opens in a Clojure editor and survives a compacted context.

`/sdd-sketch <what the algorithm is about>` works out a small algorithm before any code: what is made, by which rule, with which structures — a spine of one-phrase steps, a branch only where the algorithm really branches, and what a step reads and changes only where its phrase hides it. The agent tallies the draft by eye (a step that leaves no named state, a structure nobody uses), attacks it with a contra — why this will *not* work, with rated fixes — and amends the file as you talk. When you say the algorithm is agreed, it asks one question: keep the document, write the code, or derive another form. The code goes back through the lifecycle as an ordinary task map with the document named as a decision; the sketch itself never writes code, so it is not a way around your gates.

`/sdd-lift [bound|clean] <what to lift>` goes the other way: code that exists — machine-generated, tangled, or just foreign — and does not read. The agent reads it whole and lifts the algorithm it actually carries out, in the words of the task: not the code respelled in Clojure, no step per method. It is lifted *as it is*; bugs, inaccuracies and dangling tails are flagged in a list of their own, never repaired on the way up. **Bound** adds a code map beside the algorithm — every method accounted for, the step it serves restated in place — for when you want to see how the explanation meets the real code. **Clean** leaves the map out, for when the badly written code is exactly what you want to stop looking at. The algorithm reads the same in both. The priority is you as a reader: every value is one phrase, and a detail that does not fit goes into a note or stays out. The result is the document itself — it names the revision the code was read at and promises nothing after it.

In both, Clojure stays the only source. Ask for another form — a UML activity diagram, a flowchart, a table of steps — and you get a view derived from the document; edit the view, and the agent carries the edit back into the Clojure and derives the view again.

## The lifecycle

```clojure
(-> (:request "raw user input")
    (:normalize "explicit contract, unknowns as ?")
    (:confirm "your go — research only")
    (:research-1 "search, then findings and the questions they opened")
    (:confirm "the findings gate — you answer before any plan exists")
    (:research-2 "what your answers opened; collapses when they open nothing")
    (:plan "steps, risks, acceptance meters")
    (:confirm "your fresh go — implementation")
    (:execute "only the confirmed scope; additions declared as they are written")
    (:audit "conformance to the task, then the critic — per sdd-flow eval")
    (:accept "every meter at its target")
    (:archive "the task folder moves to Flows/Archive/"))
```

If scope changes mid-flight, the agent records an amendment, stops, and asks for a fresh go. If a session dies, `/sdd-flow:resume` (or asking Antigravity to resume) reconstructs everything from the FLOW file.

## Development

```bash
git clone https://github.com/zakyrion/sdd-flow.git
cd sdd-flow
npm test
```

120+ tests cover the Clojure reader, document validation, the form and register checks of lint, and the full init / update / doctor / uninstall lifecycle against disposable fixtures.

## License

[MIT](LICENSE) — do whatever you want with it.
