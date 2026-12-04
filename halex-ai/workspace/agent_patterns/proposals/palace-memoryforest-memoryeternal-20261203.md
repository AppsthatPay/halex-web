# Proposal: Verbatim palace memory + rule-kept forest memory + human-gated memory (AncientiCe/palace-rs, GATED; hyungchulc/agent-memory-forest, GATED; EternalNight996/memory-eternal, GATED) — 2026-12-03

Sources (LICENSEs read verbatim via the GitHub connector, READMEs read, 2026-12-03):
- AncientiCe/palace-rs — MIT License,
  Copyright (c) 2026 AncientiCe and contributors
  (LICENSE file SHA
  7206544c29c20b0146c7ea6bfd6f93951840a85d).
  README read in full (file SHA
  950c01099f8f23362ebbcd4679bd8e75a4c0be43,
  47,260 chars). Repo: 14 stars, 3 forks,
  0 open issues, created 2026-04-08, updated
  2026-11-27, language Rust, default branch
  main, not archived. A local-first memory
  system for coding agents: one Rust binary,
  one SQLite file, local embeddings, hybrid
  BM25 + vector search over verbatim drawers
  organised as wings / rooms / drawers, a
  time-stamped knowledge graph, per-agent
  diaries, and hooks that recall memory at
  session start, prompt submit and post-tool
  use and nudge a save at stop. ATTRIBUTION
  FLAG — VERIFIED BY DIRECT READ THIS RUN:
  the source headers of src/knowledge_graph.rs
  ("Direct port of knowledge_graph.py"),
  src/searcher.rs ("Port of searcher.py") and
  src/layers.rs ("Port of layers.py") describe
  the modules as ports of MemPalace's Python
  files, and the tree's LICENSE names only
  "AncientiCe and contributors" — no MemPalace
  copyright notice appears in the tree (the
  Agent Memory Atlas reported the same gap;
  this run confirmed the port headers by
  direct file read, file SHAs 1006ff4a…,
  c56cb58b…, 8c65dd18…). MemPalace itself is
  already in NOTICE.md (MIT, Copyright (c)
  2026 MemPalace Contributors, LICENSE SHA
  bb10c6d6…, gated 2026-11-19). The ported
  code is NOT adopted in any form; the
  patterns below are restated in our own
  words, and the attribution gap is recorded
  in the NOTICE entry.
- hyungchulc/agent-memory-forest — MIT License,
  Copyright (c) 2026 Hyungchul Choi (LICENSE
  file SHA
  7d57309e476355a83bff42546240643f7f7440dd).
  README read in full (file SHA
  0fcf00eef5619137092c57c78ebfaa9a8887a187,
  25,431 chars). Repo: 23 stars, 4 forks,
  2 open issues, created 2026-07-22, updated
  2026-11-24, language Python, default branch
  main, not archived. A readable, rule-kept
  local memory for long-running agents and
  teams: plain Markdown pages in numbered
  folders, code — not a model — deciding
  where a page belongs and when a subject
  grows its own tree, one home per fact, a
  linter with codes, reader scopes per agent,
  and a doctor command that proves a turn
  arrives. Version 1.0.0b1, beta. Runtime is
  Python 3.11+ with NO runtime dependencies
  outside the standard library — the only
  engine-compatible shape in this batch.
- EternalNight996/memory-eternal — MIT License,
  Copyright (c) 2026 EternalNight996 (LICENSE
  file SHA
  e272d4b47b3f244980f8dcd14be429f8f0581544).
  README read in full (file SHA
  2c6dedf55ce0c3b4a08344ddb30f226754e4d67e,
  6,482 chars; the default README is Chinese,
  an English version ships beside it). Repo:
  238 stars, 28 forks, 11 open issues,
  created 2026-08-31, updated 2026-12-03
  (today — active), language JavaScript,
  default branch main, not archived. A local
  SQLite memory vault for AI agents: every
  agent write enters a review queue and only
  approved cards enter the library, deletions
  go to a 30-day recycle bin, recall is FTS5
  plus vector search, approved core cards are
  injected into the system prompt under a
  budget, and one library serves DSH, Claude
  Code, Codex, Cursor and any MCP client.
  Version 0.57.0.

## Patterns adopted (restated in our own words only; no code adopted)

### 1. Verbatim palace memory with a time-stamped knowledge graph (AncientiCe/palace-rs)
- Store text verbatim, never summarised on write: a drawer is one chunk
  of text as written plus its embedding and metadata, so recall returns
  the agent's own words, not a model's compression of them.
- A building, not a pile: wings (a project or a topic), rooms inside a
  wing, drawers inside a room. Search runs against a scope — a wing, a
  room — so a question about one project never trawls every project.
  Tunnels link rooms across wings when two areas genuinely connect.
- A knowledge graph with time on it: facts are subject → predicate →
  object with a validity window, so a fact can be invalidated and the
  timeline keeps both the old fact and the new one. A conflicts check
  flags facts that look stale or contradictory; nothing is silently
  overwritten.
- Per-agent diaries: each agent writes session notes for continuity, and
  another agent's diary can warm-start a session on the same project.
  Diaries are the session's own words, separate from the filed facts.
- Hooks that recall without being asked: at session start, on prompt
  submit, and while the agent reads code, matching memory is injected
  before the agent answers — and a stop hook asks once for a diary entry
  and any durable decisions if the session did real work and saved
  nothing. Hooks fail open: a missing or empty store never blocks the
  agent's work.
- Memory layers with token budgets: an identity layer always loaded (~100
  tokens), an essential-story layer of top drawers (~600–900 tokens),
  on-demand wing/room retrieval, and deep search only when asked. The
  budget is part of the design, not an afterthought.
- Score provenance on every result: each hit carries its combined score
  and the parts — keyword, vector, boosts, discounts — plus the chunks
  right before and after the hit in its source file, so an answer can be
  checked at its source. A question in plain words favours filed
  memories over mined project files that share its words; a question
  naming code ranks both alike.
- A migration gate with a measurement, not a hope: switching embedding
  models builds the new vectors while search keeps using the old model,
  then checks the new model against the old one on known-item probes
  from the palace itself, and switches only if recall stays within a
  fixed drop and latency stays within budget. Nothing migrates on its
  own; a human or an agent runs the migration.
- Usage accounting kept local: a gain report counts tool calls, hit
  rate, precision, tokens saved (estimated), repeat questions avoided,
  and latency — written to the local database only, with an off switch.
  No telemetry leaves the machine.
- Eval honesty as a pattern: the coding-agent eval's scores are reported
  WITHOUT the ranking phrases that were once tuned on the eval's own
  questions — the phrases were removed and the scores restated. A
  benchmark that admits what it removed is worth more than a higher
  number that does not.

### 2. Rule-kept forest memory where code decides placement (hyungchulc/agent-memory-forest)
- The subject is the unit: a person, a project, a device, an agent —
  each has one registry line with its aliases, and its material lives
  in its own home. A subject's level (an entry on a shared page, a
  leaf, a branch, a tree) follows the number of distinct days its
  material covers — growth is a count, not a judgment call.
- Places are decided by code: every move goes through one tool that
  rewrites references and logs the move, so a page never ends up in
  two places and a move is always traceable.
- One home for each fact: other pages carry a dated reference line, not
  a copy, so facts cannot drift apart. A changed fact moves to the
  page's update record; long records are archived verbatim; nothing is
  deleted.
- Upper pages hold what is established: a preference reaches a summary
  page only on repeated evidence or the owner's own words, never
  because it is the newest thing said.
- A linter with codes: every rule that has a shape is checked, and a
  run must clean up what it added without being blocked by what was
  already there. The package is the judge — check, lint, levels,
  doctor — and the agent is the worker that follows the guide.
- A doctor that proves, not asserts: the doctor prints a fresh phrase,
  the agent logs a turn containing it, and the doctor passes only when
  the turn arrives and the finding server was called. Until then it
  says todo and prints the command to run.
- Two write doors, one answer: an agent's own turn through a log door,
  and records in the lane's shape through an intake door — both land in
  the same raw lane, and the filing run (one writer at a time, under a
  lock) carries them into the leaves.
- Built for several agents: raw lanes per agent, one writer at a time,
  reader scopes — an orchestrator reads the whole forest, any other
  agent reads the shared trees and its own tree, and a path outside
  that is refused. The connection is the reader: neither a tool
  argument nor the wording of a question can change who is reading.
- Memory is grounding data, not authority: the README states it
  outright — a caller still opens the page it was routed to, checks
  how fresh it is, and applies its own authority and safety rules.
  Memory never authorizes anything.
- No engine and no timer: the daily record, the filing run and the
  upkeep run are carried out by the owner's agent on its own schedule
  following a written routine; the package holds no background service.
  Numbers that look like secrets — account, card, identity and phone
  numbers in full — are starred in the index and in every answer.

### 3. Human-gated memory with an audit chain (EternalNight996/memory-eternal)
- Review before entry: every agent write enters
  a review queue; a human approves, rejects, rewrites or archives it,
  and only approved cards enter the library. Nothing an agent writes
  lands unreviewed.
- Deletion is a recycle bin, not an erasure: deleted cards sit for a
  default 30 days with an audit chain on every approve / reject /
  rewrite / archive, so a bad deletion and a bad approval are both
  recoverable and attributable.
- Core memory under a budget: a small set of approved core cards is
  injected into the system prompt of every session, with a count and
  character budget the owner configures. Core candidates are always
  reviewed; automatic settling only suggests, never promotes.
- Never store a secret's value: the README says it plainly — do not
  write a key or token value into a core card; store a reference to
  where the credential lives. The memory holds the pointer, never the
  secret.
- One library, many doors: the same SQLite vault serves a desktop
  plugin, an MCP server, a CLI/TUI and a web panel, so a memory written
  in one host is readable in another — but the vault itself stays one
  local file, usable offline, with the cloud as an opt-in extra that
  can be switched off.
- Recall that saves tokens and can be checked: full-text search plus
  vector recall, with each card carrying its source lines so the
  answer can be verified against where it came from.

## What this would build (HALEX-AI, patterns only)
- A verbatim palace discipline for HALEX-AI memory: wings/rooms/drawers
  with scoped search, a time-stamped knowledge graph with invalidation
  and conflict flags, per-agent diaries, hooks that recall at session
  start / prompt / post-tool and nudge a save at stop (failing open),
  layered recall under token budgets, score provenance on every hit,
  and a measured migration gate for any retrieval change — the
  palace-rs shape, in stdlib-only form, without its Rust binary, MCP
  server, ONNX embeddings, hooks installer, or Palace Server remote
  mode, and without any ported MemPalace code.
- A rule-kept forest discipline: subjects as the unit with levels by
  days covered, code-decided placement through one move tool with a
  log, one home per fact with dated references elsewhere, update
  records and verbatim archives instead of deletion, a linter with
  codes, a doctor that proves a turn arrives, reader scopes per agent
  with the connection as the reader, and memory as grounding data that
  never authorizes — the agent-memory-forest shape, in stdlib-only
  form, without its Python package, MCP server, or any vector search
  (the package registers no embedding provider and makes no outbound
  network call; HALEX-AI keeps that shape).
- A human-gated memory discipline: a review queue every write passes
  through, approve/reject/rewrite/archive with an audit chain, a
  recycle bin with a retention window, a budgeted core set injected
  into the session, and secrets held as references never values — the
  memory-eternal shape, in stdlib-only form, without its JavaScript
  server, MCP/HTTP surface, CLI/TUI, web panel, cloud mode, or any
  bearer-key handling.
- What it would NOT build: no Rust binary or MCP server, no ONNX or
  embedding provider, no hooks installer, no Palace Server or remote
  mode, no ported MemPalace code of any kind, no Python package or MCP
  server, no vector search, no JavaScript server or web panel, no cloud
  mode or bearer keys, no unattended filing/distillation/sleep pass, no
  auto-promotion of anything unreviewed, no network/wallet/signing/
  payment/API-key code.

## NOT adopted
- Any code from any of the three repos (no Rust binary, MCP server,
  hooks, installer, CLI, Python package, JavaScript server, web panel,
  or container); no install commands or code snippets reproduced in
  this proposal.
- palace-rs: the ported MemPalace code and the port headers' subject
  matter as code — the attribution gap is recorded, not repaired by
  us; the commercial Palace Server and its API-key remote mode; the
  install scripts and the model download from Hugging Face; the
  benchmark figures as fact (LongMemEval R@1/R@5/R@10, the coding-eval
  recall numbers, the embedding bake-off table, the `palace gain`
  example numbers — vendor-measured on the author's own palace and
  hardware, not independently reproduced here); the "14 stars" count
  as quality; the feedback-link and slow-search-report hints as a
  mechanism (a draft an agent mentions is not a report HALEX-AI
  sends).
- agent-memory-forest: the PyPI install and the `forest` command
  itself; the MCP server; the synthetic-forest example's invented
  dates and names as facts; the comparison against Mem0/GBrain/LLM
  Wiki/vector RAG as a verdict (docs/ not read this run); the beta
  label is recorded, not smoothed over — 1.0.0b1 is a first public
  release of version 1, and the 0.3 code beside it is evaluation-only
  per the README; any star/fork count as quality.
- memory-eternal: the DSH plugin, MCP/HTTP surface, CLI/TUI, web
  panel, and cloud mode with its bearer keys; the npm package and any
  install command; the "R@5 99.1%" / "LongMemEval-S 97.2%" figures in
  the repo description and any performance claim in docs/PERF.md (not
  read this run); the 15-host table beyond the README summary; any
  star/fork count as quality. The README's own warning is adopted as
  a rule, not a quote: never store a secret's value in memory.
- Secondary-source claims used only to find the repos, never as
  verified facts: the Agent Memory Atlas pages for palace-rs and
  agent-memory-forest; the EnterpriseDNA directory listing for
  palace-rs; the HOL plugin comparisons for memory-eternal; the
  aiwithghost Palace measurement post (its LongMemEval numbers are
  the author's own, not adopted).

## Gate notes
- LICENSEs read verbatim via the GitHub connector (MIT ×3); per-source
  NOTICE + credit added with this run.
- NOTICE.md grepped for every candidate BEFORE deep-diving (palace,
  memory-forest, memory-eternal — zero prior entries). OKF Agent Memory
  surfaced in the search results and is ALREADY gated (NOTICE.md line
  1920, gated in an earlier run) — not re-adopted, recorded as closed.
  MemPalace is already gated (NOTICE.md line 2187, 2026-11-19).
- No X read this run (X STOP status conflicts in memory — the 2026-11-25
  scheduling overhaul says lifted by Jeffrey's explicit word, the
  2026-11-26 airdrop-hunt entry says still in force); intake never posts
  to X in any case.
- Research was read-only through the GitHub connector; no install,
  download, run, or write action was taken from any README. No
  commands or code snippets are reproduced in this proposal.
- HALEX gate: stdlib-only engine, zero network/wallet/signing/payment/
  API-key code; patterns only.
