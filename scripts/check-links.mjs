#!/usr/bin/env node
// Internal link checker: verifies every local href/src in dist/ resolves.
import { readFileSync, readdirSync, statSync, existsSync } from "node:fs";
import { join, dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..", "dist");

function walk(dir) {
  const out = [];
  for (const e of readdirSync(dir)) {
    const p = join(dir, e);
    if (statSync(p).isDirectory()) out.push(...walk(p));
    else if (p.endsWith(".html")) out.push(p);
  }
  return out;
}

function targetFor(urlPath) {
  // /docs/x/ -> dist/docs/x/index.html ; /file.css -> dist/file.css
  const clean = urlPath.split("#")[0].split("?")[0];
  if (clean.endsWith("/")) return join(ROOT, clean, "index.html");
  return join(ROOT, clean);
}

let bad = 0;
for (const file of walk(ROOT)) {
  const html = readFileSync(file, "utf8");
  const refs = [...html.matchAll(/(?:href|src)="(\/[^"#?]*)/g)].map((m) => m[1]);
  for (const ref of new Set(refs)) {
    if (/^\/\//.test(ref)) continue;
    const t = targetFor(ref);
    if (!existsSync(t)) {
      console.log(`BROKEN ${ref}\n  in ${file.replace(ROOT, "")}`);
      bad++;
    }
  }
}
console.log(bad === 0 ? "All internal links resolve." : `${bad} broken link(s).`);
process.exit(bad === 0 ? 0 : 1);
