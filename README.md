<p align="center">
  <img src="cover.jpg" alt="Social Media Publisher" width="100%">
</p>

# Social Media Publisher

A Claude Code skill that **publishes, schedules and measures your social posts** through Upload-Post:
photos, carousels (also photos mixed with video slides), videos and Reels, Stories and text posts, to
Instagram, Facebook, LinkedIn, X, Threads, TikTok, YouTube, Pinterest, Bluesky and Google Business.

- The caption lands in the right field on every platform (Hebrew and emoji included).
- You always see a preview first, and nothing posts without your yes.
- The same post can never go out twice, and it checks the result after posting.
- It schedules in your timezone or into a queue, finds your best hours, and lists or cancels scheduled posts.
- It writes a weekly report: impressions, reach and engagement per account and per post, and what worked.

## What you need

| | |
|---|---|
| Claude Code | any plan |
| Node.js 18+ | https://nodejs.org |
| Upload-Post account | https://app.upload-post.com, free to start |
| Social accounts | connected inside the Upload-Post dashboard |

**Cost:** Upload-Post Free = 10 uploads a month, 2 profiles, no TikTok. Basic = $24/mo ($16/mo yearly),
unlimited uploads, 5 profiles, TikTok included. Analytics and scheduling are in every plan.
(Prices checked 29.12.2026.)

## Install: paste this into Claude Code

```
Install the social-media-publisher skill from https://github.com/guyaga/10d10s-day07-social-media
into ~/.claude/skills/social-media-publisher (git clone, or git pull if it is already there).
Then install the Upload-Post CLI with "npm install -g @upload-post/cli", run
"node ~/.claude/skills/social-media-publisher/scripts/doctor.mjs" and walk me through what it says
(account, "upload-post login", connecting my social accounts).
```

Manual:

```bash
git clone https://github.com/guyaga/10d10s-day07-social-media ~/.claude/skills/social-media-publisher
npm install -g @upload-post/cli
upload-post login                      # paste your key from https://app.upload-post.com/api-keys
node ~/.claude/skills/social-media-publisher/scripts/doctor.mjs
```

Prefer not to install the CLI? Set `UPLOAD_POST_API_KEY` in your environment, or copy `.env.example`
to `.env` in the skill folder and put the key there. Everything still works.
There is also an official Upload-Post MCP connector; see `references/api-and-mcp.md`.

## First things to ask

```
Check my Upload-Post setup and show my profiles.
```
```
When is the best time to post on my Instagram?
```
```
Make me this week's social report for my main profile.
```
```
Schedule these 5 slides as an Instagram carousel for Sunday 10:00 Israel time,
with the caption in caption.txt. Show me the preview first.
```
```
Show my scheduled posts and cancel the one for Friday.
```
```
Post this Reel to Instagram and TikTok with a first comment with my link.
```

## What is inside

| File | What it does |
|---|---|
| `SKILL.md` | How Claude uses the skill |
| `scripts/doctor.mjs` | Checks Node, CLI, key, plan and connected accounts; tells you the next step |
| `scripts/publish.mjs` | Preview, then publish or schedule; right caption fields; no double posts; checks the result |
| `scripts/schedule.mjs` | List and cancel scheduled posts; queue slots; automatic best-time queue |
| `scripts/best-times.mjs` | Best hours to post per platform |
| `scripts/report.mjs` | Weekly report as Markdown and HTML |
| `references/` | Caption fields per platform, scheduling, analytics, API and MCP, plans |

## Good to know

- Reddit is switched off on Upload-Post for now, so the skill does not offer it.
- Facebook posts go to Pages, not personal profiles.
- For Hebrew captions, keep the text in a UTF-8 file (`caption.txt`); the skill handles the rest.
- Updating: `git -C ~/.claude/skills/social-media-publisher pull`.

To make the carousel images themselves, see the companion skill
[social-carousel](https://github.com/guyaga/social-carousel), which hands its slides to this one.

Upload-Post docs: https://docs.upload-post.com

MIT license.
