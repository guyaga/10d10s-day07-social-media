# Analytics and the weekly report

`node scripts/report.mjs --profile my-brand --days 7` writes `social-reports/<profile>-<date>.md` and `.html`:

1. **What worked**: best post by engagement rate, widest reach, best format, most saved and shared.
2. **Accounts**: followers, reach, impressions/views, profile views, likes, comments, shares, saves per platform.
3. **Posts**: each recent post with views, reach, likes, comments, shares, saves and engagement rate.
4. **Audience**: best hours per platform.

Engagement = likes + comments + shares + saves. Rate = engagement / reach (views if reach is missing).
If there were no posts in the window, the table shows the most recent posts instead and says so.

Options: `--platforms instagram,facebook`, `--max-posts 12`, `--page-id <facebook page id>`, `--out folder`.
X is left out unless you name it, because X reads use your plan's daily X allowance.

## Endpoints it uses (all read-only)
| What | Endpoint |
|---|---|
| Account numbers per platform | `GET /api/analytics/{profile}?platforms=...` (Facebook needs `page_id`) |
| Impressions over a date range | `GET /api/uploadposts/total-impressions/{profile}?start_date&end_date&breakdown=true` |
| Recent posts of an account | `GET /api/uploadposts/media?platform=&user=` |
| One post's numbers | `GET /api/uploadposts/post-analytics?platform_post_id=&platform=&user=` (100 calls / 5 min) |
| Numbers of a post made through Upload-Post | `GET /api/uploadposts/post-analytics/{request_id}` |
| Best hours | `GET /api/uploadposts/best-times?platform=&profile_username=` |
| Audience (demographics, hours online) | `GET /api/uploadposts/audience?platform=tiktok&user=` (TikTok only today) |

CLI: `upload-post analytics my-brand --json` gives the account numbers with time series.
