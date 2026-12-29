#!/usr/bin/env node
// Scheduled posts and the queue, through the API (works without the CLI).
//   node scripts/schedule.mjs list [--profile p]
//   node scripts/schedule.mjs cancel <job_id>
//   node scripts/schedule.mjs queue --profile p          (queue settings + the next slots)
//   node scripts/schedule.mjs queue-auto --profile p      (let Upload-Post fill the queue at your best hours)
import { parseArgs, die, api, defaultProfile } from "./lib.mjs";

const [cmd, ...rest] = process.argv.slice(2);
const a = parseArgs(rest);
const profile = a.profile || defaultProfile();

if (cmd === "list") {
  const r = await api("GET", "/uploadposts/schedule", { query: { profile_username: profile } });
  const posts = (r.scheduled_posts || []).filter((p) => !profile || p.profile_username === profile);
  if (!posts.length) { console.log("No scheduled posts."); process.exit(0); }
  console.log(`${posts.length} scheduled post(s), times in UTC:\n`);
  for (const p of posts) {
    const text = String(p.title || "").replace(/\s+/g, " ");
    console.log(`${p.job_id}  ${p.scheduled_date}  ${p.profile_username}  ${(p.platforms || []).join(",")}  ${p.post_type}  "${text.length > 60 ? text.slice(0, 57) + "..." : text}"`);
  }
} else if (cmd === "cancel") {
  const id = a._[0];
  if (!id) die("Usage: node scripts/schedule.mjs cancel <job_id>", 2);
  const r = await api("DELETE", `/uploadposts/schedule/${encodeURIComponent(id)}`);
  console.log(r.message || "Cancelled.");
  const left = await api("GET", "/uploadposts/schedule");
  const still = (left.scheduled_posts || []).some((p) => p.job_id === id);
  console.log(still ? "WARNING: it is still in the scheduled list." : "Checked: it is no longer in the scheduled list.");
} else if (cmd === "queue") {
  if (!profile) die("--profile is needed.", 2);
  const s = await api("GET", "/uploadposts/queue/settings", { query: { profile_username: profile } });
  const q = s.queue_settings || s;
  const fmt = (x) => `${String(x.hour).padStart(2, "0")}:${String(x.minute || 0).padStart(2, "0")}`;
  console.log(`Queue for ${profile}: ${q.slots_mode || "fixed"} mode, timezone ${q.timezone}, slots ${(q.effective_slots || q.slots || []).map(fmt).join(" ")}`);
  const p = await api("GET", "/uploadposts/queue/preview", { query: { profile_username: profile } });
  console.log(`Next free slot: ${p.next_available || "none"} (UTC)`);
  for (const slot of (p.slots || []).slice(0, 10)) console.log(`  ${slot.datetime_local}  ${slot.is_full ? "full" : "free"}  ${slot.post_count || 0}/${slot.max_posts_per_slot || 1} posts`);
} else if (cmd === "queue-auto") {
  if (!profile) die("--profile is needed.", 2);
  const body = { profile_username: profile, slots_mode: "auto", auto_slots_count: Number(a.count || 3) };
  if (a.timezone) body.timezone = a.timezone;
  const r = await api("POST", "/uploadposts/queue/settings", { json: body });
  console.log(r.message || "Queue set to automatic best-time slots.");
} else {
  console.log("Usage: node scripts/schedule.mjs list|cancel <job_id>|queue|queue-auto [--profile p]");
  process.exit(cmd ? 2 : 0);
}
