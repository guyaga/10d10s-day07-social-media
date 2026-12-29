# Scheduling, the queue and best times

## Schedule at a time
`--schedule 2027-01-05T10:00:00 --timezone Asia/Jerusalem` (any IANA zone; default is the computer's zone).
Up to 365 days ahead. The answer is a `job_id`. The scheduled list shows times in UTC.

```bash
upload-post scheduled -p my-brand --json          # CLI
node scripts/schedule.mjs list --profile my-brand  # API, no CLI needed
upload-post cancel <job_id>                        # credits come back
node scripts/schedule.mjs cancel <job_id>          # cancels, then checks it is gone
```

Edit a scheduled post (time, caption) with `PATCH /api/uploadposts/schedule/<job_id>`; see
https://docs.upload-post.com/api/schedule-posts.

## The queue
Every profile has posting slots (default 09:00, 12:00, 17:00). `--queue` puts the post in the next free slot.

```bash
node scripts/schedule.mjs queue --profile my-brand        # settings + next slots
node scripts/schedule.mjs queue-auto --profile my-brand   # slots follow your best times
```

## Best times
`node scripts/best-times.mjs --profile my-brand --timezone Asia/Jerusalem`

Sources, best first: when followers are online (Instagram with 100+ followers, TikTok Business),
then the account's own recent posts (needs 10+ posts), then posts made through Upload-Post.
With too little data it says so and gives no hours. It never invents them.
