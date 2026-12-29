// Shared layout components: document shell, navigation, footer, and the
// Signet seal mark drawn as inline SVG.

export const SITE = {
  name: "Signet",
  domain: "signet-trust.com",
  url: "https://signet-trust.com",
  repo: "https://github.com/therandomsecurityguy/signet",
  tagline: "The seal of approval for agents and skills.",
  description:
    "Signet is a graph-first semantic governance registry for agents and skills: signed, transparency-logged publications with replayable provenance and post-quantum verification.",
};

/** The seal mark: solid ring, dashed inner ring, wax node over a graph. */
export function sealMark({ size = 120, class: cls = "" } = {}) {
  return `<svg class="seal ${cls}" width="${size}" height="${size}" viewBox="0 0 200 200" fill="none" aria-hidden="true">
  <circle cx="100" cy="100" r="88" stroke="currentColor" stroke-width="11"/>
  <circle cx="100" cy="100" r="70" stroke="currentColor" stroke-width="5.5" stroke-dasharray="1 12" stroke-linecap="round"/>
  <circle cx="100" cy="63" r="17" fill="#B5402D"/>
  <path d="M100 78 L68 132 M100 78 L132 132" stroke="currentColor" stroke-width="10" stroke-linecap="round"/>
  <circle cx="66" cy="137" r="13" stroke="currentColor" stroke-width="9"/>
  <circle cx="134" cy="137" r="13" stroke="currentColor" stroke-width="9"/>
</svg>`;
}

export function favicon() {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 200">
  <rect width="200" height="200" rx="36" fill="#0D1A22"/>
  <g transform="translate(0,2)">
    <circle cx="100" cy="100" r="76" stroke="#F2EDE0" stroke-width="10"/>
    <circle cx="100" cy="100" r="60" stroke="#F2EDE0" stroke-width="5" stroke-dasharray="1 11" stroke-linecap="round" fill="none"/>
    <circle cx="100" cy="66" r="15" fill="#B5402D"/>
    <path d="M100 80 L70 129 M100 80 L130 129" stroke="#F2EDE0" stroke-width="9" stroke-linecap="round"/>
    <circle cx="68" cy="134" r="11" stroke="#F2EDE0" stroke-width="8" fill="none"/>
    <circle cx="132" cy="134" r="11" stroke="#F2EDE0" stroke-width="8" fill="none"/>
  </g>
</svg>`;
}

const NAV_LINKS = [
  { href: "/docs/", label: "Docs" },
  { href: "/examples/", label: "Examples" },
  { href: "/download/", label: "Download" },
];

export function nav({ active = "", dark = false } = {}) {
  const links = NAV_LINKS.map(
    (l) =>
      `<a class="nav-link${active === l.href ? " is-active" : ""}" href="${l.href}"${
        active === l.href ? ' aria-current="page"' : ""
      }>${l.label}</a>`
  ).join("");
  return `<header class="site-header${dark ? " on-dark" : ""}">
  <div class="shell nav-row">
    <a class="brand" href="/" aria-label="Signet home">
      ${sealMark({ size: 30, class: "brand-mark" })}
      <span class="brand-name">Signet</span>
    </a>
    <nav class="site-nav" aria-label="Main">
      ${links}
      <a class="nav-github" href="${SITE.repo}" rel="noopener">
        <svg width="17" height="17" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true"><path d="M8 0C3.58 0 0 3.58 0 8c0 3.54 2.29 6.53 5.47 7.59.4.07.55-.17.55-.38 0-.19-.01-.82-.01-1.49-2.01.37-2.53-.49-2.69-.94-.09-.23-.48-.94-.82-1.13-.28-.15-.68-.52-.01-.53.63-.01 1.08.58 1.23.82.72 1.21 1.87.87 2.33.66.07-.52.28-.87.51-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82.64-.18 1.32-.27 2-.27s1.36.09 2 .27c1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48 0 1.07-.01 1.93-.01 2.2 0 .21.15.46.55.38A7.99 7.99 0 0 0 16 8c0-4.42-3.58-8-8-8Z"/></svg>
        GitHub
        <span class="nav-github-stars" data-github-stars data-repo="${SITE.repo.replace(/^https:\/\/github\.com\//, "")}" hidden>
          <svg width="12" height="12" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true"><path d="M8 .25l2.36 4.78 5.28.77-3.82 3.72.9 5.26L8 12.3l-4.72 2.48.9-5.26L.36 5.8l5.28-.77L8 .25Z"/></svg>
          <span class="nav-github-count"></span>
        </span>
      </a>
    </nav>
    <button class="nav-toggle" aria-expanded="false" aria-label="Toggle navigation">
      <span></span><span></span>
    </button>
  </div>
</header>`;
}

export function footer() {
  const year = new Date().getFullYear();
  return `<footer class="site-footer">
  <div class="shell footer-grid">
    <div class="footer-brand">
      <a class="brand" href="/">
        ${sealMark({ size: 30, class: "brand-mark" })}
        <span class="brand-name">Signet</span>
      </a>
      <p>${SITE.tagline}</p>
      <p class="footer-fine">Graph-first semantic governance for agents and skills. Free and open source under the BSD 3-Clause license.</p>
    </div>
    <div class="footer-col">
      <h4>Docs</h4>
      <a href="/docs/quick-value-roadmap/">Quick value roadmap</a>
      <a href="/docs/governance-model/">Governance model</a>
      <a href="/docs/api-reference/">API reference</a>
      <a href="/docs/local-demo/">Run it locally</a>
      <a href="/docs/">All documentation</a>
    </div>
    <div class="footer-col">
      <h4>Project</h4>
      <a href="${SITE.repo}" rel="noopener">GitHub</a>
      <a href="${SITE.repo}/releases" rel="noopener">Releases</a>
      <a href="/download/">Download &amp; install</a>
      <a href="/docs/beta-trustability/">Trust posture</a>
      <a href="/docs/supply-chain-model/">Supply-chain model</a>
    </div>
    <div class="footer-col">
      <h4>Community</h4>
      <a href="${SITE.repo}/issues" rel="noopener">Issues</a>
      <a href="${SITE.repo}/discussions" rel="noopener">Discussions</a>
      <a href="${SITE.repo}/blob/main/CONTRIBUTING.md" rel="noopener">Contributing</a>
      <a href="${SITE.repo}/blob/main/SECURITY.md" rel="noopener">Security policy</a>
    </div>
  </div>
  <div class="shell footer-bottom">
    <span>© ${year} Signet. Built by <a href="https://github.com/therandomsecurityguy" rel="noopener">Derek C.</a> and <a href="https://github.com/pabshazon" rel="noopener">Pablo Ferrari</a>.</span>
    <span class="footer-seal" aria-hidden="true">${sealMark({ size: 22, class: "brand-mark" })}</span>
  </div>
</footer>`;
}

export function head({ title, description = SITE.description, path = "" }) {
  const canonical = `${SITE.url}${path}`;
  const ogImage = `${SITE.url}/signet-lockup.png`;
  return `<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${title}</title>
<meta name="description" content="${description}">
<link rel="canonical" href="${canonical}">
<meta property="og:site_name" content="Signet">
<meta property="og:title" content="${title}">
<meta property="og:description" content="${description}">
<meta property="og:url" content="${canonical}">
<meta property="og:image" content="${ogImage}">
<meta name="twitter:card" content="summary_large_image">
<link rel="icon" type="image/svg+xml" href="/favicon.svg">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Source+Serif+4:ital,opsz,wght@0,8..60,300;0,8..60,400;0,8..60,500;0,8..60,600;1,8..60,300;1,8..60,400&family=Hanken+Grotesk:wght@400;500;600;700&family=JetBrains+Mono:wght@400;500;700&display=swap" rel="stylesheet">
<link rel="stylesheet" href="/site.css">`;
}

export function page({ title, description, path, active, darkNav = false, bodyClass = "", content }) {
  return `<!doctype html>
<html lang="en">
<head>
${head({ title, description, path })}
</head>
<body class="${bodyClass}">
<a class="skip-link" href="#main">Skip to content</a>
${nav({ active, dark: darkNav })}
<main id="main" class="${bodyClass}">
${content}
</main>
${footer()}
</body>
</html>`;
}

/* Small reusable pieces ------------------------------------------------- */

export function kicker(text) {
  return `<p class="kicker">${text}</p>`;
}

export function terminal({ title, lines }) {
  const body = lines
    .map((line) => {
      if (line.startsWith("#")) return `<span class="t-comment">${line}</span>`;
      return line;
    })
    .join("\n");
  return `<figure class="terminal">
  <figcaption class="terminal-bar"><span class="terminal-title">${title}</span></figcaption>
  <pre class="t-body"><code>${body}</code></pre>
</figure>`;
}
