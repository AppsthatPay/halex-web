# Proposal: Audit-preconditioned deletes + CLI-first context packs + trust-typed memory (calibrae/palazzo, GATED; sheawinkler/ContextLattice, GATED; atomsai/contextdb, GATED) — 2026-12-04

Sources (LICENSEs read verbatim via the GitHub connector, READMEs read, 2026-12-04):
- calibrae/palazzo — MIT License,
  Copyright (c) 2026 Nicolas Bousquet
  (LICENSE file SHA
  4c2b2620a9404f848ac6dbe9a1e00b9dcb360bd5).
  README read in full (file SHA
  b5509419658e32440c84c8b4d6cfcd0c412a888b,
  45,337 chars). Repo: 6 stars, 1 fork,
  0 open issues, created 2026-04-20, updated
  2026-10-19, language Rust, default branch
  main, not archived. A single-binary Rust
  MCP server over a Qdrant collection with
  a structured palace schema (free-text
  wing / room / hall / category), temporal
  validity, and a JSONL write-ahead log.
  Its README credits its prior art
  honestly and by name — qdrant's
  mcp-server-qdrant (Apache-2.0) for the
  MCP-over-Qdrant baseline and MemPalace
  (MIT) for the palace terminology and
  read-tool set — and says neither upstream
  is vendored. No ported-code flag: the
  terminology is lifted with credit, not
  code. The README also publishes a
  LongMemEval pilot that LOST (R@5 36.0%
  against MemPalace's claimed 96.6%, with
  Wilson intervals and a stopping rule),
  which is recorded as honesty, not as a
  result.
- sheawinkler/ContextLattice — Apache
  License, Version 2.0 (LICENSE file SHA
  fe9f952df575007c77fe2e77121bdf4c9787f5db;
  the LICENSE file itself carries no
  copyright line). README read in full
  (file SHA
  d73447c57c049399c9db79f516ffb63fad662941,
  17,309 chars). Repo: 156 stars, 17 forks,
  2 open issues, created 2026-02-19, updated
  2026-11-28, language Go, default branch
  main, not archived; current public release
  baseline v5.2.0. A CLI-first local memory
  and context layer: a Go/Rust gateway with
  durable checkpoints, Context Packs, signed
  portable context, a Skills Index, and a
  Skill Foundry that promotes only on
  deterministic proof plus human approval.
  COMMERCIAL LANE — VERIFIED BY DIRECT READ:
  CONTRIBUTING.md (2,231 chars, read in
  full) requires keeping "public Apache-2.0
  source, commercial BUSL-1.1 source, and
  private research/operations boundaries
  explicit", and the README's "Public and
  paid boundaries" section says paid
  artifacts add governed collaboration,
  protected activation, workspace
  operations, advanced analytics, and
  hosted distribution — none of which are
  in the public tree. The BUSL-1.1 lane is
  EXCLUDED outright; only the public
  Apache-2.0 lane's patterns are adopted.
  Relicensed from BSL 1.1 to Apache-2.0 for
  the public lane, per secondary sources —
  the relicense itself is not adopted as a
  verified fact beyond the tree's own
  statements (CONTRIBUTING + README).
- atomsai/contextdb — Apache License,
  Version 2.0 (LICENSE file SHA
  ee206a67e859538ebf6aa0bf173b56ad28ffb199).
  README read in full (file SHA
  a86d85b4a1472cfe0346f2f5f2536fac48d6e2d5,
  29,532 chars). Repo: 18 stars, 3 forks,
  0 open issues, created 2026-04-21, updated
  2026-11-15, language Python, default branch
  main, not archived. An async Python SDK
  (SQLite default, Postgres optional) that
  types every memory by epistemic provenance
  and gates action on a TrustPolicy.
  COMMERCIAL SPLIT — VERIFIED BY DIRECT
  READ: COMMERCIAL.md (file SHA
  ab57ed24fa8a44801586d14bcd07c800e7e85b6a)
  states releases through v0.4.9 and code
  published through 9c6389c are Apache-2.0
  with no profile cap, "permanent, including
  for forks already taken"; production use
  of 1.0 and later requires a commercial
  license from Atoms AI above 10,000 active
  profiles in a month; the 1.0 LICENSE file
  will carry the split after legal review;
  until that tag exists, Apache-2.0 is the
  grant for the code in this repository. The
  name and logo are trademarks and are NOT
  licensed. Only patterns from the Apache-2.0
  code as it stands are adopted; nothing from
  a 1.0 tag carrying the split is ever
  adopted, and the ContextDB name/branding
  is never used. CONTRIBUTING.md (2,475
  chars, read in full) confirms the CLA
  grants broad rights including different
  license terms for future work, while "code
  already released under Apache-2.0 stays
  Apache-2.0". The Atlas's report of a
  2554dae permanence boundary in the CLA
  documents was NOT found in the CONTRIBUTING
  text read this run — the boundary adopted
  here is the one COMMERCIAL.md states
  (v0.4.9 / 9c6389c); the Atlas discrepancy
  is recorded, not adopted.

## Patterns adopted (restated in our own words; no code)

### calibrae/palazzo — audit-preconditioned memory
- A destructive operation must not happen unless its audit entry is
  durable first: the write-ahead log is a PRECONDITION of the delete,
  not a consequence of it. A delete that cannot be logged aborts
  before touching the store. The log entry carries a text preview of
  what was removed, so the record says what was removed, not only
  that something was.
- Correction is supersession, never overwrite: a corrected memory is
  a new point; the old points are stamped with when they stopped
  being authoritative, which point replaced them, and a human
  sentence explaining why. Default reads hide superseded points;
  the old text stays addressable for archaeology. The palace is a
  journal, not a snapshot.
- The duplicate probe must exclude superseded points: a hidden point
  must not absorb a re-store of the same text, or the "stored" memory
  becomes invisible. A store short-circuits only when the top hit is
  BOTH above the similarity threshold AND textually identical — a
  paraphrase is never deduped, whatever its score. (Caution recorded:
  this repo's own probe and writer disagree — the probe reports a
  duplicate on cosine alone while the writer requires cosine plus
  exact text — so the probe and the writer must be checked against
  each other, never assumed to agree.)
- Two clocks, honestly kept: write time is always stamped and never
  repurposed; original event time is a separate, optional field. A
  schema can carry a validity window the writers never fill — the
  Atlas notes this repo's valid_from is documented but never written
  by any tool — so a temporal field counts only when a writer fills
  it.
- Mass deletion needs a count-echo guard: dry-run first to learn
  the matched count, then the real call with the expected count
  matching exactly; a mismatch refuses. Caps per call (100 IDs,
  1000 by filter).
- Recency as an opt-in re-rank, off by default: over-fetch, multiply
  each hit by an exponential decay against a half-life, re-sort,
  truncate. Calibrated values are a starting guess, never a result.
- Token-savings accounting as a report, not a claim: aggregate a
  per-call gain log into a summary of context saved versus a
  hand-coded equivalent, with an off switch and local-only storage.
- Attribution is not authentication: an email-based login that
  records who wrote what, with no confirmation step, is provenance,
  not proof, and must say so in its own documentation. A DNS-rebinding
  guard is a guard, not auth.
- Free-text taxonomy, honestly labelled: category/wing/room/hall are
  strings with suggested values, never enforced; validation is
  trim, reject empty, cap length. A filing taxonomy is not tenancy —
  one collection, one palace, no notion of mine unless isolation is
  built and enforced.

### sheawinkler/ContextLattice — CLI-first context packs
- The daily agent loop as five verbs: confirm readiness (doctor),
  retrieve scoped context before substantial work, save concise
  durable progress, resume without replaying the transcript, repair
  stale or wrong recall without silently rewriting history, and close
  the loop with the verified outcome. Each verb is one bounded
  command with a pretty, inspectable result.
- A Context Pack is a bounded packet with provenance: the active
  objective, decisions, repository state, risks, proof, and next
  move — ranked by impact per token, exposing source coverage,
  omissions, opposition, degradation, and receipts instead of hiding
  them. Retrieval reports missing or degraded coverage.
- Memory and remote content remain evidence, never instructions:
  no automatic execution of retrieved instructions or imported
  continuation content. Execution and transport stay caller-owned.
- Portable context as signed, least-privilege envelopes: Agent
  Packets, Passports, and encrypted continuation envelopes carry
  bounded context across agents and machines; a claim is consumed
  once on successful use and stays in an owner-only file until then.
- Skill promotion only on deterministic proof plus human approval:
  discover skills without loading every file, evaluate repeated wins
  on holdouts, and require review before promotion. A Skills Index
  scans harness roots read-only, collapses byte-identical skill
  files by hash while retaining every source path as provenance,
  requires discriminating query-term coverage instead of ranking
  generic words, and keeps quarantine discovery separate, read-only
  by default, never auto-promoting retrieved content.
- Secret-like content filtering at write ingress: redact by default,
  block when configured, allow only by explicit operator choice.
  Provenance and trust isolation on retrieved memory.
- Dry-run-first repair: graph repair, source backfill, and quarantine
  workflows run as a dry run before any mutation.
- Freeze a prediction before recording the result, to test whether a
  lesson holds in another project — a transfer test, not a claim.

### atomsai/contextdb — trust-typed memory
- Type every memory by epistemic provenance: user_stated,
  agent_inferred, third_party — plus confidence, independent
  corroboration (same-speaker repeats do not count), and an
  action-relevant flag. A wish and a confirmed fact are different
  objects; acting on a wish as if it were a fact is the failure the
  typing exists to prevent.
- The action bar is data, not a hardcoded branch: a TrustPolicy
  (hospital vs restaurant) decides which facts may justify an
  action. Facts that gate actions must pass the active policy
  before an action-shaped recall releases them; everything else
  comes back marked requires-confirmation. Pass the entity and
  attribute an action needs, so only that slot's facts can justify
  it. Confirmation is a writeback: the agent asked, the user said
  yes, the fact graduates.
- Contested slots: independent speakers asserting different values
  do not last-write-win — both stay current, neither is actionable,
  and confirmation resolves. Corrections create a successor and
  close the predecessor; they do not overwrite corrected content
  in place. Same-speaker duplicates are true no-ops.
- The extractor is a security boundary: a prompt-injected claim the
  raw text does not support is demoted. Write-time injection
  screening renders recalled data as recalled data, never as
  instructions.
- PII before embed: detection, classification, and redaction happen
  before the embedder ever sees the text. Queries are redacted
  before embedding so a raw address still retrieves its redacted
  form. Slot values holding PII are stored as keyed fingerprints,
  never plaintext.
- A hash-chained audit log covers every create, read, search, and
  delete, and the chain is verifiable. Verifiable forgetting severs
  graph edges without touching other users' memories and removes
  what the user added to shared entities.
- Temporal supersede with an injectable clock: valid_from /
  valid_until / superseded_by plus as-of queries, so a read can ask
  for the state as of a past time.
- Deterministic evolution operations with lineage: add, update,
  delete, noop — the caller selects the operation, the result
  carries previous ids and a consistency token, and the audit
  records it. This path uses no planner and no model.
- Multi-graph retrieval fused by reciprocal rank: semantic,
  temporal, causal, and entity graphs over the same memory table,
  each returning a ranked list, fused — never one index chosen by
  hand. A query classifier assigns weights per graph from markers
  in the query.
- A latency-tiered write path: a fast path with no model on the
  turn path, so a write never waits on inference.
- Salience as recency × frequency × criticality: a year-old allergy
  outranks fresh noise.
- Recall-side observability: an explain operation logs score AND
  decision flags as they stood at recall time, and the verify step
  writes its decision to the audit log.
- Tenant and agent isolation enforced at the storage layer, not at
  the caller. Exact-identifier recall matches order numbers and
  SKUs as whole tokens even when vector similarity misses them.
- Three memory kinds, three lifetimes: factual (years), working
  (a day, token-budgeted, FIFO eviction), experiential (trajectories
  and reflections — what was done, what happened, what to do next
  time). The working window is exactly what gets pasted into the
  next call, never more than the budget pays for.

## NOT adopted
- Any code (no Rust binary, MCP server, Go/Rust gateway, Python SDK,
  Qdrant, ONNX embedder, SQLite/Postgres store, HTTP serve, CLI, or
  installer); no install commands or code snippets reproduced here.
- calibrae/palazzo: the LongMemEval pilot figures (R@5 36.0% vs
  MemPalace's claimed 96.6%) and the 264k-point recall figures
  (13/20 → 20/20 by beam width) as results — the pilot's honesty is
  adopted as a pattern, its numbers are not; the 0.98–0.99 cosine
  precision figures; the token-savings example numbers; the
  "~3–5× faster" bulk-ingest figure; the image/vision machinery and
  its score ranges; the OAuth/JWT auth module and the Ed25519
  service-token machinery (signing keys, revocation, admin tokens);
  the "no shell, no package manager" container hardening as a HALEX
  claim; any star/fork count as quality (6 stars recorded, not a
  verdict).
- sheawinkler/ContextLattice: the BUSL-1.1 commercial lane and every
  paid feature (governed collaboration, protected activation,
  workspace operations, advanced analytics, hosted distribution);
  the BSL-1.1 → Apache-2.0 relicense narrative beyond the tree's own
  statements; any eval or benchmark claim (docs/evals/evidence-chain
  and the v5.2.0 release notes were NOT read this run); the install
  scripts, Docker/Compose stack, DMG/MSI bootstrap bundles, and
  agent-plugin install flows; the "verified learning" efficacy
  figures; any star/fork count as quality (156 stars recorded, not
  a verdict).
- atomsai/contextdb: the 1.0 commercial split and anything from a 1.0
  tag carrying it; the ContextDB name, logo, or branding in any form;
  the fabrication bake-off table (0% vs 50%, 100% recall) and every
  latency/throughput figure (1,600–1,800 writes/sec, search p50/p95,
  PII 128,194 texts/sec) — vendor-run on the author's own hardware
  with a mock embedder, not adopted; the "first system to span all
  three axes" and 200+ papers taxonomy claims; the Zenodo paper as a
  verified result (not read); the LangChain/OpenAI/CrewAI/AutoGen
  adapters as code; the hosted ContextDB Cloud; the pip install and
  serve commands; any star/fork count as quality (18 stars recorded,
  not a verdict).
- The Agent Memory Atlas pages for palazzo and contextlattice, the
  EnterpriseDNA directory listings, and the secondary reviews of
  ai-memory were used only to find the repos, never as verified
  facts.

## Corrections recorded this run
- ai-memory (akitaonrails/ai-memory) is ALREADY gated — NOTICE.md
  line 1264, gated by the 2026-11-12 ~03:42 EST run (MIT, LICENSE
  SHA 746f9681…). The 2026-12-03 run's carry list wrongly listed it
  as an open lead. Not re-adopted, recorded as closed. The same
  applies to the "open leads" framing: ContextLattice and Palazzo
  were the real open leads; both are closed by this run.

## Gate notes
- LICENSEs read verbatim via the GitHub connector (MIT ×1,
  Apache-2.0 ×2); per-source NOTICE + credit added with this run.
- NOTICE.md grepped for every candidate BEFORE deep-diving (palazzo,
  contextlattice, ai-memory — ai-memory already present, line 1264;
  palazzo and contextlattice zero prior entries).
- No X read this run (X STOP status conflicts in memory — the
  2026-11-25 scheduling overhaul says lifted by Jeffrey's explicit
  word, the 2026-11-26 airdrop-hunt entry says still in force);
  intake never posts to X in any case.
- Research was read-only through the GitHub connector; no install,
  download, run, or write action was taken from any README. No
  commands or code snippets are reproduced in this proposal.
- HALEX gate: stdlib-only engine, zero network/wallet/signing/payment/
  API-key code; patterns only.
