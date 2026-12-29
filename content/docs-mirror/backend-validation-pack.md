# Cross-Backend Validation Pack

This document describes the reusable persistent-backend validation pack for
time-aware GC reclamation.

## Location

- `service/api/tests/support/time-aware-backend-pack.ts`

The pack is a test-support module (not production runtime code) that runs a
single deterministic scenario against any canonical `GraphStore` + CAS
`ArtifactStore` implementation.

## What it validates

The scenario covers:

1. time-aware commit/manifest/retention-root creation with a protected blob,
   plus a workspace with past `expires_at` explicitly transitioned to terminal
   `expired` (must not block GC and must persist its v1→v2 history)
2. an unreferenced candidate blob node
3. a GC job bound to a policy-package approval rule (`pack-quorum-policy/v1`,
   resolved through the injected policy-package resolver) snapshotting
   `reclamation_approval_required=true`, `reclamation_approval_quorum=2`,
   `reclamation_approval_policy_version`, `reclamation_approval_policy_sha256`,
   `reclamation_approval_require_signatures=true`, and sorted
   `reclamation_approval_allowed_key_refs`
4. deterministic preview candidates, protected-blob exclusion, approval-mode
   posture (including signature requirement, allowlist, and policy snapshot),
   plan digest, and expired-workspace non-blocking
5. distinct-approver signed approval quorum: each approval carries an Ed25519
   detached signature verified by the injected key resolver; first approval
   leaves the gate unsatisfied and blocks reclaim; second distinct approval
   satisfies it; preview exposes verified signature evidence; exact per-approver
   replay is idempotent
6. guarded physical deletion: candidate blob bytes are removed, protected bytes
   remain digest-verified, and the job becomes terminal `reclaimed`
7. immutable execution, reclamation, and approval history reads
8. optional reopen: a fresh core over a reopened adapter must read the same
   job status, histories, retention root, manifest, expired workspace/history,
   persisted signed approval evidence (still verifying cryptographically; the
   reclaimed plan digest naturally makes prior approvals stale), and
   byte-retention state

## Backends exercised

- **In-memory baseline** — `service/api/tests/unit/time-aware-backend-pack.test.ts`
- **JSON-file graph + reopen** — same test file; state file is reopened through
  a fresh `JsonFileGraphStore`
- **D1 graph lane via file-backed SQLite + reopen** — same test file; the
  D1-shaped `D1ClientLike` seam runs real SQLite SQL through `D1GraphStore`
- **Serialized write-gate composition** — same test file; the pack runs through
  `GraphWriteGate` (in-process baseline), plus
  `service/api/tests/unit/sql-graph-write-lease.test.ts` covers the opt-in
  SQL/SQLite-backed distributed lease across independent connections and the
  API `WRITE_GATE_LEASE_ENABLED` wiring (including fail-closed timeout while a
  lease is held externally); the Cloudflare API Worker test exercises the same
  lease path over the real D1 binding (`wrangler.api.toml` enables it)
- **Live SPARQL** — `service/api/tests/e2e/api-sparql-live.test.ts` (the
  `service/api e2e (live SPARQL against Fuseki)` CI job) runs the same pack
  directly over `SparqlGraphStore` against Fuseki and clears the dataset before
  and after

## Running

```bash
# always-on in-memory, JSON-file, D1/SQLite, and write-gate pack tests
cd service/api
npm test -- tests/unit/time-aware-backend-pack.test.ts

# live SPARQL pack (requires a reachable Fuseki dataset)
ENABLE_LIVE_SPARQL_E2E=1 \
REGISTRY_SPARQL_QUERY_URL=http://localhost:3030/registry/sparql \
REGISTRY_SPARQL_UPDATE_URL=http://localhost:3030/registry/update \
REGISTRY_SPARQL_USERNAME=admin \
REGISTRY_SPARQL_PASSWORD=admin \
npm run test:live-sparql
```

## Boundaries

- The pack assumes an isolated/empty graph store for its fixture IDs; the live
  SPARQL test clears the shared dataset around its run.
- The D1 test verifies `D1GraphStore` SQL semantics through a real SQLite engine
  and the shared `D1ClientLike` seam; it does not replace the Cloudflare
  workerd binding tests under `platform/cloudflare/tests/`.
- The JSON-file and D1 runs verify persistence across a reopened adapter
  instance; the in-memory check is a baseline only.
- The pack is a conformance scenario, not a load/performance benchmark or a
  substitute for the focused unit/API suites.
