# agreefirst

[![CI](https://github.com/zakyrion/agreefirst/actions/workflows/ci.yml/badge.svg)](https://github.com/zakyrion/agreefirst/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/License-MIT-green.svg)](LICENSE)
[![Node >= 20](https://img.shields.io/badge/node-%3E%3D20-brightgreen)](package.json)

**A workflow for AI coding agents that makes them agree on the task before they write the code.**

`agreefirst` installs a set of rules and skills into your project. With them, an agent such as **Claude Code** or **Antigravity** stops treating a request as a cue to start editing. It writes the request down as an explicit contract, asks about what is unclear, waits for your *go*, reads the code before it plans, plans before it changes a file, and keeps all of it in a document the next session can pick up.

There is no service and no account. It is Markdown files in your repository and a small CLI with no dependencies that installs and checks them. The CLI never touches the network.

> **You don't need to know Clojure.** Task documents use a tiny notation that borrows Clojure's *syntax* because it is compact and unambiguous. Nothing is executed and there is no language to install. The agent writes and reads it; you answer in plain prose.

## Is it for you

It pays when:

- you hand an agent tasks that take more than a few minutes, and what comes back has surprised you;
- the work runs over several sessions or days, and yesterday's decisions keep getting lost;
- you have to judge code you did not write.

It does not pay when:

- the work is one-line fixes or throwaway scripts. Every change to files waits for your *go*. With nothing unclear that stop is one short message, but it is still a stop;
- you want the agent to run unattended. The whole workflow is built around a person who answers.

**What it costs.** More reading and answering before any code, and more tokens: the agent researches before it plans, and a fresh subagent audits the result. The audit can be switched off (`agreefirst eval off`).

**Where it stands.** Before 1.0. It is built by one developer and measured on their own projects: rules change between versions when a measurement says so, and the commit of each release says what was measured and how strong the proof is. Expect rough edges, and please open an issue when you hit one.

## Quick start

You need **Node.js 20 or newer** and **git**.

```bash
npm install --global github:zakyrion/agreefirst
```

> Install from GitHub only: agreefirst is not published to the npm registry.

Then, inside the project you want the workflow in:

```bash
agreefirst init . --tools claude
```

Use `--tools claude`, `--tools antigravity`, or `--tools claude,antigravity`. To check the install at any time:

```bash
agreefirst doctor .
```

Now open your agent in that project and ask for something, in your own words or through the command:

```
/sdd-flow:start Add a "retry exhausted" notification to the job retry queue
```

`init` refuses to overwrite files it does not manage, never touches your `AGENTS.md` or `CLAUDE.md`, and records a checksum of everything it installed, so `agreefirst uninstall .` can take it all out again.

## Your first task, step by step

You never have to open the task files: every stop is one screen of prose in the chat. This is what happens after you ask.

**1. The agent shows the contract and asks.** Before it reads or edits anything, it shows what it understood:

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

A `?` is a hole the agent is not allowed to fill by itself. Its questions arrive in one batch, numbered, each with lettered options and a number saying how likely that option is the right one:

```
1. Is anything off limits?
   A (65, simplest) nothing beyond the queue itself
   B (35) the queue's public API must stay as it is
```

**2. You answer and say go.** `1A, go` is enough. This first *go* opens research only: the agent may read code and nothing else.

**3. It comes back with what it found.** Findings, and the sharper questions they opened, before any plan exists. Say `enough` whenever you want the questions to end.

**4. It issues the task anew, with the plan.** In one message you see *was* and *became*: the task as you first put it, and the task as it stands after the code was read and your answers were given, with what fell off and what the agent added of its own. The plan stands beside it. The agent stops again.

**5. You give a second go.** Only this one opens implementation, and only of what was agreed. If the scope changes on the way, the agent records the change, stops and asks.

**6. The result is audited.** A fresh subagent that did not write the code checks that everything you asked for is there and nothing you did not ask for is, then whether the code is good.

**7. You close the task.** `/sdd-flow:close` checks every acceptance row and moves the task folder to `Flows/Archive/`: a history you can search of what was decided and why.

If a session dies at any point, `/sdd-flow:resume` picks the task up from its file.

## What it protects you from

| What goes wrong with agents | What agreefirst does about it |
| --- | --- |
| **It runs ahead.** You describe a problem, it starts editing. | Two separate gates: a *go* for research, and a second *go*, on a written plan, for any change. |
| **It invents scope.** Unclear points get silently "resolved". | Anything unknown is written as `?`, and a `?` must be asked about, never guessed. |
| **It answers a question with a project.** | Your words classify each request as an *answer*, a *plan* or a *change*. The agent may not escalate the kind on its own, and a question is answered without any gate. |
| **It forgets.** Tomorrow's session contradicts yesterday's decisions. | Every task lives in `Flows/<TASK>/FLOW.md`: request, contract, findings, decisions, plan, progress. A new session resumes from the file. |
| **It walks in circles.** A failed approach comes back as a fresh idea. | Disproven hypotheses and dropped approaches are recorded in the task file and read before any new one is offered. |
| **It builds the task you started with.** Fifty answers later you both mean something else. | When the questions are over the task is issued anew, *was* beside *became*, and plan, code and audit start from the new one alone. |
| **Your own decisions stop fitting each other.** | Every answer gets a number in a decision register. On your call a fresh subagent reads the whole chain and shows where decisions clash, proven on your project's real numbers. |
| **It answers from vibes.** | Every finding and decision carries how it was established: ran it, read the source, the documentation says so, or a hunch. A separate research pass puts sources above the model's own knowledge. |
| **It writes code before the algorithm exists.** | A sketch skill works the algorithm out as one short document first; a lift skill recovers one from code that does not read. |
| **You cannot judge what it wrote.** | A brief explains the code as to someone who has not opened it, and the audit checks the change against the task before you look. |

## Commands inside the agent

With `--tools claude` your project gets twelve skills and sixteen slash commands. Most of the time you need only the first three; the skills behind the rest also start by themselves when the conversation calls for them.

**Every task**

| Command | What it does |
| --- | --- |
| `/sdd-flow:start <request>` | Write the request as a contract, collect the open questions, wait for *go*. |
| `/sdd-flow:resume` | Reload the active task and continue where the last session stopped. |
| `/sdd-flow:close` | Check every acceptance row; archive the task only when all of them pass. |

**Thinking before code**

| Command | What it does |
| --- | --- |
| `/sdd-restate [reconcile] [task or idea]` | Issue the task anew from everything learned, *was* beside *became*. The lifecycle runs it by itself once the questions are over; you can turn it again as often as you like, just to think. With `reconcile`, your decisions are first made to fit each other. |
| `/sdd-survey <task>` | Read what the code already says about a task, with the project's own tools first. |
| `/sdd-research <question>` | A research pass over real sources that returns a map of trade-offs. |
| `/sdd-sources <rules or problem>` | The light research: the primary source of every rule a design leans on, and whether a ready solution exists. |
| `/sdd-sketch <what it is about>` | Work out a small algorithm as one document before any code. |
| `/sdd-lift [bound\|clean] <what to lift>` | Recover the algorithm from existing code into a document a person can read. |

**Understanding and checking the result**

| Command | What it does |
| --- | --- |
| `/sdd-backbrief [explain\|plan\|delta]` | Walk you through code you have not opened, or keep a short living board of a long piece of work: what is planned before the code, what differed after it. |
| `/sdd-critic [audit\|conform\|record\|on\|off]` | Audit a change in a fresh subagent, record your rejection of a piece of code, or set what the audit runs. |
| `/sdd-review <change>` | Run the project's own checks against every acceptance row of the task. |
| `/sdd-distill [class]` | Turn rejections of one kind that keep repeating into a rule for the author and a short ban for the critic. |

**Setting up**

| Command | What it does |
| --- | --- |
| `/sdd-project-init [greenfield\|mature]` | Tell the framework what your project already has. Manual only: it never starts by itself. |
| `/sdd-tools [change\|remove\|check]` | Turn the project's search tools into small skills, one per kind of question. |
| `/sdd-flow:promote <rule>` | Send a rule that matured in your project up into the framework's canon. |

**With Antigravity.** With `--tools claude,antigravity` the CLI writes `.agents/skills.json` pointing at `.claude/skills`, so Antigravity finds the same twelve skills with no copies. With `--tools antigravity` alone they are installed into `.agents/skills/`. Antigravity loads only the names and descriptions at startup and reads a skill on demand; every stop uses its native choice dialog.

## When the work is big

**Several kinds of work.** When one intent needs different kinds of work, the agent proposes an *operation*: `Flows/<OP>/OPERATION.md` holds the shared intent, the standing rules and an ordered list of sub-missions. Each has one goal and its own task file, and at most one is active. A task that is merely large stays one task.

**Staying in the picture.** `/sdd-backbrief` keeps one board for the whole operation, `BRIEF.md`, written for a person: the rules in force in plain words and a small diagram of the part being changed. The name comes from military planning, where whoever carries out an order tells it back to whoever gave it.

**Decisions that pile up.** `/sdd-restate reconcile` has a fresh subagent read the whole chain of your decisions, draw those in force as one picture (`DECISIONS.puml`) and show the *knots*: places where decisions that are right one by one give together what nobody chose. Each knot is proven on your project's numbers and comes with ways out.

**Your own rejections become rules.** When you reject a piece of code, `/sdd-critic record` keeps your words in `.sdd-flow/rejections.md`, and the audit checks later changes against them. Five rejections of one kind are distilled into a positive rule for whoever writes the code. The author only ever sees good examples; the bad ones stay with the critic.

## When there is no fast answer

Some questions have only trade-offs: how to generate terrain, how to synchronize netcode, how to shape a service. `/sdd-research <question>` handles them differently from a normal answer:

- **Your conditions first.** Scale, platform, budget and deadline are written down before anything is read. An option is never right in general, only inside a regime.
- **The hunch goes on record before the search,** specific enough to be proven wrong.
- **Sources outrank the model.** Something measured beats something reported, which beats something asserted. The agent's own knowledge ranks last.
- **It looks for what would kill the leading option,** not for what would confirm it.
- **You get a map, not a verdict:** for each option, what it balances, where it applies, what weakens its evidence, what it costs to build or adopt, and whether the choice can be undone. No recommendation is an allowed result.

The result is a `RESEARCH_<TOPIC>.md` document beside the task. Reaching outside the project is itself gated: a web search or another repository is named and confirmed before it happens.

## When the algorithm matters

Both tools run in your session and end in one document, `ALGO_<NAME>.md`.

`/sdd-sketch` works an algorithm out before any code: what is made, by which rule, with which structures, as a spine of one-phrase steps. The agent attacks its own draft with reasons why it will not work, and amends the file as you talk. When you agree, it asks what happens next: keep the document, write the code, or derive another form. Writing the code goes back through the gates as an ordinary task.

`/sdd-lift` goes the other way, for code that exists and does not read. The agent lifts the algorithm the code actually carries out, in the words of the task, and lists bugs and loose ends separately without repairing them. `bound` adds a map from every method to the step it serves; `clean` leaves it out.

Ask for a diagram or a table and you get a view derived from the document. Edit the view, and the agent carries the edit back.

## Bringing it into a project that already has its own way of working

agreefirst is additive. A project that has its own entry document, its own search tools, its own acceptance commands and its own procedures keeps all of them.

Run `/sdd-project-init` (`greenfield` or `mature`). On a clean project it scans the stack and proposes starter `AGENTS.md` / `CLAUDE.md` and an adapter. On an existing one it surveys what the project has and shows you, slot by slot, what it found and where each fact came from. Only after you confirm does it write `.sdd-flow/project.md`. That file is **yours**: `update` and `uninstall` never touch it.

| Slot | What it tells the framework |
| --- | --- |
| `:entry` | where reading starts, when your project decrees an entry point |
| `:tools` | your search and knowledge tools: what each answers, when to prefer it |
| `:meters` | the commands that mean *done* here |
| `:bans` | what must never be run, read or written |
| `:ceremonies` | named procedures you already have, and when they run |
| `:shape` | where task documents live and how their sections are arranged |

The adapter points at your sources instead of copying them, and it can fill a slot but never switch a gate off. With no adapter, every skill runs on the framework's defaults.

**Already running another workflow framework?** Declare `:exclusive` in the adapter. The skills then stop starting by themselves, and your explicit command decides which framework governs the turn.

**Carrying a hand-edited copy of the rules?** `agreefirst diff` compares it with the installed version rule by rule and sorts each into in sync, drifted, local only, and never copied.

## What gets installed

```
your-project/
├── .sdd-flow/                      # the shared rules, the same for every agent
│   ├── FLOW_CONTRACT.md            #   the lifecycle: gates, research, plan, done
│   ├── references/                 #   the notation glossary, field reference, examples
│   ├── templates/                  #   templates for task, operation, research documents
│   ├── project.md                  #   YOUR adapter (optional; never overwritten)
│   ├── rejections.md               #   YOUR rejections of code (appears when you record one)
│   ├── tool-skills.md              #   YOUR registry of generated tool skills (appears with /sdd-tools)
│   ├── config.json                 #   your settings (never overwritten)
│   └── manifest.json               #   checksums of the managed files
├── .claude/                        # with --tools claude
│   ├── skills/sdd-*/SKILL.md       #   the twelve skills, some with examples.md beside them
│   ├── skills/tool-*/SKILL.md      #   YOUR generated tool skills (never overwritten)
│   └── commands/                   #   the sixteen slash commands
├── .agents/                        # with --tools antigravity
│   ├── skills.json                 #   with claude too: points at .claude/skills
│   └── skills/sdd-*/SKILL.md       #   antigravity alone: installed here
└── Flows/                          # one folder per task
    ├── <TASK>/
    │   ├── FLOW.md                 #   contract, findings, decisions, plan, progress
    │   ├── DECISIONS.puml          #   optional picture of the decisions in force
    │   └── ALGO_<NAME>.md          #   optional algorithm document
    └── Archive/                    #   finished tasks
```

Commit `Flows/` if you want the history of decisions to travel with the code, and `.sdd-flow/` with `.claude/` if you want teammates and CI to see the same rules.

## The CLI

| Command | What it does |
| --- | --- |
| `agreefirst init [dir] --tools antigravity,claude` | Install the rules and the adapters for the agents you name. |
| `agreefirst update [dir]` | Bring the installed files up to the version of the package. |
| `agreefirst doctor [dir]` | Report missing, modified, out-of-date or invalid managed files. |
| `agreefirst lint <path> [--text]` | Check a task folder or one document: parse errors, duplicate keys, open values, malformed conditions, the shape of progress and sub-mission lists, and the decision register. |
| `agreefirst eval [on\|conform\|off\|status] [dir]` | Set what the audit runs: both steps, the conformance step alone, or nothing. |
| `agreefirst stats [dir] [--last N] [--text]` | Show how often changes passed or were rejected at each step. |
| `agreefirst diff [dir] [--file path]` | Compare your copy of the rules with the installed version. |
| `agreefirst unlink [dir] [--file path]` | Remove the marked blocks agreefirst wrote into documents you own. |
| `agreefirst uninstall [dir]` | Remove unmodified managed files; keep your settings and task documents. |

To upgrade, install the package again and run `agreefirst update .` in each project. `update` and `init` stop if you changed a managed file by hand; `--force` overwrites on purpose. `uninstall` is all or nothing: if anything was modified, nothing is removed.

`doctor` checks more than checksums. The installed documents are written in the notation themselves, so it parses every form in them.

## The notation

Full glossary: [`CLOJURE_NOTATION.md`](templates/core/references/CLOJURE_NOTATION.md) · examples: [`EXAMPLES.md`](templates/core/references/EXAMPLES.md)

| Form | Read as | Example |
| --- | --- | --- |
| `{:key value}` | facts of one subject: "its key is value" | `{:task :add-notice :where Jobs.RetryQueue}` |
| `[m1 m2]` | ordered list; in a batch, one map is one deliverable | `[{:task :a} {:task :b}]` |
| `#{a b}` | unordered alternatives: "one of" | `#{antigravity claude}` |
| `:keyword` | a label, verdict or choice that explains itself | `:bounded-ring-log` |
| `BareSymbol` | a name from the code, taken verbatim | `RetryExhaustedNotice` |
| `"string"` | plain prose; everything fuzzy lives inside quotes | `"forward to the alert channel"` |
| `70` | a number; a confidence is an integer from 0 to 100 | `{:option "reactive system" :confidence 70}` |
| `?` | deliberately unknown: ask, never invent | `{:off-limits ?}` |
| `:by-<source>` | the agent proposes from the named source, you can veto | `{:name :by-naming-policy}` |
| `(-> a b c)` | a pipeline: a produces b produces c | `(-> click Event view)` |
| `(cond t1 r1 :else d)` | a branch: the first true test wins | |
| `(when c (:then a!))` | actions under a condition, no fallback | |
| `(and …)` / `(or …)` | conditions combined | |
| `(:then a1! a2!)` | ordered actions; `!` marks a change | `(:then (refund!) (delete!))` |
| `^:new` / `^:optional` / `^:risky` | a mark: must be created / nice to have / discuss first | `^:new RetryExhaustedNotice` |
| `;;` | a comment, usually the "why" | `;; cleanup would destroy it` |

Why this and not free-form Markdown? Three things Markdown cannot give: every form can be parsed by a machine, so `doctor` and `lint` check the documents; a hole is explicit, so `?` cannot be filled silently; and there is one glossary, so nothing depends on tone.

## The lifecycle at a glance

```clojure
(-> (:request "what you asked, in your words")
    (:normalize "an explicit contract, unknowns as ?")
    (:confirm "your go — research only")
    (:research-1 "search, then findings and the questions they opened")
    (:confirm "you answer before any plan exists")
    (:research-2 "what your answers opened; skipped when they opened nothing")
    (:restate "the task issued anew — was beside became")
    (:plan "steps, risks, acceptance checks")
    (:confirm "your second go — implementation")
    (:execute "only the confirmed scope; additions declared as they are written")
    (:audit "does the code hold the task, then is it good")
    (:accept "every acceptance check at its target")
    (:archive "the task folder moves to Flows/Archive/"))
```

## Questions people ask first

**Do I have to write Clojure?** No. You write prose; the agent writes the documents. Reading one takes the table above.

**Does it send my code anywhere?** The CLI works offline and has no dependencies. What your agent sends is decided by your agent and its settings. The workflow adds one rule there: a web search or another repository is named and confirmed before the agent reaches for it.

**Will it rewrite my `CLAUDE.md` or `AGENTS.md`?** The CLI never touches them. `/sdd-project-init` may add a marked block to a document you own, only after you confirm, and `agreefirst unlink` removes it.

**Which agents does it work with?** Claude Code and Antigravity.

**Why do the folder and the commands say `sdd`?** Until 0.9 the project was called `sdd-flow`, for spec-driven development. The package took a name of its own in 0.10; the `.sdd-flow/` folder, the `sdd-*` skills and the slash commands keep the old prefix, and the CLI still answers to `sdd-flow` as well, so nothing changes in a project that already uses it.

**I have `sdd-flow` installed. How do I move over?** Remove the old global package first, because both provide the `sdd-flow` command and npm will not install one over the other:

```bash
npm uninstall --global sdd-flow
```

```bash
npm install --global github:zakyrion/agreefirst
```

Then run `agreefirst update .` in each project. Its files, your settings and your task documents stay where they are.

**Can I skip the gates for a small change?** No. A question gets a plain answer with no gate, but every change to files waits for your *go*. That is the point of the tool, and the reason it is a poor fit for work made of one-line fixes.

**How do I take it out?** `agreefirst uninstall .` removes what it installed and leaves your settings and your task documents.

## Development

```bash
git clone https://github.com/zakyrion/agreefirst.git
cd agreefirst
npm test
```

More than 140 tests cover the notation reader, the checks of `lint`, the size and wording of the skills, and the whole init / update / doctor / uninstall cycle against throwaway folders.

## License

[MIT](LICENSE)
