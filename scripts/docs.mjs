// Documentation pipeline: manifest of the synced Signet docs, markdown
// rendering (marked + highlight.js), link rewriting to site URLs or GitHub,
// and per-page heading extraction for the "On this page" table of contents.

import { readFileSync, existsSync } from "node:fs";
import { join, dirname, resolve, normalize } from "node:path";
import { Marked } from "marked";
import hljs from "highlight.js";

const GITHUB = "https://github.com/therandomsecurityguy/signet";
const REPO_ROOT = resolve(import.meta.dirname, "..");
const MIRROR = join(REPO_ROOT, "content", "docs-mirror");

/* ------------------------------------------------------------------ */
/* Manifest                                                             */
/* ------------------------------------------------------------------ */

export const DOC_GROUPS = [
  {
    title: "Start here",
    docs: [
      ["quick-value-roadmap", "Quick value roadmap", "Where Signet pays off first, and the order to adopt it in."],
      ["governance-model", "Governance model", "Trust, publication, provenance, and certification: what is implemented and why."],
      ["blessed-demo-path", "Demo walkthrough", "The supported end-to-end demo story, from policy registration to verified publication."],
      ["local-demo", "Local demo", "Run the whole registry locally: no Docker, no AWS, no Kubernetes."],
      ["adoption", "Adopting Signet", "Bringing a real deployment up: environments, storage, and rollout order."],
      ["local-development", "Local development", "Operator guide for building and working on the services themselves."],
    ],
  },
  {
    title: "Concepts",
    docs: [
      ["registry-model", "Registry model", "The graph + content-addressed artifact model behind every publication."],
      ["service-map", "Service map", "Canonical boundaries: api, mcp, webapp, and the internal registry core."],
      ["namespaces", "Namespaces", "Writer-isolated namespaces and how identity is partitioned."],
      ["artifact-storage", "Artifact storage", "Content-addressed storage backends, from filesystem CAS to S3."],
      ["process-skills", "Process skills", "The content pipeline: runbooks and process knowledge as governed skills."],
    ],
  },
  {
    title: "Reference",
    docs: [
      ["api-reference", "API reference", "The canonical management-plane HTTP API."],
      ["mcp-onboarding", "MCP onboarding", "Connecting AI agents to the read-only MCP gateway."],
      ["mcp-data-access", "MCP data access", "The approved data-access gateway: queries, tables, bounded sampling."],
      ["fuseki-query-pack", "Fuseki query pack", "Ready-to-run SPARQL queries for the graph backend."],
      ["webhook-delivery", "Webhook delivery", "Signed governance event delivery with HMAC verification and replay."],
      ["connector-expansion", "Connector expansion", "Pinot, Kafka, and Kinesis data connectors."],
    ],
  },
  {
    title: "Security & trust",
    docs: [
      ["supply-chain-model", "Supply-chain security model", "Publish → resolve → execute → operate, and the PQC posture of each stage."],
      ["beta-trustability", "Beta trustability", "The readiness battery, certification recipe, and safe-to-use read surfaces."],
      ["tessera", "Transparency log (Tessera)", "Checkpoints, witnesses, quorum, gossip, and split-view detection."],
      ["tuf-metadata", "TUF-style metadata", "Threshold roles, snapshot/timestamp chains, and pinned offline bootstrap."],
      ["pqc-native-design", "PQC-native signatures", "The ML-DSA-65 decision record and hybrid signature story."],
    ],
  },
  {
    title: "Policy templates",
    docs: [["policy-templates", "Policy template library", "Registration-tested SHACL gate policies, including the recommended pqc-required gate."]],
  },
  {
    title: "Runbooks",
    docs: [
      ["runbooks/deploy", "Deploy", "Two-repo release model, verification before apply, and cutover."],
      ["runbooks/cloudflare-deploy", "Cloudflare deploy", "The Cloudflare-native API Worker + D1 adapter lane."],
      ["runbooks/keyless-publishing", "Keyless publishing", "Fulcio/Rekor signing in CI without long-lived keys."],
      ["runbooks/npm-release", "npm releases", "Staged client publishing with maintainer approval."],
      ["runbooks/secret-rotation", "Secret rotation", "Rotation policy, including registry signing keys."],
      ["runbooks/worm-artifacts", "WORM artifacts", "S3 Object Lock immutability for artifact bytes."],
      ["runbooks/alerting", "Alerting", "Signals worth paging on, and where they come from."],
      ["runbooks/on-call", "On-call", "What the operator is expected to check and when."],
      ["runbooks/restore-drill", "Restore drill", "Practicing recovery before you need it."],
      ["runbooks/migration-cutover", "Migration cutover", "Moving between backends without losing evidence."],
      ["runbooks/sidecar-degraded-mode", "Sidecar degraded mode", "What still works when the Tessera/SHACL sidecars are down."],
      ["runbooks/demo-reseed", "Demo reseed", "Resetting and reseeding demo state safely."],
    ],
  },
  {
    title: "Design records",
    docs: [
      ["intent-driven-workflows", "Intent-driven workflows", "The spec for declarative, intent-based consumption of the registry."],
      ["shacl-af-in-process-design", "SHACL-AF execution boundary", "In-process versus sidecar execution of SHACL-AF semantics."],
      ["data-peek-design", "Bounded message sampling", "The data.peek design record: bounded stream sampling slices 1–3."],
      ["graph-ui-plan", "Graph UI plan", "Plans for the browser-based graph exploration surface."],
      ["beta-v1-readiness", "Beta v1 readiness", "Scope and readiness assessment for the beta release."],
    ],
  },
];

export const DOCS = DOC_GROUPS.flatMap((g) => g.docs).map(([file, title, blurb]) => ({
  file,
  title,
  blurb,
  slug: file === "policy-templates" ? "policy-templates" : file,
}));

const DOC_BY_FILE = new Map(DOCS.map((d) => [d.file, d]));

/* ------------------------------------------------------------------ */
/* Markdown rendering                                                   */
/* ------------------------------------------------------------------ */

const marked = new Marked({
  gfm: true,
  breaks: false,
});

// highlight.js over fenced blocks; unknown languages fall back to auto-detect.
marked.use({
  renderer: {
    code({ text, lang }) {
      const language = (lang || "").trim().split(/\s+/)[0];
      let highlighted;
      let cls;
      if (language && hljs.getLanguage(language)) {
        highlighted = hljs.highlight(text, { language, ignoreIllegals: true }).value;
        cls = `hljs language-${language}`;
      } else {
        highlighted = hljs.highlightAuto(text).value;
        cls = "hljs";
      }
      return `<pre><code class="${cls}">${highlighted}</code></pre>`;
    },
  },
});

function slugify(text) {
  return text
    .toString()
    .toLowerCase()
    .replace(/<[^>]*>/g, "")
    .replace(/[`*_~[\]()]/g, "")
    .replace(/[^\w\s-]/g, "")
    .trim()
    .replace(/\s+/g, "-");
}

const ANCHOR_SKIP = new Set(["contents", "table of contents"]);
const ANCHOR_BAD = new Set(["**", "*", ""]);

function collectHeadings(markdown) {
  // Extract level-2/3 headings, skipping a leading "Table of Contents".
  const tokens = marked.lexer(markdown);
  const out = [];
  let seenContent = false;
  for (const token of tokens) {
    if (token.type === "heading") {
      if (token.depth === 2) seenContent = true;
      if (token.depth < 2 || token.depth > 3) continue;
      const text = token.text.replace(/<[^>]*>/g, "").trim();
      if (!seenContent && ANCHOR_SKIP.has(text.toLowerCase())) continue;
      const slug = slugify(text);
      if (ANCHOR_BAD.has(slug)) continue;
      out.push({ depth: token.depth, text, slug });
    }
  }
  // Deduplicate slugs the same way the renderer does.
  const seen = new Map();
  for (const h of out) {
    const n = seen.get(h.slug) || 0;
    seen.set(h.slug, n);
    if (n > 0) h.slug = `${h.slug}-${n}`;
    seen.set(h.slug, n + 1);
  }
  return out;
}

let headingCounter = new Map();
marked.use({
  renderer: {
    heading({ tokens, depth }) {
      const text = this.parser.parseInline(tokens);
      if (depth === 2 || depth === 3) {
        const slug = slugify(text.replace(/<[^>]*>/g, ""));
        const n = headingCounter.get(slug) || 0;
        headingCounter.set(slug, n);
        const id = n > 0 ? `${slug}-${n}` : slug;
        headingCounter.set(slug, n + 1);
        return `<h${depth} id="${id}"><a class="anchor" href="#${id}" aria-label="Link to this section">#</a>${text}</h${depth}>\n`;
      }
      return `<h${depth}>${text}</h${depth}>\n`;
    },
  },
});

/* Rewrite link/image targets before parsing. */
function rewriteLinks(markdown, docFile) {
  const docDir = dirname(docFile); // relative to the docs mirror root
  const repoPathOf = (target) => {
    // Map a link target to its path inside the signet repository.
    const base = target.startsWith("/")
      ? target.slice(1)
      : normalize(join("docs", docDir, target));
    return base.replace(/\\/g, "/").replace(/^\.\.\//, "").replace(/\/\.\//g, "/");
  };

  return markdown
    // Images and media from the docs tree: docs/images/X, images/X, demo/X.
    .replace(/\]\((?:docs\/|\.\.\/)?(?:\.\.\/)?images\//g, "](/docs-img/")
    .replace(/\]\((?:docs\/|\.\.\/)?demo\//g, "](/docs-demo/")
    // Markdown links: rendered pages when known, GitHub otherwise.
    .replace(/\]\(([^)\s]+\.md)(#[^)\s]*)?\)/g, (match, target, anchor = "") => {
      if (/^https?:/.test(target)) return match;
      const clean = target.replace(/^\.\//, "");
      const repoPath = repoPathOf(clean);
      const fileKey = repoPath.replace(/^docs\//, "");
      const doc = DOC_BY_FILE.get(fileKey);
      if (doc) return `](/docs/${doc.slug}/${anchor})`;
      return `](${GITHUB}/blob/main/${repoPath}${anchor})`;
    })
    // Directory links to the policy template library.
    .replace(/\]\(([^)\s]*policy-templates\/?)\)/g, (m, t) => {
      if (/^https?:/.test(t)) return m;
      if (/^(\.\/)?policy-templates\/?$/.test(t) || t === "docs/policy-templates") return "](/docs/policy-templates/)";
      return m;
    });
}

/* Remove em dashes and "blessed" jargon from rendered docs: they read as
   machine-generated / preachy. Fence-aware so code blocks keep their bytes;
   comma replacements are grammatical for the parenthetical/appositive usages
   in these docs. Filename references (blessed-demo-path.md) are preserved. */
function stripEmDashes(markdown) {
  markdown = markdown
    .replace(/Blessed Demo Path/g, "Demo Walkthrough")
    .replace(/blessed demo pack/gi, "demo pack")
    .replace(/blessed demo path/gi, "demo walkthrough")
    .replace(/blessed bootstrap/gi, "demo bootstrap")
    .replace(/blessed first-user walkthrough/gi, "first-user walkthrough")
    .replace(/blessed first-user demo path/gi, "first-user demo path")
    .replace(/blessed demo manifest/gi, "demo manifest")
    .replace(/blessed demo entities/gi, "demo entities");

  let inFence = false;
  return markdown
    .split("\n")
    .map((line) => {
      if (/^\s*(```|~~~)/.test(line)) {
        inFence = !inFence;
        return line;
      }
      if (inFence) return line.replace(/(\s)—(\s)/g, "$1: $2");
      return line
        .replace(/\|(\s*)—(\s*)\|/g, "|$1n/a$2|") // empty-cell placeholder
        .replace(/([A-Za-z0-9,)\]])—([A-Za-z0-9(])/g, "$1, $2") // unspaced pairs
        .replace(/(\s)—(\s)/g, "$1, $2") // spaced appositives
        .replace(/(\s)—\s*$/, "$1,") // dash at end of a wrapped line
        .replace(/^(\s*)— /, "$1, "); // wrapped list-item continuations
    })
    .join("\n");
}

export function renderDoc(doc) {
  // The policy template library lives at policy-templates/README.md.
  const rel = doc.file === "policy-templates" ? "policy-templates/README.md" : `${doc.file}.md`;
  const abs = join(MIRROR, rel);
  if (!existsSync(abs)) {
    throw new Error(`Missing synced doc: ${abs} (run scripts/sync-docs.mjs)`);
  }
  const raw = stripEmDashes(readFileSync(abs, "utf8"));
  headingCounter = new Map();
  // Docs begin with "## Title"; drop it when it duplicates the page h1.
  const firstHeading = raw.match(/^##\s+(.+?)\s*\n/);
  const trimmed =
    firstHeading && firstHeading[1].trim().toLowerCase() === doc.title.toLowerCase()
      ? raw.slice(firstHeading[0].length)
      : raw;
  const headings = collectHeadings(trimmed);
  const html = marked.parse(rewriteLinks(trimmed, doc.file));
  return { html, headings };
}

export { GITHUB };
