# Captions and platforms

Upload-Post has no single "caption" field. Each platform reads its own field, and `success: true`
only means the media was accepted, not that your text appeared. `scripts/publish.mjs` fills these for you.

| Platform | Where the caption goes | Notes |
|---|---|---|
| Instagram | `instagram_description` (wins over everything) | 2,200 chars. Feed, carousel (up to 20, photos and videos mixed), Reels, Stories (`media_type=STORIES`) |
| Facebook | `facebook_title` (+ `facebook_description` for video) | Pages only. Several Pages: `--option facebook_page_id=<id>` |
| LinkedIn | `linkedin_description` (photo/video commentary), `linkedin_title` for text posts | 3,000 chars. Mentions go in the description |
| X | `x_title` | 280 chars. Links are removed unless you have the X Links add-on |
| Threads | `threads_title` | 500 chars. Mixed photo + video carousels work |
| Bluesky | `bluesky_title` | 300 chars |
| TikTok | video: `tiktok_title` (2,200). photos: `tiktok_title` (90) + `tiktok_description` | Paid plans only |
| YouTube | `youtube_title` (100) + `youtube_description` | Video only |
| Pinterest | `pinterest_title` + `pinterest_description` | Needs `pinterest_board_id` |
| Google Business, Discord, Telegram, Mastodon | `<platform>_title` | |

`title` is always sent too, as the fallback. Reddit is not available on Upload-Post right now
(`503 reddit_unavailable`), so this skill does not offer it.

## Sizes

| Use | Size |
|---|---|
| Instagram / LinkedIn / Facebook feed and carousels | 1080x1350 (4:5) or 1080x1080 |
| Stories, Reels, TikTok, Shorts | 1080x1920 (9:16) |
| X | 1200x675 (16:9) or 1080x1350 |
| Pinterest | 1000x1500 (2:3) |

All slides of a carousel should be the same size. Instagram crops a carousel to the first slide's ratio.

## Hebrew, Arabic and emoji

Put the caption in a UTF-8 file and use `--caption-file caption.txt`. The script passes it to the CLI
without a shell, so the text arrives as written on Windows, Mac and Linux.

## Useful extra fields (`--option key=value`)

- `first_comment` (or `--first-comment`) for hashtags or a link
- `is_ai_generated=true` adds Instagram's "AI info" label
- `collaborators=user1,user2` (Instagram)
- `media_type=STORIES` (Instagram), `facebook_media_type=STORIES`
- `privacy_level=SELF_ONLY` (TikTok test post), `privacyStatus=unlisted` (YouTube)
- `share_to_feed=true`, `cover_url=https://...` (Reels)
