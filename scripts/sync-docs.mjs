#!/usr/bin/env node
// Sync documentation markdown + images from the Signet repository into
// content/docs-mirror so the website repo is self-contained for Cloudflare
// Pages builds. Re-run whenever the upstream docs change:
//
//   node scripts/sync-docs.mjs [path/to/signet]
//
// Defaults to ../signet relative to this repository.

import { cpSync, existsSync, mkdirSync, readdirSync, rmSync, copyFileSync } from "node:fs";
import { join, resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const here = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const argSource = process.argv[2];
const source = argSource
  ? resolve(argSource)
  : resolve(here, "..", "signet", "docs");

if (!existsSync(source)) {
  console.error(`Signet docs not found at ${source}`);
  console.error("Pass the path explicitly: node scripts/sync-docs.mjs /path/to/signet/docs");
  process.exit(1);
}

const dest = join(here, "content", "docs-mirror");
// Replace the committed snapshot wholesale so renamed/removed upstream docs do
// not linger in the mirror or the built site.
rmSync(dest, { recursive: true, force: true });
mkdirSync(dest, { recursive: true });

// Top-level markdown files, runbooks, and the policy template library.
const sections = ["", "runbooks", "policy-templates"];

let count = 0;
for (const section of sections) {
  const dir = section ? join(source, section) : source;
  if (!existsSync(dir)) continue;
  for (const entry of readdirSync(dir)) {
    if (!/\.(md|ttl)$/.test(entry)) continue;
    const outDir = section ? join(dest, section) : dest;
    mkdirSync(outDir, { recursive: true });
    copyFileSync(join(dir, entry), join(outDir, entry));
    count++;
  }
}

// Images and the recorded demo, used across the site.
const media = [
  { from: join(source, "images"), to: join(dest, "images") },
  { from: join(source, "demo"), to: join(dest, "demo") },
];
for (const { from, to } of media) {
  if (existsSync(from)) {
    cpSync(from, to, { recursive: true });
    count++;
  }
}

console.log(`Synced ${count} files from ${source} -> ${dest}`);
