#!/usr/bin/env node
// Publish or schedule a photo, carousel, video or text post through Upload-Post.
// Puts the caption in the right field for every platform, previews first, never posts twice.
//
//   node scripts/publish.mjs --profile my-brand --platforms instagram,linkedin \
//        --media a.png b.png c.png --caption-file caption.txt \
//        [--schedule 2027-01-05T10:00:00 --timezone Asia/Jerusalem | --queue] [--send]
//
// Without --send it only prints the preview. Show it to the user; run again with --send after a clear yes.
import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import { parseArgs, die, findCli, runCli, api, requireKey, defaultProfile, localTimezone, PLATFORMS, sleep } from "./lib.mjs";

const HELP = `publish.mjs: publish or schedule a post (preview by default)

  --profile <name>          Upload-Post profile (or UPLOAD_POST_PROFILE)
  --platforms <list>        e.g. instagram,facebook,linkedin,x,threads,tiktok,youtube,pinterest,bluesky
  --media <files/URLs...>   photos (1 = single, 2-20 = carousel), one video, or photos + videos
                            (mixed carousels work on Instagram and Threads). None = text post.
  --caption "..."           the post text   |  --caption-file caption.txt (UTF-8, best for Hebrew/emoji)
  --title "..."             short title for YouTube, Pinterest and TikTok photo posts (default: first line)
  --kind photos|video|text  normally detected from --media
  --schedule <ISO time>     e.g. 2027-01-05T10:00:00 (local time in --timezone)
  --timezone <IANA>         default: ${localTimezone()}
  --queue                   next free slot of the profile's queue instead of a time
  --first-comment "..."     first comment after publishing
  --option key=value        any Upload-Post API field, repeatable (e.g. media_type=STORIES, pinterest_board_id=123)
  --via cli|api             default: the CLI if installed, else the API
  --dry-run                 also show the exact request the CLI would send
  --send                    really publish / schedule (otherwise preview only)
`;

const argv = process.argv.slice(2);
if (!argv.length || argv.includes("--help") || argv.includes("-h")) { console.log(HELP); process.exit(0); }
const a = parseArgs(argv, { bools: ["send", "queue", "dry-run"], multi: ["media", "option"] });

const profile = a.profile || defaultProfile();
if (!profile) die("Say which profile to use: --profile <name>. List them with: upload-post profiles", 2);
const platforms = String(a.platforms || "").split(",").map((s) => s.trim().toLowerCase()).filter(Boolean).map((p) => (p === "twitter" ? "x" : p));
if (!platforms.length) die("Say where to post: --platforms instagram,linkedin ...", 2);
if (platforms.includes("reddit")) die("Reddit is not available on Upload-Post right now (503 reddit_unavailable). Remove it from --platforms.", 2);
const unknown = platforms.filter((p) => !PLATFORMS.includes(p));
if (unknown.length) die(`Unknown platform(s): ${unknown.join(", ")}. Use: ${PLATFORMS.join(", ")}`, 2);

let caption = a.caption ?? (a["caption-file"] ? fs.readFileSync(a["caption-file"], "utf8") : "");
caption = caption.replace(/\r\n/g, "\n").trim();
const media = a.media || [];
const isUrl = (m) => /^https?:\/\//i.test(m);
const isVideo = (m) => /\.(mp4|mov|m4v|webm|avi|mkv)(\?|$)/i.test(m);
for (const m of media) if (!isUrl(m) && !fs.existsSync(m)) die(`File not found: ${m}`, 2);

let kind = a.kind;
if (!kind) {
  if (!media.length) kind = "text";
  else if (media.length === 1 && isVideo(media[0])) kind = "video";
  else kind = "photos";
}
if (kind === "text" && !caption) die("A text post needs --caption or --caption-file.", 2);
if (kind === "photos" && media.some(isVideo) && platforms.some((p) => !["instagram", "threads"].includes(p)))
  die("Photos mixed with videos only work on Instagram and Threads. Post the others separately.", 2);
if (kind === "photos" && media.length > 20) die("20 items at most in one carousel (Instagram allows 20).", 2);
if (platforms.includes("youtube") && kind !== "video") die("YouTube takes video posts only.", 2);
if (platforms.includes("pinterest") && !(a.option || []).some((o) => o.startsWith("pinterest_board_id=")))
  die("Pinterest needs a board: --option pinterest_board_id=<id> (list boards in the Upload-Post dashboard).", 2);

const timezone = a.timezone || localTimezone();
if (a.schedule && a.queue) die("Use --schedule or --queue, not both.", 2);
if (a.schedule) {
  const t = Date.parse(a.schedule.endsWith("Z") ? a.schedule : a.schedule + "Z");
  if (Number.isNaN(t)) die(`--schedule must look like 2027-01-05T10:00:00 (got ${a.schedule}).`, 2);
}

// ---------- caption -> the right field per platform ----------
const firstLine = (caption.split("\n").find((l) => l.trim()) || "").trim();
const shortTitle = (a.title || firstLine).slice(0, 100);
const fields = {};      // field -> value
const warnings = [];
fields.title = kind === "text" ? caption : (caption || shortTitle);
const LIMITS = { instagram: 2200, x: 280, threads: 500, bluesky: 300, linkedin: 3000, tiktok: 2200, facebook: 63206, pinterest: 500, youtube: 5000 };
for (const p of platforms) {
  if (caption.length > (LIMITS[p] || 1e9)) warnings.push(`${p}: caption is ${caption.length} characters, the limit is ${LIMITS[p]}.`);
  if (!caption) continue;
  switch (p) {
    case "instagram": fields.instagram_description = caption; break;          // wins over every other text field
    case "facebook": fields.facebook_title = caption; if (kind === "video") fields.facebook_description = caption; break;
    case "linkedin": if (kind === "text") fields.linkedin_title = caption; else fields.linkedin_description = caption; break;
    case "x": fields.x_title = caption; break;
    case "threads": fields.threads_title = caption; break;
    case "bluesky": fields.bluesky_title = caption; break;
    case "tiktok":
      if (kind === "photos") { fields.tiktok_title = shortTitle.slice(0, 90); fields.tiktok_description = caption; }
      else fields.tiktok_title = caption;
      break;
    case "youtube": fields.youtube_title = shortTitle; fields.youtube_description = caption; fields.title = shortTitle; break;
    case "pinterest": fields.pinterest_title = shortTitle; fields.pinterest_description = caption; break;
    default: fields[`${p}_title`] = caption;
  }
}
if (a["first-comment"]) fields.first_comment = a["first-comment"];
for (const o of a.option || []) {
  const i = o.indexOf("=");
  if (i < 1) die(`--option must be key=value (got ${o}).`, 2);
  fields[o.slice(0, i)] = o.slice(i + 1);
}
if (platforms.includes("x") && /https?:\/\//.test(caption)) warnings.push("x: links are removed from X posts unless the account has the X Links add-on.");
if (platforms.includes("tiktok")) warnings.push("tiktok: needs a paid Upload-Post plan (Free plan returns 403).");

// ---------- idempotency key: same post = same key, so a retry never posts twice ----------
const fingerprint = JSON.stringify({
  profile, platforms: [...platforms].sort(), kind, caption, schedule: a.schedule || null, queue: !!a.queue,
  media: media.map((m) => (isUrl(m) ? m : `${path.basename(m)}:${fs.statSync(m).size}`)),
});
const idemKey = "smp-" + crypto.createHash("sha256").update(fingerprint).digest("hex").slice(0, 32);

// ---------- preview ----------
const when = a.schedule ? `scheduled for ${a.schedule} (${timezone})` : a.queue ? "next free queue slot" : "NOW (immediately)";
console.log("\n=== Post preview (nothing sent yet) ===");
console.log(`Profile:    ${profile}`);
console.log(`Platforms:  ${platforms.join(", ")}`);
console.log(`Type:       ${kind}${kind === "photos" && media.length > 1 ? ` carousel, ${media.length} items` : ""}`);
console.log(`When:       ${when}`);
if (media.length) console.log(`Media:      ${media.map((m) => (isUrl(m) ? m : path.basename(m))).join(", ")}`);
console.log(`Idempotency key: ${idemKey}`);
console.log("Text per field:");
for (const [k, v] of Object.entries(fields)) {
  const one = String(v).replace(/\n/g, " / ");
  console.log(`  ${k.padEnd(22)} ${one.length > 110 ? one.slice(0, 107) + "..." : one}`);
}
for (const w of warnings) console.log(`  ! ${w}`);

function cliArgs() {
  const args = ["post", kind, "--json", "-p", profile, "--platforms", platforms.join(","), "--idempotency-key", idemKey];
  if (media.length) args.push("-m", ...media);
  args.push("-t", fields.title);
  if (a.schedule) args.push("--schedule", a.schedule, "--timezone", timezone);
  if (a.queue) args.push("--queue");
  for (const [k, v] of Object.entries(fields)) if (k !== "title") args.push("-o", `${k}=${v}`);
  return args;
}

// --dry-run: let the official CLI print the exact request it would send (still sends nothing).
if (a["dry-run"]) {
  const c = findCli();
  if (!c) console.log("\n(--dry-run needs the CLI: npm install -g @upload-post/cli)");
  else {
    const r = runCli(c, [...cliArgs(), "--dry-run"]);
    console.log("\nExact request from the Upload-Post CLI (dry run):");
    console.log(r.json ? JSON.stringify(r.json, null, 2) : (r.stderr || r.stdout));
  }
}

if (!a.send) {
  console.log("\nNothing was sent. Show this preview (and the images) to the user.");
  console.log("Only after a clear yes, run the same command again with --send.\n");
  process.exit(0);
}

// ---------- send ----------
requireKey();
const cli = a.via === "api" ? null : findCli();
if (a.via === "cli" && !cli) die("The CLI is not installed: npm install -g @upload-post/cli (or use --via api).", 2);
const scheduled = !!(a.schedule || a.queue);
let result;

if (cli) {
  const args = cliArgs();
  if (!scheduled) args.push("--wait");
  console.log(`\nSending with the Upload-Post CLI ${cli.version || ""}...`);
  const r = runCli(cli, args);
  result = r.json || { success: false, error: { message: (r.stderr || r.stdout || "").trim().slice(0, 500) } };
  if (r.code === 5) console.log("Still publishing after the wait limit. It keeps running; check with: upload-post status " + (result.request_id || ""));
} else {
  console.log("\nSending through the Upload-Post API...");
  const endpoint = { photos: "/upload_photos", video: "/upload", text: "/upload_text" }[kind];
  const form = new FormData();
  form.append("user", profile);
  for (const p of platforms) form.append("platform[]", p);
  for (const m of media) {
    const field = kind === "video" ? "video" : "photos[]";
    if (isUrl(m)) form.append(field, m);
    else form.append(field, new Blob([fs.readFileSync(m)]), path.basename(m));
  }
  for (const [k, v] of Object.entries(fields)) form.append(k, v);
  if (a.schedule) { form.append("scheduled_date", a.schedule); form.append("timezone", timezone); }
  if (a.queue) form.append("add_to_queue", "true");
  if (!scheduled) form.append("async_upload", "true");
  try {
    result = await api("POST", endpoint, { form, headers: { "Idempotency-Key": idemKey } });
  } catch (e) {
    result = { success: false, error: { message: e.message, response: e.body } };
  }
}

if (result.success === false || result.error) {
  console.log(JSON.stringify(result, null, 2));
  die("The post was NOT accepted. Read the message above. It is safe to retry the same command: the idempotency key stops a double post.", 1);
}

// ---------- check after posting ----------
const jobId = result.job_id || result.upload?.job_id;
const requestId = result.request_id || result.upload?.request_id;
if (scheduled) {
  console.log(`\nScheduled. job_id: ${jobId}  (${result.scheduled_date || result.upload?.scheduled_date || a.schedule || "queue"})`);
  try {
    const list = await api("GET", "/uploadposts/schedule");
    const hit = (list.scheduled_posts || []).find((p) => p.job_id === jobId);
    console.log(hit ? `Confirmed in the scheduled list: ${hit.scheduled_date} UTC, ${(hit.platforms || []).join(", ")}` : "Not in the scheduled list yet. Check again with: upload-post scheduled");
  } catch (e) { console.log(`Could not read the scheduled list: ${e.message}`); }
  console.log(`Cancel it with:  upload-post cancel ${jobId}   (or node scripts/schedule.mjs cancel ${jobId})\n`);
  process.exit(0);
}

let status = result.status && result.status.status ? result.status : null;
if (!status && requestId) {
  console.log(`Accepted. request_id: ${requestId}. Waiting for every platform (checks every 10 s)...`);
  for (let i = 0; i < 90; i++) {
    await sleep(10000);
    try { status = await api("GET", "/uploadposts/status", { query: { request_id: requestId } }); } catch {}
    if (status?.status === "completed") break;
  }
}
if (!status) { console.log(JSON.stringify(result, null, 2)); process.exit(0); }
console.log(`\nStatus: ${status.status}`);
let failed = 0;
for (const r of status.results || []) {
  if (!r.success) failed++;
  console.log(`  ${r.success ? "OK  " : "FAIL"} ${r.platform}  ${r.post_url || r.url || r.error_message || r.error || ""}`);
}
if (status.status !== "completed") console.log(`Still running. Check later with: upload-post status ${requestId}`);
process.exit(failed ? 4 : 0);
