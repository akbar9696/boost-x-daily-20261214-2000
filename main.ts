// Pier Footpath Pizza — validates the four quote-post addresses handed in
// for this Boost-X round and writes them out for the scorer.
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { join } from "node:path";

const botDir = process.env.MAKEFUN_BOT_DIR ?? ".";
const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? "out";

type HandIn = { posts?: unknown };

const raw = readFileSync(join(botDir, "POSTS.json"), "utf8");
const parsed = JSON.parse(raw) as HandIn;
if (!Array.isArray(parsed.posts)) {
  throw new Error("POSTS.json must carry a posts array");
}

const pattern = /^https:\/\/x\.com\/([A-Za-z0-9_]+)\/status\/(\d+)$/;
const seenIds = new Set<string>();
const accounts = new Set<string>();
const cleaned: string[] = [];

for (const item of parsed.posts) {
  if (typeof item !== "string") throw new Error("every post must be a string URL");
  const match = pattern.exec(item.trim());
  if (!match) throw new Error(`not an X status URL: ${item}`);
  const [, account, id] = match;
  if (seenIds.has(id)) throw new Error(`duplicate status id: ${id}`);
  seenIds.add(id);
  accounts.add(account.toLowerCase());
  cleaned.push(`https://x.com/${account}/status/${id}`);
}

if (cleaned.length === 0 || cleaned.length > 4) {
  throw new Error(`expected between 1 and 4 posts, got ${cleaned.length}`);
}
if (accounts.size !== 1) {
  throw new Error(`all posts must come from one account, saw ${[...accounts].join(", ")}`);
}
if (accounts.has("makefunai")) {
  throw new Error("posts must not come from @makefunai itself");
}

mkdirSync(outDir, { recursive: true });
writeFileSync(join(outDir, "posts.json"), JSON.stringify({ posts: cleaned }, null, 2) + "\n");
console.log(`ok: ${cleaned.length} post(s) from @${[...accounts][0]}`);
for (const url of cleaned) console.log(url);
