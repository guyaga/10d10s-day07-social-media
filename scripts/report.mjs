#!/usr/bin/env node
// Weekly organic report: per profile and per post (impressions, reach, engagement, audience) + what worked.
//   node scripts/report.mjs --profile my-brand [--days 7] [--platforms instagram,facebook] [--max-posts 12] [--out social-reports]
// Writes <out>/<profile>-<date>.md and .html. Read-only: it never posts or changes anything.
import fs from "node:fs";
import path from "node:path";
import { parseArgs, die, api, defaultProfile, localTimezone, connectedPlatforms } from "./lib.mjs";

const a = parseArgs(process.argv.slice(2));
const profile = a.profile || defaultProfile();
if (!profile) die("Usage: node scripts/report.mjs --profile <name> [--days 7]", 2);
const days = Number(a.days || 7);
const maxPosts = Number(a["max-posts"] || 12);
const tz = a.timezone || localTimezone();
const outDir = a.out || "social-reports";
// X reads cost money from your daily X allowance, so X is left out unless you ask for it.
const POSTABLE = ["instagram", "facebook", "tiktok", "youtube", "linkedin", "threads", "pinterest", "bluesky"];
const ANALYTICS = [...POSTABLE, "x", "google_business"];

const connected = await connectedPlatforms(profile);
const platforms = a.platforms ? a.platforms.split(",").map((s) => s.trim()) : connected.filter((p) => ANALYTICS.includes(p));
if (!platforms.length) die(`Nothing to report: no supported platform connected to "${profile}".`, 1);

const today = new Date();
const since = new Date(today.getTime() - days * 864e5);
const iso = (d) => d.toISOString().slice(0, 10);
const n = (v) => (v === null || v === undefined || Number.isNaN(v) ? "-" : Number(v).toLocaleString("en-US"));
const pct = (v) => (v === null || v === undefined || !Number.isFinite(v) ? "-" : `${(v * 100).toFixed(1)}%`);
const log = (m) => process.stderr.write(m + "\n");

// 1. Account level
log(`Reading account analytics for ${profile} (${platforms.join(", ")})...`);
// Facebook analytics need a Page id: use --page-id, else the profile's Page (the first one if there are several).
let pageId = a["page-id"];
if (platforms.includes("facebook") && !pageId) {
  try {
    const pages = (await api("GET", "/uploadposts/facebook/pages", { query: { profile } })).pages || [];
    pageId = pages[0]?.id;
    if (pages.length > 1) log(`  several Facebook Pages; using "${pages[0].name}". Pick another with --page-id.`);
  } catch (e) { log(`  could not list Facebook Pages: ${e.message}`); }
}
let account = {};
try { account = await api("GET", `/analytics/${encodeURIComponent(profile)}`, { query: { platforms: platforms.join(","), page_id: pageId, days: platforms.includes("facebook") ? days : undefined } }); }
catch (e) { log(`  account analytics failed: ${e.message}`); }
const sumSeries = (s) => (Array.isArray(s) ? s.filter((x) => x.date >= iso(since)).reduce((t, x) => t + (Number(x.value) || 0), 0) : null);

let impressions = null;
try { impressions = await api("GET", `/uploadposts/total-impressions/${encodeURIComponent(profile)}`, { query: { start_date: iso(since), end_date: iso(today), breakdown: "true" } }); }
catch (e) { log(`  impressions failed: ${e.message}`); }

// 2. Post level
const posts = [];
for (const platform of platforms.filter((p) => POSTABLE.includes(p))) {
  log(`Reading ${platform} posts...`);
  let media = [];
  try { media = (await api("GET", "/uploadposts/media", { query: { platform, user: profile, limit: 25 } })).media || []; }
  catch (e) { log(`  ${platform} media list failed: ${e.message}`); continue; }
  const recent = media.filter((m) => m.timestamp && new Date(m.timestamp) >= since);
  const pick = (recent.length ? recent : media).slice(0, maxPosts);
  for (const m of pick) {
    try {
      const r = await api("GET", "/uploadposts/post-analytics", { query: { platform_post_id: m.id, platform, user: profile } });
      const pm = r.platforms?.[platform]?.post_metrics || {};
      const views = pm.views ?? pm.impressions ?? null;
      const reach = pm.reach ?? null;
      const engagement = ["likes", "comments", "shares", "saves"].reduce((t, k) => t + (Number(pm[k]) || 0), 0);
      const base = reach || views;
      posts.push({
        platform, id: m.id, inWindow: recent.length > 0, when: m.timestamp, url: m.permalink,
        type: pm.media_product_type || m.media_type || "-", text: String(m.caption || m.title || "").replace(/\s+/g, " ").slice(0, 70) || "(no caption)",
        views, reach, likes: pm.likes ?? null, comments: pm.comments ?? null, shares: pm.shares ?? null, saves: pm.saves ?? null,
        engagement, rate: base ? engagement / base : null, watch: pm.avg_watch_seconds ?? null,
      });
    } catch (e) { log(`  post ${m.id}: ${e.message}`); }
  }
}

// 3. Audience: best hours per platform
const best = {};
for (const platform of platforms.filter((p) => p !== "google_business")) {
  try {
    const r = await api("GET", "/uploadposts/best-times", { query: { platform, profile_username: profile, timezone: tz, top: 3 } });
    best[platform] = r.best_times?.length ? r.best_times.map((b) => `${String(b.hour).padStart(2, "0")}:00`).join(", ") + ` (${r.confidence} confidence)` : "not enough data yet";
  } catch (e) { best[platform] = e.message; }
}

// 4. What worked (plain sentences, only from the numbers above)
const worked = [];
const scored = posts.filter((p) => p.rate !== null && (p.reach || p.views) >= 20).sort((x, y) => y.rate - x.rate);
if (scored[0]) worked.push(`Best post by engagement rate: ${scored[0].platform} ${scored[0].type.toLowerCase()} "${scored[0].text}" with ${pct(scored[0].rate)} (${n(scored[0].engagement)} interactions on ${n(scored[0].reach || scored[0].views)} reach).`);
const byReach = [...posts].sort((x, y) => (y.reach || y.views || 0) - (x.reach || x.views || 0));
if (byReach[0] && byReach[0] !== scored[0]) worked.push(`Widest reach: ${byReach[0].platform} "${byReach[0].text}" reached ${n(byReach[0].reach || byReach[0].views)}.`);
const types = {};
for (const p of posts) { const t = `${p.platform} ${p.type.toLowerCase()}`; (types[t] ||= []).push(p.reach || p.views || 0); }
const typeAvg = Object.entries(types).filter(([, v]) => v.length >= 2).map(([t, v]) => [t, v.reduce((s, x) => s + x, 0) / v.length]).sort((x, y) => y[1] - x[1]);
if (typeAvg.length >= 2) worked.push(`By format, ${typeAvg[0][0]} posts reached the most people on average (${n(Math.round(typeAvg[0][1]))}), against ${n(Math.round(typeAvg.at(-1)[1]))} for ${typeAvg.at(-1)[0]}.`);
const saver = [...posts].sort((x, y) => (y.saves || 0) + (y.shares || 0) - (x.saves || 0) - (x.shares || 0))[0];
if (saver && (saver.saves || saver.shares)) worked.push(`Most saved and shared: "${saver.text}" (${n(saver.saves)} saves, ${n(saver.shares)} shares). Saves and shares tell you what people found useful.`);
if (!posts.length) worked.push("No posts found to compare yet.");
else if (!posts.some((p) => p.inWindow)) worked.push(`No posts in the last ${days} days, so the post table shows the most recent posts instead.`);

// 5. Write markdown + HTML
const rows = Object.entries(account).filter(([, v]) => v && typeof v === "object" && !Array.isArray(v));
const md = [];
md.push(`# Social report: ${profile}`, "", `${iso(since)} to ${iso(today)} (${days} days). Organic numbers from Upload-Post. Times in ${tz}.`, "");
md.push("## What worked", "", ...worked.map((w) => `- ${w}`), "");
md.push("## Accounts", "", "| Platform | Followers | Reach (window) | Impressions / views | Profile views | Likes | Comments | Shares | Saves |", "|---|---|---|---|---|---|---|---|---|");
for (const [p, v] of rows) {
  if (v.success === false || v.error) { md.push(`| ${p} | ${v.message || v.error || "no data"} |||||||| `); continue; }
  md.push(`| ${p} | ${n(v.followers)} | ${n(sumSeries(v.reach_timeseries) ?? v.reach)} | ${n(v.impressions ?? v.views)} | ${n(v.profileViews)} | ${n(v.likes)} | ${n(v.comments)} | ${n(v.shares)} | ${n(v.saves)} |`);
}
if (impressions?.total_impressions !== undefined) {
  md.push("", `Impressions in the window: **${n(impressions.total_impressions)}**` + (impressions.per_platform ? ` (${Object.entries(impressions.per_platform).map(([k, v]) => `${k} ${n(v)}`).join(", ")})` : "") + ".");
}
md.push("", "## Posts", "", "| Date | Platform | Type | Post | Views | Reach | Likes | Comments | Shares | Saves | Engagement rate |", "|---|---|---|---|---|---|---|---|---|---|---|");
for (const p of posts.sort((x, y) => String(y.when).localeCompare(String(x.when)))) {
  const label = p.url ? `[${p.text}](${p.url})` : p.text;
  md.push(`| ${String(p.when || "").slice(0, 10)} | ${p.platform} | ${p.type.toLowerCase()} | ${label.replace(/\|/g, "/")} | ${n(p.views)} | ${n(p.reach)} | ${n(p.likes)} | ${n(p.comments)} | ${n(p.shares)} | ${n(p.saves)} | ${pct(p.rate)} |`);
}
md.push("", "## Audience: best hours to post", "", ...Object.entries(best).map(([p, v]) => `- **${p}**: ${v}`), "");
md.push("Engagement = likes + comments + shares + saves. Engagement rate = engagement / reach (views when reach is missing).", "");

const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
const mdToHtml = (lines) => {
  const out = []; let table = [];
  const inline = (s) => esc(s).replace(/\*\*(.+?)\*\*/g, "<b>$1</b>").replace(/\[(.+?)\]\((https?:[^)]+)\)/g, '<a href="$2">$1</a>');
  const flush = () => {
    if (!table.length) return;
    const cells = (l) => l.split("|").slice(1, -1).map((c) => c.trim());
    out.push("<table><tr>" + cells(table[0]).map((c) => `<th>${inline(c)}</th>`).join("") + "</tr>" +
      table.slice(2).map((l) => "<tr>" + cells(l).map((c) => `<td>${inline(c)}</td>`).join("") + "</tr>").join("") + "</table>");
    table = [];
  };
  for (const l of lines) {
    if (l.startsWith("|")) { table.push(l); continue; }
    flush();
    if (l.startsWith("# ")) out.push(`<h1>${inline(l.slice(2))}</h1>`);
    else if (l.startsWith("## ")) out.push(`<h2>${inline(l.slice(3))}</h2>`);
    else if (l.startsWith("- ")) out.push(`<li>${inline(l.slice(2))}</li>`);
    else if (l.trim()) out.push(`<p>${inline(l)}</p>`);
  }
  flush();
  return out.join("\n");
};
const html = `<!doctype html><html><head><meta charset="utf-8"><title>Social report: ${esc(profile)}</title>
<style>body{font:15px/1.5 system-ui,sans-serif;max-width:1100px;margin:32px auto;padding:0 16px;color:#111}
table{border-collapse:collapse;width:100%;margin:8px 0 16px}th,td{border-bottom:1px solid #ddd;padding:6px 8px;text-align:left;font-size:13px}
th{background:#f4f4f4}h2{margin-top:28px}li{margin:4px 0}a{color:#0a58ca}</style></head><body>
${mdToHtml(md)}
</body></html>`;

fs.mkdirSync(outDir, { recursive: true });
const base = path.join(outDir, `${profile}-${iso(today)}`);
fs.writeFileSync(base + ".md", md.join("\n"));
fs.writeFileSync(base + ".html", html);
console.log(md.join("\n"));
console.log(`\nSaved ${base}.md and ${base}.html`);
