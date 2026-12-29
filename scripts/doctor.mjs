#!/usr/bin/env node
// Checks what is installed and connected, then prints the next step in plain words.
// node scripts/doctor.mjs
import { findCli, loadKey, api, defaultProfile } from "./lib.mjs";

const ok = (m) => console.log(`  OK    ${m}`);
const no = (m) => console.log(`  --    ${m}`);
const steps = [];

console.log("\nsocial-media-publisher: setup check\n");

const major = Number(process.versions.node.split(".")[0]);
if (major >= 18) ok(`Node ${process.versions.node}`);
else { no(`Node ${process.versions.node} is too old`); steps.push("Install Node 18 or newer from https://nodejs.org"); }

const cli = findCli();
if (cli) ok(`Upload-Post CLI ${cli.version || ""} installed`);
else {
  no("Upload-Post CLI not installed (optional, recommended)");
  steps.push("Install the official CLI:  npm install -g @upload-post/cli");
}

const { key, source } = loadKey();
if (!key) {
  no("No API key found");
  steps.push(
    "Make a free account at https://app.upload-post.com and connect your social accounts there.",
    cli ? "Save your key:  upload-post login   (paste the key from https://app.upload-post.com/api-keys)"
        : "Then save your key with  upload-post login,  or set UPLOAD_POST_API_KEY in your environment,\n          or put UPLOAD_POST_API_KEY=... in a .env file inside this skill folder.",
  );
} else {
  ok(`API key found (${source})`);
  try {
    const me = await api("GET", "/uploadposts/me");
    ok(`Key works. Plan: ${me.plan || "unknown"}${me.api_usage?.unlimited ? " (unlimited uploads)" : me.api_usage?.limit ? ` (${me.api_usage.count}/${me.api_usage.limit} uploads used this month)` : ""}`);
    if (/free|default/i.test(me.plan || "")) console.log("        Free plan: 10 uploads a month, no TikTok posting. Basic is $24/mo for unlimited uploads.");
  } catch (e) {
    no(`The key did not work: ${e.message}`);
    steps.push("Get a fresh key at https://app.upload-post.com/api-keys and save it again (upload-post login).");
  }
  try {
    const { profiles = [] } = await api("GET", "/uploadposts/users");
    if (!profiles.length) {
      no("No profiles yet");
      steps.push("In https://app.upload-post.com create a profile and connect at least one social account.");
    } else {
      ok(`${profiles.length} profile(s):`);
      for (const p of profiles) {
        const acc = Object.entries(p.social_accounts || {}).filter(([, v]) => v);
        const names = acc.map(([plat, v]) => `${plat}${v?.reauth_required ? " (RECONNECT)" : ""}`);
        console.log(`          ${p.username}: ${names.join(", ") || "nothing connected"}`);
        if (acc.some(([, v]) => v?.reauth_required)) steps.push(`Reconnect the accounts marked RECONNECT for "${p.username}" in the Upload-Post dashboard.`);
      }
      const def = defaultProfile();
      if (def) ok(`Default profile: ${def}`);
      else console.log("        Tip: set UPLOAD_POST_PROFILE to your main profile so you can skip --profile.");
    }
  } catch (e) {
    no(`Could not list profiles: ${e.message}`);
  }
}

console.log("");
if (!steps.length) {
  console.log("All set. Try:  \"Show my Upload-Post profiles and the best times to post on Instagram\"\n");
} else {
  console.log("Next steps:");
  steps.forEach((s, i) => console.log(`  ${i + 1}. ${s}`));
  console.log("\nThen run this check again:  node scripts/doctor.mjs\n");
}
