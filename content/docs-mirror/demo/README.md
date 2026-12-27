# Recorded Signet demo

Files:

- `signet-demo.mp4` — 92-second captioned walkthrough, 1280×720 (H.264).
- `signet-demo.gif` — inline preview GIF (960px wide, 8 fps), used by the
  documentation website.

## What the recording covers

Terminal act (operator shell against a fresh `scripts/demo-local.sh demo`):

1. `scripts/demo-local.sh status` — api, mcp, and webapp health.
2. Register an authored W3C SHACL Turtle policy (`demo-shacl/v1`).
3. A draft missing the required description is rejected by that policy.
4. Inspect the machine-readable validation report (`validator: shacl-v1`,
   engine identity, Turtle policy layer).
5. Register the next immutable ontology package (`demo-ontology/v2`,
   superseding `v1`).
6. Declare `demo-ontology/v2` operator-current; the accepted declaration
   auto-creates a deterministic planned ontology-impact revalidation job.
7. Drain current-head planned automatic jobs (`POST
   /v1/revalidation-jobs/drain-planned-ontology-impact`): the job completes
   and revalidates the drifted certified baseline skill (`candidate_count: 1`,
   `passed_count: 1`).
8. `registry-operator verify publication` re-derives the publication digest
   and checks the recorded signatures/artifacts locally.

Browser act (knowledge-manager webapp + management API):

1. Sign in (local API-key session; Okta OIDC path is unchanged in production).
2. Dashboard tiles — agents, skills, pending reviews, recertification, and the
   attention inbox.
3. Skills catalog and skill detail (overview, versions, artifacts, gate hints).
4. Graph explorer.
5. Agents and linked skills.
6. Ontology governance — operator-current declarations, deterministic drift
   (`demo-ontology/v1` → current `v2`), and exact-evidence impact queue.
7. Automatic revalidation job detail — completed job, source declaration
   provenance, candidate counts, and execution evidence.
8. Policy and ontology packages with normalized gates and lineage.
9. Transparency — seeded witness network, checkpoints, gossip provenance,
   coverage, and governance-log anchoring.
10. Append-only governance Merkle log (state, inclusion proof, replay).
11. Verified artifact bytes (local `Content-Digest` verification and preview).
12. Swagger UI for the OpenAPI 3.1 management plane.

## Regenerating

The recorder prepares a hidden baseline fixture (a certified skill bound to
`demo-ontology/v1`) so the automatic job has a real drifted candidate, then
runs the visible terminal commands and records the browser walkthrough.

```bash
# from the repository root, with dependencies installed
npx --prefix service/webapp/knowledge-manager playwright install chromium

scripts/demo-local.sh demo
# use the api_token printed by the demo seed
cd service/webapp/knowledge-manager
DEMO_API_TOKEN=<agk_…> npm run demo:video

# raw WebM lands under data/demo-video/; encode MP4 + preview GIF:
RAW=$(ls data/demo-video/page@*.webm | head -1)
ffmpeg -y -i "$RAW" -c:v libx264 -pix_fmt yuv420p -crf 23 -preset medium \
  -movflags +faststart ../../../docs/demo/signet-demo.mp4
ffmpeg -y -i ../../../docs/demo/signet-demo.mp4 \
  -vf "fps=8,scale=960:-1:flags=lanczos,palettegen=stats_mode=diff" /tmp/palette.png
ffmpeg -y -i ../../../docs/demo/signet-demo.mp4 -i /tmp/palette.png \
  -lavfi "fps=8,scale=960:-1:flags=lanczos [x]; [x][1:v] paletteuse=dither=bayer:bayer_scale=5" \
  ../../../docs/demo/signet-demo.gif
```

Set `DEBUG_VIDEO=1` to also write per-page screenshots into `data/demo-video/`
and `VIDEO_DIR=<dir>` to override the raw-video directory. Start from a fresh
`scripts/demo-local.sh demo` state because the recorder registers packages and
declarations that must be newly created for a clean `created: true` run.

After refreshing these assets, update the `signet-trust` documentation site
snapshot too (see the root `AGENTS.md` sync rule).
