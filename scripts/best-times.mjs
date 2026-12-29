#!/usr/bin/env node
// Best hours to post, per platform, from the account's own audience or posts.
//   node scripts/best-times.mjs --profile my-brand [--platforms instagram,facebook] [--timezone Asia/Jerusalem] [--top 3]
import { parseArgs, die, api, defaultProfile, localTimezone, connectedPlatforms } from "./lib.mjs";

const a = parseArgs(process.argv.slice(2));
const profile = a.profile || defaultProfile();
if (!profile) die("Usage: node scripts/best-times.mjs --profile <name> [--platforms instagram,tiktok]", 2);
const timezone = a.timezone || localTimezone();
const SUPPORTED = ["instagram", "tiktok", "facebook", "youtube", "linkedin", "x", "threads", "pinterest", "bluesky"];

let platforms = a.platforms ? a.platforms.split(",").map((s) => s.trim()) : null;
if (!platforms) {
  platforms = (await connectedPlatforms(profile)).filter((p) => SUPPORTED.includes(p));
}
if (!platforms.length) die(`No supported platform connected to "${profile}".`, 1);

const DAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
const hh = (h) => `${String(h).padStart(2, "0")}:00`;
console.log(`\nBest times to post for ${profile} (${timezone})\n`);
for (const platform of platforms) {
  try {
    const r = await api("GET", "/uploadposts/best-times", { query: { platform, profile_username: profile, timezone, top: a.top || 3 } });
    if (!r.best_times?.length) {
      console.log(`${platform}: not enough data yet (${r.sample?.posts_found ?? 0} posts, needs ${r.sample?.min_posts ?? 10}).`);
    } else {
      const hours = r.best_times.map((b) => `${hh(b.hour)}${b.relative_engagement ? ` (x${b.relative_engagement.toFixed(1)})` : ""}`).join(", ");
      const bestDay = (r.by_day || []).filter((d) => d.relative_engagement).sort((x, y) => y.relative_engagement - x.relative_engagement)[0];
      console.log(`${platform}: ${hours}${bestDay ? `; best day ${DAYS[bestDay.day_of_week]}` : ""}  [source: ${r.source}, confidence: ${r.confidence}]`);
    }
    for (const w of r.warnings || []) console.log(`   note: ${w.message}`);
  } catch (e) {
    console.log(`${platform}: ${e.message}`);
  }
}
console.log("\nTip: post at one of these hours with --schedule, or let the queue use them: node scripts/schedule.mjs queue-auto --profile " + profile + "\n");
