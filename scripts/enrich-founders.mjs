#!/usr/bin/env node
// Builds data/profiles.json and public/founders/* from data/profile-sources.json.
//
// profile-sources.json is the hand-maintained record of who each founder is online:
//   { "<slug>": { wikidata, commonsFile, linkedin, x, github, website, wikipedia, image, avatar } }
// Photo priority: `image` (a file you placed in public/founders yourself), then the
// Wikimedia Commons file, then the X avatar, then the GitHub avatar.
// Set "avatar": false when someone's X or GitHub avatar is not a portrait.
//
// Usage: npm run enrich            fetch photos that are missing
//        npm run enrich -- --force re-download every photo
// Behind an HTTP proxy, run with NODE_USE_ENV_PROXY=1.

import { existsSync } from "node:fs";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import sharp from "sharp";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const photoDir = path.join(root, "public", "founders");
const force = process.argv.includes("--force");
const headers = { "User-Agent": "StartupAlumniAtlasBuild/1.0 (static site build script)" };
const SIZE = 400;

const readJson = async (file) => JSON.parse(await readFile(path.join(root, "data", file), "utf8"));
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

function photoCandidates(source) {
  const list = [];
  if (source.commonsFile) {
    const file = encodeURIComponent(source.commonsFile.replaceAll(" ", "_"));
    list.push({
      url: `https://commons.wikimedia.org/wiki/Special:FilePath/${file}`,
      credit: { label: "Wikimedia Commons", url: `https://commons.wikimedia.org/wiki/File:${file}` },
    });
  }
  if (source.avatar === false) return list;
  if (source.x) list.push({ url: `https://unavatar.io/x/${source.x}?fallback=false` });
  if (source.github) list.push({ url: `https://avatars.githubusercontent.com/${source.github}?s=400` });
  return list;
}

// Hosts that kept answering 429 are skipped for the rest of the run.
const exhausted = new Set();

async function download(url) {
  const host = new URL(url).host;
  if (exhausted.has(host)) return null;
  for (let attempt = 0; attempt < 3; attempt++) {
    const response = await fetch(url, { headers, redirect: "follow" });
    if (response.status === 429 || response.status >= 500) {
      await sleep(10000 * (attempt + 1));
      continue;
    }
    if (!response.ok || !(response.headers.get("content-type") ?? "").startsWith("image/")) return null;
    // Square crop centred on the most salient region, which keeps faces in frame.
    return sharp(Buffer.from(await response.arrayBuffer()))
      .rotate()
      .resize(SIZE, SIZE, { fit: "cover", position: sharp.strategy.attention })
      .jpeg({ quality: 82, mozjpeg: true })
      .toBuffer();
  }
  exhausted.add(host);
  console.log(`rate limited by ${host}; skipping it for the rest of this run`);
  return null;
}

const links = (source) => {
  const out = {};
  if (source.linkedin) out.linkedin = source.linkedin;
  if (source.x) out.x = `https://x.com/${source.x}`;
  if (source.github) out.github = `https://github.com/${source.github}`;
  if (source.website) out.website = source.website;
  if (source.wikipedia) out.wikipedia = source.wikipedia;
  return out;
};

// A kept avatar is replaced when a Commons portrait is on file, or when avatars are switched off.
const wantsUpgrade = (source, kept) => !kept.imageCredit && (source.commonsFile || source.avatar === false);

const founders = await readJson("founders.json");
const sources = await readJson("profile-sources.json");
const previous = existsSync(path.join(root, "data", "profiles.json")) ? await readJson("profiles.json") : {};
await mkdir(photoDir, { recursive: true });

const profiles = {};
let fetched = 0;
for (const { slug, name } of founders) {
  const source = sources[slug] ?? {};
  const profile = {};
  const kept = previous[slug];

  if (source.image) {
    profile.image = source.image;
  } else if (!force && kept?.image && !wantsUpgrade(source, kept) && existsSync(path.join(root, "public", kept.image))) {
    profile.image = kept.image;
    if (kept.imageCredit) profile.imageCredit = kept.imageCredit;
  } else {
    for (const candidate of photoCandidates(source)) {
      const photo = await download(candidate.url).catch(() => null);
      await sleep(300);
      if (!photo) continue;
      await writeFile(path.join(photoDir, `${slug}.jpg`), photo);
      profile.image = `/founders/${slug}.jpg`;
      if (candidate.credit) profile.imageCredit = candidate.credit;
      fetched++;
      break;
    }
    if (!profile.image && kept?.image && source.avatar !== false) {
      profile.image = kept.image; // the download failed this run, so keep what we had
    }
    if (!profile.image) console.log(`no photo: ${name}`);
  }

  const profileLinks = links(source);
  if (Object.keys(profileLinks).length) profile.links = profileLinks;
  if (Object.keys(profile).length) profiles[slug] = profile;
}

await writeFile(path.join(root, "data", "profiles.json"), JSON.stringify(profiles, null, 1) + "\n");
const withPhoto = Object.values(profiles).filter((p) => p.image).length;
console.log(`${withPhoto} of ${founders.length} founders have a photo (${fetched} downloaded this run).`);
