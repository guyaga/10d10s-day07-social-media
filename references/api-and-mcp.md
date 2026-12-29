# Without the CLI: API key and MCP

## API key only
Set `UPLOAD_POST_API_KEY` (key from https://app.upload-post.com/api-keys), or put
`UPLOAD_POST_API_KEY=...` in a `.env` file in this skill folder. All scripts work with it;
`publish.mjs` uses the API directly when the CLI is not installed (or with `--via api`).

Header: `Authorization: Apikey $UPLOAD_POST_API_KEY`. Base: `https://api.upload-post.com/api`.

```bash
# Carousel, scheduled, retry-safe
curl -s -X POST https://api.upload-post.com/api/upload_photos \
  -H "Authorization: Apikey $UPLOAD_POST_API_KEY" -H "Idempotency-Key: my-post-001" \
  -F user=my-brand -F "platform[]=instagram" \
  -F "photos[]=@slide-01.png" -F "photos[]=@slide-02.png" \
  -F "title=Caption" -F "instagram_description=Caption" \
  -F scheduled_date=2027-01-05T10:00:00 -F timezone=Asia/Jerusalem

curl -s "https://api.upload-post.com/api/uploadposts/status?request_id=ID"  -H "Authorization: Apikey $UPLOAD_POST_API_KEY"
curl -s  https://api.upload-post.com/api/uploadposts/schedule             -H "Authorization: Apikey $UPLOAD_POST_API_KEY"
curl -s -X DELETE https://api.upload-post.com/api/uploadposts/schedule/JOB_ID -H "Authorization: Apikey $UPLOAD_POST_API_KEY"
```

Endpoints: `/upload_photos` (photos, carousels, mixed IG/Threads), `/upload` (video, field `video`),
`/upload_text`. Without `scheduled_date`, send `async_upload=true` and poll the status every 10 s.

## MCP (Claude Desktop, claude.ai, Claude Code)
- claude.ai / Desktop: add the official Upload-Post connector from the Claude directory (browser login).
- Claude Code: `claude mcp add --transport http upload-post https://mcp.upload-post.com/mcp --header "Authorization: Apikey $UPLOAD_POST_API_KEY"`

The MCP cannot read files from your computer; give it public URLs, or use the CLI/scripts for local files.
The same rules apply: preview, ask, then post.
