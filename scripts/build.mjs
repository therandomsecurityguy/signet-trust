#!/usr/bin/env node
// Static site builder for signet-trust.com.
// Handcrafted pages + rendered Signet docs -> dist/ for Cloudflare Pages.

import { mkdirSync, rmSync, writeFileSync, copyFileSync, existsSync } from "node:fs";
import { join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { SITE, nav, footer, head, sealMark, kicker, terminal } from "./lib.mjs";
import { DOCS, DOC_GROUPS, renderDoc, GITHUB } from "./docs.mjs";

const ROOT = resolve(fileURLToPath(import.meta.url), "..", "..");
const DIST = join(ROOT, "dist");
const MIRROR = join(ROOT, "content", "docs-mirror");
const STYLES = join(ROOT, "styles", "site.css");

/* ------------------------------------------------------------------ */
/* Shared fragments                                                    */
/* ------------------------------------------------------------------ */

const SCRIPT = `<script>
document.addEventListener("DOMContentLoaded", function () {
  var t = document.querySelector(".nav-toggle");
  var n = document.querySelector(".site-nav");
  if (t && n) t.addEventListener("click", function () {
    var open = n.classList.toggle("open");
    t.setAttribute("aria-expanded", open ? "true" : "false");
  });

  var stars = document.querySelector("[data-github-stars]");
  if (!stars) return;
  var repo = stars.getAttribute("data-repo");
  if (!repo) return;
  var cacheKey = "signet:gh-stars:" + repo;
  var maxAge = 6 * 60 * 60 * 1000;

  function renderStars(count) {
    if (typeof count !== "number" || !isFinite(count)) return;
    var label = count >= 1000
      ? (count >= 10000 ? Math.round(count / 1000) : Math.round(count / 100) / 10) + "k"
      : String(count);
    var countEl = stars.querySelector(".nav-github-count");
    if (countEl) countEl.textContent = label;
    stars.title = count.toLocaleString("en-US") + " GitHub stars";
    stars.hidden = false;
  }

  var cached = null;
  try {
    cached = JSON.parse(localStorage.getItem(cacheKey) || "null");
  } catch (e) {}
  if (cached && typeof cached.count === "number") {
    renderStars(cached.count);
    if (cached.at && Date.now() - cached.at < maxAge) return;
  }

  fetch("https://api.github.com/repos/" + repo, {
    headers: { Accept: "application/vnd.github+json" }
  })
    .then(function (r) { return r.ok ? r.json() : null; })
    .then(function (data) {
      if (!data || typeof data.stargazers_count !== "number") return;
      renderStars(data.stargazers_count);
      try {
        localStorage.setItem(cacheKey, JSON.stringify({ count: data.stargazers_count, at: Date.now() }));
      } catch (e) {}
    })
    .catch(function () {});
});
</script>`;

function withScript(html) {
  return html.replace("</body>", `${SCRIPT}\n</body>`);
}

/* ------------------------------------------------------------------ */
/* Home                                                                */
/* ------------------------------------------------------------------ */

function heroSection() {
  return `<section class="hero">
  <div class="shell">
    <div class="cert">
      <div class="cert-inner">
        <div class="cert-head">
          <span>Registry of governed artifacts</span>
          <span class="cert-wax">Open source · BSD-3-Clause</span>
          <span>signet-trust.com</span>
        </div>
        <div class="cert-grid">
          <div>
            <h1>The <em>seal of approval</em> for agents and skills.</h1>
            <p class="lede">Signet governs meaning, release state, and evidence. Every trusted publication of an agent or skill is cryptographically signed, transparency-logged, and replayable. Loadable by humans and AI agents alike.</p>
            <div class="hero-ctas">
              <a class="btn btn-primary" href="/docs/local-demo/">Get started</a>
              <a class="btn btn-outline-dark" href="/download/">Download</a>
            </div>
            <p class="spec-strip">
              <b>SHA-256</b> · <b>RFC 8785</b> (JCS) · <b>RDFC-1.0</b> · <b>RFC 6962</b> ·
              <b>ML-DSA-65</b> (FIPS 204) · <b>PROV-O</b> · <b>W3C SHACL</b> · <b>C2SP tlog-tiles</b> · <b>MCP</b>
            </p>
          </div>
          <div class="hero-seal" aria-hidden="true">${sealMark({})}</div>
        </div>
      </div>
    </div>
  </div>
</section>`;
}

function trustSection() {
  const rows = [
    {
      n: "01",
      t: "Durable identity, immutable releases",
      d: "Logical AGENT and SKILL identities stay stable while every AGENT_VERSION and SKILL_VERSION snapshot is immutable, with a real lifecycle: draft → validated → published → certified, plus deprecated, revoked, archived, and rejected.",
      href: "/docs/registry-model/",
      l: "The registry model",
    },
    {
      n: "02",
      t: "Layered validation, not a single approval",
      d: "W3C SHACL graph-shape and policy validation, dual-ontology checks, advisory LLM analysis, and human review; each stage emits machine-readable evidence instead of a rubber stamp.",
      href: "/docs/governance-model/",
      l: "Governance model",
    },
    {
      n: "03",
      t: "Cryptographic trust",
      d: "Publication envelopes canonicalized as JSON (RFC 8785) and RDF (RDFC-1.0), signed with detached operational and semantic signatures, verified against trusted keys, with native ML-DSA-65 post-quantum support.",
      href: "/docs/supply-chain-model/",
      l: "Supply-chain model",
    },
    {
      n: "04",
      t: "Transparency-logged governance",
      d: "Every lifecycle operation lands in an append-only Merkle log with inclusion proofs and verifier replay, anchored to a Tessera-backed transparency log with checkpoints, witnesses, quorum, and gossip.",
      href: "/docs/tessera/",
      l: "Transparency log",
    },
    {
      n: "05",
      t: "Replayable provenance",
      d: "PROV-O links every snapshot to the activities, agents, policies, ontologies, and evidence that produced it, exportable as canonical RDF with detached provenance signatures.",
      href: "/docs/registry-model/",
      l: "Provenance in the model",
    },
    {
      n: "06",
      t: "Verify before you trust",
      d: "Verify-then-load consumer helpers, TUF-style root/targets metadata with threshold roles, WORM artifact storage, signed webhooks, and an operator CLI that re-hashes and re-verifies everything locally.",
      href: "/docs/beta-trustability/",
      l: "Trust posture",
    },
  ];
  const html = rows
    .map(
      (r) => `<a class="ledger-row" href="${r.href}">
    <span class="ledger-num">${r.n}</span>
    <span class="ledger-title">${r.t}</span>
    <span class="ledger-desc">${r.d}<span class="ledger-link">${r.l}</span></span>
  </a>`
    )
    .join("");
  return `<section class="section">
  <div class="shell">
    <div class="section-head">
      <p class="kicker">What a governed publication carries</p>
      <h2>Trust is evidence, not opinion.</h2>
      <p class="sub">Useful agent files, skills, and process knowledge proliferate faster than governance. Signet gives humans and agents one governed source of truth for discovery, loading, provenance, lifecycle, and certification.</p>
    </div>
    <div class="ledger">${html}</div>
  </div>
</section>`;
}

function flowSection() {
  const steps = [
    ["01", "discover"],
    ["02", "inspect"],
    ["03", "load"],
    ["04", "trust"],
    ["05", "use"],
    ["06", "certify"],
    ["07", "recertify"],
  ];
  const line = steps
    .map(
      ([n, s]) =>
        `<span class="step${s === "trust" ? " step-trust" : ""}"><span class="num">${n}</span><span class="label">${s}</span></span>`
    )
    .join("");
  return `<section class="section-tight" style="padding-top:0">
  <div class="shell">
    <hr class="doc-rule">
    <div class="section-head" style="margin-bottom:34px">
      <p class="kicker">The happy path</p>
      <h2>One governed path from discovery to certification.</h2>
    </div>
    <div class="steps">${line}</div>
    <div class="lifecycle-note">
      <span>Each step produces evidence the next one can check. Recertification expires, revalidates, and can be scheduled, so trust decays deliberately instead of silently.</span>
      <a href="/docs/governance-model/">The governance model</a>
    </div>
  </div>
</section>`;
}

function quickstartSection() {
  const term = terminal({
    title: "Plate I · bring the registry up",
    lines: [
      "# requires Node.js 24+",
      "for d in service/api service/mcp service/webapp/knowledge-manager client/registry-cli; do",
      "  (cd \"$d\" && npm ci)",
      "done",
      "",
      "scripts/demo-local.sh demo",
      "",
      "# registry is up: API :3100 · MCP :3000 · web console :3200",
      "curl -s http://localhost:3100/healthz",
    ],
  });
  return `<section class="section">
  <div class="shell">
    <div class="section-head">
      <p class="kicker">Get started</p>
      <h2>A governed registry, running locally in minutes.</h2>
      <p class="sub">The demo boots the management API, the AI-facing MCP gateway, and the web console against local SQLite, JSON-file graph, and filesystem CAS backends, then seeds a demo pack: one agent and two published skills validated through W3C SHACL.</p>
    </div>
    ${term}
    <p class="plate-caption">
      <span class="plate-no">Plate I</span>
      <span>
        <a href="/docs/local-demo/">Full local demo walkthrough</a> ·
        <a href="/docs/recommended-demo-path/">the demo walkthrough</a> ·
        <a href="${GITHUB}/blob/main/DEMO.md">recorded demo story</a>
      </span>
    </p>
  </div>
</section>`;
}

function demoSection() {
  return `<section class="section" style="padding-top:0">
  <div class="shell">
    <div class="section-head">
      <p class="kicker">See it run</p>
      <h2>From SHACL policy to ontology-impact revalidation.</h2>
      <p class="sub">The 92-second recorded walkthrough drives the operator shell through policy registration, a rejected draft, the machine-readable SHACL report, an operator-current ontology declaration that auto-creates a planned revalidation job, its bounded drain against a drifted certified skill, and <code>registry-operator verify publication</code>. Then it tours the web console: dashboard, skills, graph, agents, ontology governance, revalidation job detail, packages, transparency, governance log, verified artifact bytes, and Swagger.</p>
    </div>
    <figure class="exhibit">
      <div class="exhibit-inner">
        <div class="exhibit-bar">
          <span class="exhibit-url">signet knowledge-manager · localhost:3200</span>
        </div>
        <img src="/docs-demo/signet-demo.gif" alt="Recorded Signet demo: SHACL policy registration, rejected draft, ontology-current auto job drain, verified publication, and the web console" loading="lazy">
      </div>
    </figure>
    <p class="plate-caption">
      <span class="plate-no">Exhibit A</span>
      <span>Full video: <a href="${GITHUB}/blob/main/docs/demo/signet-demo.mp4">signet-demo.mp4</a> · <a href="${GITHUB}/blob/main/docs/demo/README.md">chapters + regeneration</a> · <a href="/docs/recommended-demo-path/">run it yourself</a></span>
    </p>
  </div>
</section>`;
}

function archSection() {
  return `<section class="section section-dark">
  <div class="shell">
    <div class="section-head">
      <p class="kicker">How it works</p>
      <h2>Three canonical planes, one governance core.</h2>
      <p class="sub">Humans drive the management API, agents read through MCP, and every write lands in the same canonical core with its graph store, content-addressed artifact store, and optional transparency sidecars.</p>
    </div>
    <div class="arch">
      <div class="arch-row two">
        <a class="arch-box arch-link" href="/docs/api-reference/">
          <div class="arch-name">service/api · management plane :3100</div>
          <div class="arch-sub">Humans, webapps, and CI/CD</div>
        </a>
        <a class="arch-box arch-link" href="/docs/mcp-onboarding/">
          <div class="arch-name">service/mcp · AI read plane :3000</div>
          <div class="arch-sub">Agents, SDKs, CLI: read-only, no writes</div>
        </a>
      </div>
      <div class="arch-connector">↓</div>
      <div class="arch-row">
        <div class="arch-box core">
          <div class="arch-name">service/registry · canonical governance core</div>
          <div class="arch-sub">Lifecycle, policy gates, evidence, signatures, provenance</div>
        </div>
      </div>
      <div class="arch-connector">↓</div>
      <div class="arch-row three">
        <div class="arch-box">
          <div class="arch-name">Graph store</div>
          <div class="arch-sub">JSON-file · Fuseki · D1</div>
        </div>
        <div class="arch-box">
          <div class="arch-name">Artifact store</div>
          <div class="arch-sub">filesystem · S3 · R2, WORM-capable</div>
        </div>
        <div class="arch-box">
          <div class="arch-name">Optional sidecars</div>
          <div class="arch-sub">Tessera transparency · SHACL-AF runtime</div>
        </div>
      </div>
      <p class="arch-caption">Typed SDKs for TypeScript and Python, an operator CLI, and a Cloudflare-native Worker + D1 lane. <a href="/docs/service-map/">Full service map →</a></p>
    </div>
  </div>
</section>`;
}

function examplesTeaserSection() {
  const rows = [
    {
      n: "01",
      t: "Run the full demo",
      d: "Boot the whole registry locally and seed a governed demo pack, no cloud account required.",
      href: "/examples/#run-the-full-demo",
    },
    {
      n: "02",
      t: "Verify a publication",
      d: "Recompute canonical digests, check detached signatures, and require ML-DSA-65 coverage, all client-side; exits non-zero on failure.",
      href: "/examples/#verify-before-you-trust",
    },
    {
      n: "03",
      t: "Transparency proofs",
      d: "Seed a witness quorum, observe gossip, and replay inclusion proofs against the append-only governance log.",
      href: "/examples/#transparency-proofs",
    },
    {
      n: "04",
      t: "Gate publications with SHACL policy",
      d: "Register a post-quantum gate that blocks certification without a verified ML-DSA-65 signature.",
      href: "/examples/#policy-gates",
    },
    {
      n: "05",
      t: "Declare ontology currency and revalidate impact",
      d: "Inspect current declarations, drift, and impact, then drain auto-created ontology-impact revalidation jobs.",
      href: "/examples/#ontology-governance-revalidation",
    },
  ];
  const html = rows
    .map(
      (r) => `<li><a href="${r.href}">
    <span class="n">${r.n}</span>
    <span class="t">${r.t}</span>
    <span class="d">${r.d}</span>
  </a></li>`
    )
    .join("");
  return `<section class="section-tight">
  <div class="shell">
    <div class="section-head">
      <p class="kicker">Examples</p>
      <h2>Proof over promises.</h2>
      <p class="sub">Every example is a command you can run against a real registry, ending in something checkable: a verdict, a proof, a digest, a non-zero exit code.</p>
    </div>
    <ul class="doc-list">${html}</ul>
    <p class="plate-caption" style="margin-top:20px">
      <span class="plate-no">Index</span>
      <a href="/examples/">All examples</a>
    </p>
  </div>
</section>`;
}

function buildHome() {
  const content =
    heroSection() +
    trustSection() +
    flowSection() +
    archSection() +
    quickstartSection() +
    demoSection() +
    examplesTeaserSection();
  return withScript(
    pageShell({
      title: "Signet: the seal of approval for agents and skills",
      description: SITE.description,
      path: "/",
      active: "",
      darkNav: true,
      content,
    })
  );
}

/* ------------------------------------------------------------------ */
/* Examples page                                                       */
/* ------------------------------------------------------------------ */

function exampleBlock({ id, n, t, d, code, lang, more, moreHref }) {
  return `<div class="example-block" id="${id}">
  <h3><span class="plate-no">${n}</span>${t}</h3>
  <p>${d}</p>
  <pre><code class="language-${lang}">${code}</code></pre>
  <a class="more" href="${moreHref}">${more}</a>
</div>`;
}

function buildExamples() {
  const blocks = [
    exampleBlock({
      id: "run-the-full-demo",
      n: "01",
      t: "Run the full demo",
      d: "Bring the entire registry up on your machine: management API, MCP gateway, and web console against local backends, then seed one agent and two published skills validated through W3C SHACL.",
      lang: "bash",
      code: `git clone https://github.com/therandomsecurityguy/signet
cd signet

for d in service/api service/mcp service/webapp/knowledge-manager client/registry-cli; do
  (cd "$d" && npm ci)
done

scripts/demo-local.sh demo

# check the three surfaces
curl -s http://localhost:3100/healthz   # management API
curl -s http://localhost:3000/healthz   # MCP gateway
curl -s http://localhost:3200/healthz   # web console`,
      more: "Local demo walkthrough",
      moreHref: "/docs/local-demo/",
    }),
    exampleBlock({
      id: "verify-before-you-trust",
      n: "02",
      t: "Verify before you trust",
      d: "The operator CLI re-verifies publications locally: canonical digest recomputation over the frozen envelope, detached-signature checks against trusted keys fetched from the registry, and post-quantum coverage reporting. --strict makes failure exit non-zero.",
      lang: "bash",
      code: `# server verdicts + client-side checks (canonical digest, signatures)
registry-operator verify publication --skill tame-llama --version 1 --strict

# re-verify the PROV-O provenance trail and its detached signatures
registry-operator verify provenance --skill tame-llama --version 1

# reproduce validated-report signature verdicts locally
registry-operator verify report-signatures --skill tame-llama --version 1

# download artifact bytes and re-hash them
registry-operator verify artifact --sha256 <hex>`,
      more: "Trust posture and the certification recipe",
      moreHref: "/docs/beta-trustability/",
    }),
    exampleBlock({
      id: "policy-gates",
      n: "03",
      t: "Gate publications with SHACL policy",
      d: "Policy packages are authored as W3C SHACL Turtle and registered as publish/certify gates. The recommended pqc-required template blocks certification unless a verified ML-DSA-65 (FIPS 204) detached signature from a trusted key is attached; keyless Fulcio signatures don't satisfy it.",
      lang: "turtle",
      code: `# register the post-quantum gate (docs/policy-templates/pqc-required.ttl)
POST /v1/policy-packages
{
  "policy_version": "policy/pqc-required/v1",
  "author": "<you>",
  "shapes_format": "shacl-turtle",
  "shapes": "<contents of pqc-required.ttl>",
  "require_pqc_signature": true
}`,
      more: "Policy template library",
      moreHref: "/docs/policy-templates/",
    }),
    exampleBlock({
      id: "ontology-governance-revalidation",
      n: "04",
      t: "Ontology currency and automatic impact revalidation",
      d: "Accepted current-head ontology declarations create or confirm a deterministic planned non-destructive ontology-impact revalidation job for that kind. The bounded drain executes only current-head automatic revalidate jobs, skips stale/cleared/recertify/concurrent-conflict jobs, fails closed on invalid current posture, and requires full configured namespace span under namespace enforcement.",
      lang: "bash",
      code: `# declare the operator-current ontology (replaces <previous-sha-or-null>)
POST /v1/ontology-current
{
  "declaration_id": "skill-area-v2-current",
  "ontology_kind": "skill_area",
  "expected_current_declaration_sha256": "<previous-sha-or-null>",
  "rationale": "Advance the operator-current skill-area ontology",
  "action": "declare",
  "ontology_version": "<ontology-version>"
}
# response includes auto_revalidation_job (planned, mode=revalidate)

# drain bounded current-head automatic jobs (revalidation:write)
POST /v1/revalidation-jobs/drain-planned-ontology-impact
{ "author": "on-call", "limit": 25 }
# -> completed_count / failed_count / skipped_count + per-job outcomes

# human read surfaces: /ontology-governance and /revalidation in the webapp`,
      more: "API reference: ontology current and revalidation",
      moreHref: "/docs/api-reference/",
    }),
    exampleBlock({
      id: "transparency-proofs",
      n: "05",
      t: "Transparency proofs",
      d: "Every lifecycle operation emits a canonical event into an append-only Merkle log, anchored to a Tessera-backed transparency log. The committed sample graph models two witnesses, gossip, and a conflicting checkpoint observation.",
      lang: "bash",
      code: `cd client/registry-cli

# inspect the sample without running the stack
npm run dev -- seed transparency-sample --spec examples/transparency/sample-graph.spec.json --dry-run

# seed it through the real operator path and print the human proof report
npm run dev -- seed transparency-sample --api-token "<api-token>" \\
  --spec examples/transparency/sample-graph.spec.json --human-proof-report`,
      more: "Transparency log: Tessera",
      moreHref: "/docs/tessera/",
    }),
    exampleBlock({
      id: "offline-tuf",
      n: "06",
      t: "Offline TUF-style root verification",
      d: "Opt-in root/targets metadata with threshold roles (PQC-required thresholds by default) can be verified fully offline against a pinned root, with snapshot/timestamp chains, mirrors, and bounded delegations.",
      lang: "bash",
      code: `registry-operator verify tuf-root --root root.json --sha256 <root-hex>

registry-operator verify tuf-snapshot --root root.json --root-sha256 <hex> \\
  --snapshot snapshot.json --targets targets.json

# classical-only verification is opt-in: --allow-classical`,
      more: "TUF-style metadata",
      moreHref: "/docs/tuf-metadata/",
    }),
    exampleBlock({
      id: "agent-mcp",
      n: "07",
      t: "Onboard an agent through MCP",
      d: "The MCP gateway is a thin, read-only adapter exposing registry.* tools and native resources. Agents discover skills, inspect evidence, and load verified artifacts; the demo even emits a ready-made Cursor config.",
      lang: "bash",
      code: `# the local demo writes a Cursor MCP config block and scripted prompts
scripts/demo-local.sh demo

# point any MCP client at:
http://localhost:3000

# read surfaces: discovery, version history, trust posture,
# attention inbox, governance event feed, bounded graph reads`,
      more: "MCP onboarding",
      moreHref: "/docs/mcp-onboarding/",
    }),
  ];

  const content = `<section class="docs-hero">
  <div class="shell">
    ${kicker("Examples")}
    <h1>Proof over promises.</h1>
    <p class="sub">Each walkthrough ends in something checkable: a verdict, a proof, a digest, a non-zero exit code. Run them against a local registry first, then against yours.</p>
  </div>
</section>
<section class="doc-index">
  <div class="shell examples-list">
  ${blocks.join("\n")}
  </div>
</section>`;

  return withScript(
    pageShell({
      title: "Examples · Signet",
      description:
        "Hands-on Signet examples: run the demo, verify publications, gate with SHACL policy, declare ontology currency and drain impact jobs, replay transparency proofs, verify TUF metadata offline, and onboard agents via MCP.",
      path: "/examples/",
      active: "/examples/",
      content,
    })
  );
}

/* ------------------------------------------------------------------ */
/* Download page                                                       */
/* ------------------------------------------------------------------ */

function buildDownload() {
  const content = `<section class="docs-hero">
  <div class="shell">
    ${kicker("Download")}
    <h1>Get Signet.</h1>
    <p class="sub">Release-tagged, immutable, digest-pinned artifacts only: container images signed keyless with cosign, build-provenance attestations, and SPDX SBOMs. Verify before you pin.</p>
  </div>
</section>

<section class="doc-index">
  <div class="shell">

    <div class="dl-table">
    <div class="dl-row">
      <span class="dl-kind">Source</span>
      <div class="dl-main">
        <h3>GitHub</h3>
        <p>Clone the repository and run the local demo with Node.js 24+. No cloud account, no static credentials.</p>
        <code>git clone https://github.com/therandomsecurityguy/signet</code>
        <div class="dl-links">
          <a href="${GITHUB}" rel="noopener">Repository</a>
          <a href="${GITHUB}/releases" rel="noopener">Releases</a>
        </div>
      </div>
    </div>

    <div class="dl-row">
      <span class="dl-kind">Containers</span>
      <div class="dl-main">
        <h3>GHCR images</h3>
        <p>Release workflow publishes immutable, digest-pinned images for api, mcp, webapp, and the tessera-sidecar.</p>
        <code>ghcr.io/therandomsecurityguy/signet/{api,mcp,webapp,tessera-sidecar}</code>
        <div class="dl-links">
          <a href="${GITHUB}/pkgs/container%2Fsignet" rel="noopener">Packages</a>
          <a href="/docs/runbooks/deploy/">Deploy runbook</a>
        </div>
      </div>
    </div>

    <div class="dl-row">
      <span class="dl-kind">Kubernetes</span>
      <div class="dl-main">
        <h3>Helm chart</h3>
        <p>The <code style="font-size:12px">charts/signet</code> chart ships with every release, alongside Terraform modules for the AWS/EKS path.</p>
        <code>helm install signet charts/signet</code>
        <div class="dl-links">
          <a href="${GITHUB}/tree/main/charts/signet" rel="noopener">Chart source</a>
          <a href="/docs/runbooks/deploy/">Deploy runbook</a>
        </div>
      </div>
    </div>

    <div class="dl-row">
      <span class="dl-kind">Clients</span>
      <div class="dl-main">
        <h3>SDKs &amp; CLI</h3>
        <p>Typed read-first SDKs and the registry-operator CLI, published through a staged npm run with maintainer approval.</p>
        <code>npm install @signet-registry/sdk @signet-registry/operator</code>
        <div class="dl-links">
          <a href="${GITHUB}/tree/main/client/registry-sdk" rel="noopener">TypeScript SDK</a>
          <a href="${GITHUB}/tree/main/client/registry-sdk-py" rel="noopener">Python SDK</a>
          <a href="${GITHUB}/tree/main/client/registry-cli" rel="noopener">Operator CLI</a>
          <a href="/docs/runbooks/npm-release/">Release runbook</a>
        </div>
      </div>
    </div>
    </div>

  </div>
</section>

<section class="section">
  <div class="shell">
    <div class="section-head">
      <p class="kicker">Verify the release</p>
      <h2>Trust, but verify. Starting with us.</h2>
      <p class="sub">Every release is signed keyless (cosign) with build-provenance attestations and SPDX SBOMs. Verify signatures before pinning or applying a release.</p>
    </div>
    ${terminal({
      title: "Plate II · verify a release",
      lines: [
        "# from the signet repository",
        "scripts/verify-release-signatures.sh <tag>",
        "",
        "# provenance and SBOM attestations",
        "gh attestation verify oci://ghcr.io/therandomsecurityguy/signet/api@sha256:...",
      ],
    })}
    <p class="plate-caption">
      <span class="plate-no">Plate II</span>
      <span>
        <a href="/docs/runbooks/deploy/">Deploy runbook</a> ·
        <a href="/docs/runbooks/keyless-publishing/">Keyless publishing</a> ·
        <a href="/docs/supply-chain-model/">Supply-chain security model</a>
      </span>
    </p>
  </div>
</section>`;

  return withScript(
    pageShell({
      title: "Download · Signet",
      description:
        "Download and verify Signet: GitHub releases, digest-pinned GHCR container images, the Helm chart, and typed client SDKs.",
      path: "/download/",
      active: "/download/",
      content,
    })
  );
}

/* ------------------------------------------------------------------ */
/* Docs index                                                          */
/* ------------------------------------------------------------------ */

function buildDocsIndex() {
  // Continuous numbering across the whole index, like a printed register.
  let n = 0;
  const groups = DOC_GROUPS.map((g) => {
    const items = g.docs
      .map((d) => {
        const doc = DOCS.find((x) => x.file === d[0]);
        n += 1;
        return `<li data-hay="${doc.title.toLowerCase()} ${doc.blurb.toLowerCase()}"><a href="/docs/${doc.slug}/">
      <span class="n">${String(n).padStart(2, "0")}</span>
      <span class="t">${doc.title}</span>
      <span class="d">${doc.blurb}</span>
    </a></li>`;
      })
      .join("");
    return `<div class="doc-group" data-group="${g.title.toLowerCase()}">
    <h2>${g.title} <span class="count">${String(g.docs.length).padStart(2, "0")}</span></h2>
    <ul class="doc-list">${items}</ul>
  </div>`;
  }).join("\n");

  const content = `<section class="docs-hero">
  <div class="shell">
    ${kicker("Documentation")}
    <h1>Everything Signet does, written down.</h1>
    <p class="sub">Signet is a graph-first semantic governance registry for agents and skills. Start with the roadmap and the governance model, run the local demo, then go deep on policy, transparency, and supply-chain trust.</p>
    <input class="doc-search" id="doc-search" type="search" placeholder="Filter the register: try “shacl”, “tuf”, “mcp”…" aria-label="Filter documentation">
  </div>
</section>
<section class="doc-index">
  <div class="shell">
  ${groups}
  </div>
</section>
${docSearchScript()}`;

  return withScript(
    pageShell({
      title: "Documentation · Signet",
      description:
        "Signet documentation: governance model, registry model, API reference, MCP onboarding, transparency log, TUF metadata, policy templates, and runbooks.",
      path: "/docs/",
      active: "/docs/",
      content,
    })
  );
}

function docSearchScript() {
  return `<script>
document.addEventListener("DOMContentLoaded", function () {
  var input = document.getElementById("doc-search");
  if (!input) return;
  var groups = Array.prototype.slice.call(document.querySelectorAll(".doc-group"));
  input.addEventListener("input", function () {
    var q = input.value.trim().toLowerCase();
    groups.forEach(function (group) {
      var visible = 0;
      Array.prototype.slice.call(group.querySelectorAll("li")).forEach(function (li) {
        var show = !q || li.getAttribute("data-hay").indexOf(q) !== -1;
        li.classList.toggle("is-hidden", !show);
        if (show) visible++;
      });
      group.classList.toggle("is-hidden", visible === 0);
    });
  });
});
</script>`;
}

/* ------------------------------------------------------------------ */
/* Doc pages                                                           */
/* ------------------------------------------------------------------ */

function sidebar(activeSlug) {
  const html = DOC_GROUPS.map((g) => {
    const links = g.docs
      .map((d) => {
        const doc = DOCS.find((x) => x.file === d[0]);
        const active = doc.slug === activeSlug ? " is-active" : "";
        return `<a href="/docs/${doc.slug}/"${active}>${doc.title}</a>`;
      })
      .join("");
    return `<h4>${g.title}</h4>${links}`;
  }).join("\n");
  return `<aside class="docs-sidebar" aria-label="Documentation navigation">${html}</aside>`;
}

function tocMarkup(headings) {
  if (!headings.length) return "";
  const links = headings
    .map(
      (h) =>
        `<a href="#${h.slug}" class="${h.depth === 3 ? "d3" : "d2"}">${h.text}</a>`
    )
    .join("");
  return `<nav class="toc" aria-label="On this page"><h5>On this page</h5>${links}</nav>`;
}

function buildDocPage(doc, index) {
  const { html, headings } = renderDoc(doc);
  const group = DOC_GROUPS.find((g) => g.docs.some((d) => d[0] === doc.file));
  const prev = DOCS[index - 1];
  const next = DOCS[index + 1];
  const editHref = `${GITHUB}/blob/main/docs/${doc.file}.md`;

  const content = `<div class="shell docs-shell docs-with-toc">
  ${sidebar(doc.slug)}
  <article class="docs-main">
    <div class="doc-meta">
      <a class="crumb" href="/docs/">Docs</a>
      <span aria-hidden="true">·</span>
      <span class="crumb">${group.title}</span>
      <span aria-hidden="true">·</span>
      <span class="doc-no">Entry ${String(index + 1).padStart(2, "0")} / ${DOCS.length}</span>
    </div>
    <div class="doc-body prose">
      <h1 class="doc-title">${doc.title}</h1>
      <p style="color:var(--muted);font-size:17.5px;margin-top:0">${doc.blurb}</p>
      ${html}
      <a class="edit-link" href="${editHref}" rel="noopener">✎ Edit this page on GitHub</a>
    </div>
    <nav class="docs-footer-nav" aria-label="Adjacent pages">
      ${prev ? `<a class="prev" href="/docs/${prev.slug}/"><span class="dir">← Previous</span><div class="label">${prev.title}</div></a>` : "<span></span>"}
      ${next ? `<a class="next" href="/docs/${next.slug}/"><span class="dir">Next →</span><div class="label">${next.title}</div></a>` : "<span></span>"}
    </nav>
  </article>
  ${tocMarkup(headings)}
</div>`;

  return withScript(
    pageShell({
      title: `${doc.title} · Signet Docs`,
      description: doc.blurb,
      path: `/docs/${doc.slug}/`,
      active: "/docs/",
      content,
      bodyClass: "",
    })
  );
}

/* ------------------------------------------------------------------ */
/* 404                                                                 */
/* ------------------------------------------------------------------ */

function build404() {
  const content = `<section class="notfound">
  <div class="shell">
    <p class="kicker">404</p>
    <h1>Unsealed.</h1>
    <p>This page never made it past validation.</p>
    <a class="btn btn-primary" href="/">Back to the seal</a>
  </div>
</section>`;
  return withScript(
    pageShell({
      title: "Page not found · Signet",
      description: "This page could not be found.",
      path: "/404.html",
      content,
      darkNav: false,
    })
  );
}

/* ------------------------------------------------------------------ */
/* Shell (proper definition)                                           */
/* ------------------------------------------------------------------ */

function pageShell({ title, description, path, active, darkNav = false, content }) {
  const headHtml = head({ title, description, path });
  return `<!doctype html>
<html lang="en">
<head>
${headHtml}
</head>
<body>
<a class="skip-link" href="#main">Skip to content</a>
${nav({ active, dark: darkNav })}
<main id="main">
${content}
</main>
${footer()}
</body>
</html>`;
}

import { readFileSync as _rf } from "node:fs";
let _css = null;
function readCss() {
  if (!_css) _css = _rf(STYLES, "utf8");
  return _css;
}

/* ------------------------------------------------------------------ */
/* Orchestrator                                                        */
/* ------------------------------------------------------------------ */

rmSync(DIST, { recursive: true, force: true });

const dirs = [
  DIST,
  join(DIST, "docs"),
  join(DIST, "docs-img"),
  join(DIST, "docs-demo"),
  join(DIST, "docs", "runbooks"),
  join(DIST, "docs", "policy-templates"),
];
for (const d of dirs) mkdirSync(d, { recursive: true });

// Styles + static assets
writeFileSync(join(DIST, "site.css"), readCss());
if (existsSync(join(MIRROR, "images"))) {
  for (const f of ["signet-lockup.png"]) {
    const src = join(MIRROR, "images", f);
    if (existsSync(src)) copyFileSync(src, join(DIST, f));
  }
}
const demoGif = join(MIRROR, "demo", "signet-demo.gif");
const demoMp4 = join(MIRROR, "demo", "signet-demo.mp4");
if (existsSync(demoGif)) copyFileSync(demoGif, join(DIST, "docs-demo", "signet-demo.gif"));
if (existsSync(demoMp4)) copyFileSync(demoMp4, join(DIST, "docs-demo", "signet-demo.mp4"));

// Favicon, CNAME, headers, robots
writeFileSync(join(DIST, "favicon.svg"), faviconSvg());
writeFileSync(join(DIST, "CNAME"), "signet-trust.com\n");
writeFileSync(
  join(DIST, "_headers"),
  `/*
  X-Content-Type-Options: nosniff
  X-Frame-Options: DENY
  Referrer-Policy: strict-origin-when-cross-origin
  Permissions-Policy: camera=(), microphone=(), geolocation=()
  Strict-Transport-Security: max-age=31536000; includeSubDomains; preload
`
);
writeFileSync(
  join(DIST, "robots.txt"),
  `User-agent: *\nAllow: /\nSitemap: ${SITE.url}/sitemap.xml\n`
);

// Policy template .ttl files served alongside the rendered doc page
const ttlDir = join(MIRROR, "policy-templates");
if (existsSync(ttlDir)) {
  for (const f of ["pqc-required.ttl", "sbom-required.ttl", "human-review-required.ttl", "description-required.ttl", "trusted-publisher.ttl"]) {
    const src = join(ttlDir, f);
    if (existsSync(src)) copyFileSync(src, join(DIST, "docs", "policy-templates", f));
  }
}

// Pages
writeFileSync(join(DIST, "index.html"), buildHome());
mkdirSync(join(DIST, "examples"), { recursive: true });
mkdirSync(join(DIST, "download"), { recursive: true });
writeFileSync(join(DIST, "examples", "index.html"), buildExamples());
writeFileSync(join(DIST, "download", "index.html"), buildDownload());
writeFileSync(join(DIST, "docs", "index.html"), buildDocsIndex());
writeFileSync(join(DIST, "404.html"), build404());

// Doc pages
DOCS.forEach((doc, i) => {
  const outDir = doc.slug.includes("/")
    ? join(DIST, "docs", doc.slug)
    : join(DIST, "docs", doc.slug);
  mkdirSync(outDir, { recursive: true });
  writeFileSync(join(outDir, "index.html"), buildDocPage(doc, i));
});

// Sitemap
const urls = [
  "/",
  "/docs/",
  "/examples/",
  "/download/",
  ...DOCS.map((d) => `/docs/${d.slug}/`),
];
writeFileSync(
  join(DIST, "sitemap.xml"),
  `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls.map((u) => `\t<url><loc>${SITE.url}${u}</loc></url>`).join("\n")}
</urlset>\n`
);

console.log(`Built ${5 + DOCS.length} pages into dist/ (${DOCS.length} docs, sitemap, assets).`);

/* Favicon helper (defined here to keep the lib.mjs import surface small) */
function faviconSvg() {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 200">
  <rect width="200" height="200" rx="36" fill="#0D1A22"/>
  <g transform="translate(0,2)">
    <circle cx="100" cy="100" r="76" stroke="#F2EDE0" stroke-width="10" fill="none"/>
    <circle cx="100" cy="100" r="60" stroke="#F2EDE0" stroke-width="5" stroke-dasharray="1 11" stroke-linecap="round" fill="none"/>
    <circle cx="100" cy="66" r="15" fill="#B5402D"/>
    <path d="M100 80 L70 129 M100 80 L130 129" stroke="#F2EDE0" stroke-width="9" stroke-linecap="round"/>
    <circle cx="68" cy="134" r="11" stroke="#F2EDE0" stroke-width="8" fill="none"/>
    <circle cx="132" cy="134" r="11" stroke="#F2EDE0" stroke-width="8" fill="none"/>
  </g>
</svg>`;
}
