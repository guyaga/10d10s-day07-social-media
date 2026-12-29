// Shared helpers for the social-media-publisher scripts. Node 18+, no packages.
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import url from "node:url";
import { spawnSync } from "node:child_process";

export const SKILL_DIR = path.resolve(path.dirname(url.fileURLToPath(import.meta.url)), "..");
export const BASE = (process.env.UPLOAD_POST_BASE_URL || "https://api.upload-post.com/api").replace(/\/$/, "");

// Platforms Upload-Post can publish to today. Reddit is off (503 reddit_unavailable).
export const PLATFORMS = [
  "instagram", "tiktok", "youtube", "linkedin", "facebook", "x", "threads",
  "pinterest", "bluesky", "google_business", "discord", "telegram", "mastodon",
];

export function die(msg, code = 1) {
  console.error(`\n${msg}\n`);
  process.exit(code);
}

// Tiny flag parser: --key value, --flag, repeated keys become arrays when listed in `multi`.
export function parseArgs(argv, { bools = [], multi = [] } = {}) {
  const out = { _: [] };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (!a.startsWith("--")) { out._.push(a); continue; }
    const k = a.slice(2);
    if (bools.includes(k)) { out[k] = true; continue; }
    if (multi.includes(k)) {
      out[k] = out[k] || [];
      // --media a.png b.png c.png  (take values until the next flag)
      while (argv[i + 1] !== undefined && !argv[i + 1].startsWith("--")) out[k].push(argv[++i]);
      continue;
    }
    const v = argv[++i];
    if (v === undefined) die(`${a} needs a value.`, 2);
    out[k] = v;
  }
  return out;
}

function readDotEnv(file) {
  if (!fs.existsSync(file)) return {};
  const env = {};
  for (const line of fs.readFileSync(file, "utf8").split(/\r?\n/)) {
    const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/);
    if (m) env[m[1]] = m[2].replace(/^["']|["']$/g, "");
  }
  return env;
}

export function cliConfigPath() {
  const base = process.env.XDG_CONFIG_HOME || path.join(os.homedir(), ".config");
  return path.join(base, "upload-post", "config.json");
}

// Where the key comes from, first match wins:
// 1. UPLOAD_POST_API_KEY env var  2. .env in this skill folder  3. the CLI's saved login
export function loadKey() {
  const clean = (k) => String(k || "").trim().replace(/^authorization:\s*/i, "").replace(/^(apikey|bearer)\s+/i, "");
  if (process.env.UPLOAD_POST_API_KEY?.trim()) return { key: clean(process.env.UPLOAD_POST_API_KEY), source: "env var UPLOAD_POST_API_KEY" };
  const dot = readDotEnv(path.join(SKILL_DIR, ".env"));
  if (dot.UPLOAD_POST_API_KEY && !/your-key/i.test(dot.UPLOAD_POST_API_KEY)) return { key: clean(dot.UPLOAD_POST_API_KEY), source: ".env in the skill folder" };
  try {
    const cfg = JSON.parse(fs.readFileSync(cliConfigPath(), "utf8"));
    if (cfg.apiKey) return { key: clean(cfg.apiKey), source: "upload-post login (CLI config)" };
  } catch {}
  return { key: null, source: null };
}

export function defaultProfile() {
  return process.env.UPLOAD_POST_PROFILE || readDotEnv(path.join(SKILL_DIR, ".env")).UPLOAD_POST_PROFILE || null;
}

export function requireKey() {
  const k = loadKey();
  if (!k.key) die(
    "No Upload-Post API key found.\n" +
    "Easiest:   npm install -g @upload-post/cli   then   upload-post login\n" +
    "Or:        set UPLOAD_POST_API_KEY (key from https://app.upload-post.com/api-keys)\n" +
    "Then run:  node scripts/doctor.mjs", 3);
  return k;
}

// Plain API call. Returns parsed JSON; throws with the API's own message on failure.
export async function api(method, endpoint, { query, json, form, headers = {} } = {}) {
  const { key } = requireKey();
  const u = new URL(BASE + endpoint);
  for (const [k, v] of Object.entries(query || {})) if (v !== undefined && v !== null && v !== "") u.searchParams.set(k, v);
  const init = { method, headers: { Authorization: `Apikey ${key}`, ...headers }, signal: AbortSignal.timeout(300000) };
  if (json) { init.body = JSON.stringify(json); init.headers["Content-Type"] = "application/json"; }
  if (form) init.body = form;
  const res = await fetch(u, init);
  const text = await res.text();
  let body;
  try { body = JSON.parse(text); } catch { body = { raw: text.slice(0, 500) }; }
  if (!res.ok || body?.success === false) {
    const err = new Error(`${res.status} ${body?.message || body?.error || body?.raw || "request failed"}`);
    err.status = res.status; err.body = body;
    throw err;
  }
  return body;
}

// Find the official CLI. We run its JS file with this Node directly (no shell),
// so Hebrew, emoji and line breaks in captions arrive intact on Windows too.
export function findCli() {
  const roots = new Set();
  const win = process.platform === "win32";
  const npmRoot = spawnSync("npm", ["root", "-g"], { encoding: "utf8", shell: win });
  if (npmRoot.stdout?.trim()) roots.add(npmRoot.stdout.trim());
  // Where the `upload-post` command itself lives (another Node install may own it).
  const where = spawnSync(win ? "where" : "which", ["upload-post"], { encoding: "utf8", shell: win });
  for (const line of (where.stdout || "").split(/\r?\n/).filter(Boolean)) {
    const dir = path.dirname(line.trim());
    roots.add(path.join(dir, "node_modules"));
    roots.add(path.join(dir, "..", "lib", "node_modules"));
  }
  if (process.env.APPDATA) roots.add(path.join(process.env.APPDATA, "npm", "node_modules"));
  for (const root of roots) {
    const entry = path.join(root, "@upload-post", "cli", "dist", "cli.js");
    if (!fs.existsSync(entry)) continue;
    let version = null;
    try { version = JSON.parse(fs.readFileSync(path.join(root, "@upload-post", "cli", "package.json"), "utf8")).version; } catch {}
    return { entry, version };
  }
  return null;
}

export function runCli(cli, args) {
  const env = { ...process.env };
  const { key } = loadKey();
  if (key && !env.UPLOAD_POST_API_KEY) env.UPLOAD_POST_API_KEY = key; // .env key also works for the CLI
  const r = spawnSync(process.execPath, [cli.entry, ...args], { encoding: "utf8", env, maxBuffer: 64 * 1024 * 1024 });
  let json = null;
  try { json = JSON.parse(r.stdout); } catch {}
  return { code: r.status, json, stdout: r.stdout, stderr: r.stderr };
}

export const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

export function localTimezone() {
  return process.env.UPLOAD_POST_TIMEZONE || Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC";
}

// Connected platforms of one profile (reads the profile list, nothing is changed).
export async function connectedPlatforms(profile) {
  const { profiles = [] } = await api("GET", "/uploadposts/users");
  const p = profiles.find((x) => x.username === profile);
  if (!p) die(`No profile called "${profile}". Profiles: ${profiles.map((x) => x.username).join(", ") || "none"}`, 1);
  return Object.entries(p.social_accounts || {}).filter(([, v]) => v).map(([k]) => k);
}
