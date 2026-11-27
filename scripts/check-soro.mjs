#!/usr/bin/env node
// Compares the Soro article list (the SORO_ARTICLES array inside the embed
// script used by /blog) with what the site actually exposes:
//   - is the article in sitemap.xml?
//   - does /post/<slug> return 200 (server-rendered page)?
//   - which articles are new since the last run (scripts/soro-snapshot.json)?
//
// Usage: node scripts/check-soro.mjs [--update-snapshot]
// Exit code 1 when anything is missing, so it can run in CI / cron.
import { readFile, writeFile } from "node:fs/promises";

const SITE = process.env.SITE_URL || "https://bestsubzerovikingservices.com";
const EMBED = "https://app.trysoro.com/api/embed/dde6d064-824d-4996-93f6-494a8776867f";
const SNAPSHOT = new URL("./soro-snapshot.json", import.meta.url);

const text = async (url) => (await fetch(url, { redirect: "manual" })).text();

const js = await text(EMBED);
const match = js.match(/var SORO_ARTICLES = (\[[\s\S]*?\]);\n/);
if (!match) {
  console.error("Could not find SORO_ARTICLES in the embed script (format changed?)");
  process.exit(2);
}
const articles = JSON.parse(match[1]).map((a) => ({
  slug: a.slug,
  title: a.title,
  date: a.isoDate.slice(0, 10),
}));

const sitemap = await text(`${SITE}/sitemap.xml`);
const inSitemap = new Set([...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]));

let previous = [];
try {
  previous = JSON.parse(await readFile(SNAPSHOT, "utf8"));
} catch {
  // first run
}
const known = new Set(previous);
const fresh = articles.filter((a) => !known.has(a.slug));

const status = new Map();
const queue = [...articles];
await Promise.all(
  Array.from({ length: 8 }, async () => {
    for (let a; (a = queue.pop());) {
      const res = await fetch(`${SITE}/post/${a.slug}`, { redirect: "manual" });
      status.set(a.slug, res.status);
    }
  }),
);

const rows = articles.map((a) => ({
  ...a,
  inSitemap: inSitemap.has(`${SITE}/post/${a.slug}`),
  status: status.get(a.slug),
}));
const missing = rows.filter((r) => !r.inSitemap || r.status !== 200);

console.log(`Soro articles: ${rows.length}`);
console.log(`In sitemap:    ${rows.filter((r) => r.inSitemap).length}`);
console.log(`/post/<slug> 200: ${rows.filter((r) => r.status === 200).length}`);
const codes = {};
for (const r of rows) codes[r.status] = (codes[r.status] ?? 0) + 1;
console.log("Status codes:", codes);
console.log(`New since last snapshot: ${fresh.length}`);
for (const a of fresh.slice(0, 20)) console.log(`  + ${a.date} ${a.slug}`);

if (process.argv.includes("--update-snapshot")) {
  await writeFile(
    SNAPSHOT,
    JSON.stringify(
      articles.map((a) => a.slug),
      null,
      2,
    ) + "\n",
  );
  console.log("Snapshot updated.");
}
process.exit(missing.length ? 1 : 0);
