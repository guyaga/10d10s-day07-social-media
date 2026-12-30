---
name: social-media-publisher
description: Publish, schedule and measure social media posts through Upload-Post - photos, carousels (also photos mixed with videos), videos, Reels and text posts to Instagram, Facebook, LinkedIn, X, Threads, TikTok, YouTube, Pinterest, Bluesky and Google Business. Puts the caption in the right field per platform, previews first, never posts twice (idempotency key), checks the result, schedules in any timezone or into the queue, finds the best hours to post, lists and cancels scheduled posts, and writes a weekly organic analytics report (impressions, reach, engagement per profile and per post, what worked). Use when the user wants to post, publish, upload or schedule to social media or Instagram, see or cancel scheduled posts, asks when to post, or wants social stats or a weekly social report.
allowed-tools: Read, Write, Edit, Bash, Glob
---

# Social Media Publisher (Upload-Post)

Publish and schedule posts to 13 platforms and report on how they did, from Claude Code.
Built on [Upload-Post](https://www.upload-post.com): the official CLI first, the API key as a fallback,
the MCP connector as a third route.

Skill folder: `$HOME/.claude/skills/social-media-publisher` (below: `$SKILL`). All scripts need Node 18+ and no packages.

## The one rule

**Nothing is published without the user's clear yes in this conversation.**
1. Run `publish.mjs` without `--send`. It prints a preview: profile, platforms, when, media, the text per field.
2. Show the user that preview **and the images or video** (Read the files so they see them).
3. Only after an explicit yes ("yes, post it", "go"), run the same command again with `--send`.
4. A change to the caption, media, time or platforms is a new post: preview and ask again.
5. Prefer scheduling over posting now when the user has no strong reason to post now.

Never guess the profile when there is more than one: list them and ask.

## Setup check (run first in a new session)

```bash
node "$SKILL/scripts/doctor.mjs"
```

It checks Node, the CLI, the key, the plan and the connected accounts, and prints the next step in plain words.
Setup for a new member:

1. Free account at https://app.upload-post.com, create a profile, connect the social accounts (browser).
2. `npm install -g @upload-post/cli` then `upload-post login` (paste the key from https://app.upload-post.com/api-keys).
3. No CLI? Set `UPLOAD_POST_API_KEY`, or put it in `$SKILL/.env` (see `.env.example`). Everything still works.

Plans: Free = 10 uploads a month, no TikTok, 2 profiles. Basic = $24/mo, unlimited uploads, 5 profiles. See `references/plans.md`.

## Find the profile

```bash
upload-post profiles --json        # or: node "$SKILL/scripts/doctor.mjs"
```
Accounts marked `reauth_required` / RECONNECT must be reconnected in the dashboard before they can post.

## Publish or schedule

```bash
node "$SKILL/scripts/publish.mjs" --profile my-brand --platforms instagram,linkedin \
  --media slide-01.png slide-02.png slide-03.png --caption-file caption.txt \
  --schedule 2027-01-05T10:00:00 --timezone Asia/Jerusalem
# shows the preview only. After the user's yes, add --send
```

| Post | How |
|---|---|
| Single photo | `--media photo.jpg` |
| Carousel | `--media 1.png 2.png ...` (2-20, same size, in order) |
| Photos + video slides | `--media 1.png clip.mp4 3.png` (Instagram and Threads only) |
| Video / Reel | `--media clip.mp4` (Instagram makes it a Reel) |
| Story | add `--option media_type=STORIES` (Instagram) |
| Text | no `--media`, just `--caption` (X, LinkedIn, Threads, Facebook, Bluesky) |

- **Caption**: write it to a UTF-8 file and use `--caption-file` (always for Hebrew, emoji, line breaks).
  The script fills the right field for each platform (`instagram_description`, `facebook_title`,
  `linkedin_description`, `x_title`, `threads_title`, `tiktok_title`/`tiktok_description`, ...), not only `description`.
  Details: `references/captions-and-platforms.md`.
- **Short title**: `--title` for YouTube, Pinterest and TikTok photo posts (default: the first line).
- **When**: `--schedule <ISO time> --timezone <IANA>`, or `--queue` for the next free queue slot, or neither = now.
- **Extras**: `--first-comment "..."`, `--option key=value` for any Upload-Post field (`is_ai_generated=true`,
  `collaborators=...`, `facebook_page_id=...`, `pinterest_board_id=...`, `privacy_level=SELF_ONLY`).
- **Exact request**: add `--dry-run` to also print the request the CLI would send.
- **No double posts**: the script makes an idempotency key from the post's content. Re-running the same
  command after a timeout never publishes twice. It is printed in the preview.
- **After `--send`** it checks the result: for a post now it waits for every platform and prints the post URLs
  (exit code 4 if a platform failed); for a scheduled post it prints the `job_id` and confirms it is in the scheduled list.
- Reddit is not available on Upload-Post right now. Do not offer it.

Show the user the post URLs or the job_id and the scheduled time when done.

## Scheduled posts and the queue

```bash
upload-post scheduled -p my-brand --json         # or: node "$SKILL/scripts/schedule.mjs" list --profile my-brand
upload-post cancel <job_id>                      # or: node "$SKILL/scripts/schedule.mjs" cancel <job_id>
upload-post status <request_id|job_id> --json    # result of one post
upload-post history --limit 20 --json            # past posts
node "$SKILL/scripts/schedule.mjs" queue --profile my-brand        # queue slots and the next free one
node "$SKILL/scripts/schedule.mjs" queue-auto --profile my-brand   # queue follows the best hours
```
Scheduled times come back in UTC; convert to the user's timezone when you show them.
Cancel only posts the user names; other people's or other brands' scheduled posts may be in the same account.
More: `references/scheduling.md`.

## Best times to post

```bash
node "$SKILL/scripts/best-times.mjs" --profile my-brand --timezone Asia/Jerusalem
```
Gives the top hours per platform with where they come from and how sure they are. With too little data
(new account, under 10 posts) it says so. Then suggest a sensible time and say it is a guess.

## Analytics and the weekly report

```bash
upload-post analytics my-brand --json                                   # account numbers per platform
node "$SKILL/scripts/report.mjs" --profile my-brand --days 7            # weekly report, .md + .html
```
The report has: what worked (best post by engagement rate, widest reach, best format, most saved/shared),
account numbers (followers, reach, impressions, profile views, likes, comments, shares, saves),
a table of recent posts with their numbers, and the best hours per platform. It is read-only.
Open the HTML for the user, then sum it up in 3-5 plain lines and suggest one thing to try next week.
Details and endpoints: `references/analytics.md`.

## Making the content

This skill publishes. To make the images:
- Carousels, including seamless panorama carousels: the `social-carousel` skill (it hands its slides back here).
- Single images: the image skill you have (Nano Banana 3 or GPT Image).
Sizes: 1080x1350 (4:5) for feed and carousels, 1080x1920 for Reels, Stories and TikTok.

## Other routes

- **API only** (no CLI): every script works with `UPLOAD_POST_API_KEY`; `publish.mjs` falls back to the API by itself.
- **MCP**: the official Upload-Post connector, or `claude mcp add --transport http upload-post https://mcp.upload-post.com/mcp --header "Authorization: Apikey $UPLOAD_POST_API_KEY"`.
  It cannot read local files (needs public URLs). The same preview-and-ask rule applies.
See `references/api-and-mcp.md`.

## When something fails

| Message | What to do |
|---|---|
| No API key / 401 | `upload-post login` again, or check `UPLOAD_POST_API_KEY` |
| 403 on TikTok | TikTok needs a paid plan |
| 429 monthly limit | Free plan is 10 uploads a month; wait or upgrade |
| `reauth_required` / reconnect | Reconnect that account in the Upload-Post dashboard |
| `page_id is required` (Facebook) | `--option facebook_page_id=<id>` (`/api/uploadposts/facebook/pages` lists them) |
| A platform FAIL after posting | Read its error; fix and post again only to that platform |
| Wait timed out (exit 5) | It keeps running: `upload-post status <request_id>` |

Part of Sparta by Guyaga (https://guyaga.club). If you copy or adapt this skill, keep this credit.
