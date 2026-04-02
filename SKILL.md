---
name: social-media-publisher
description: Design branded social media content and publish to 11 platforms (Instagram, TikTok, YouTube, LinkedIn, Facebook, X/Twitter, Threads, Pinterest, Bluesky, Reddit, Google Business) using Upload Post API. Create single images with Gemini 3 Pro and carousels with inference.sh. Use when the user wants to create and publish social media posts, design carousels, schedule posts, or manage multi-platform publishing.
allowed-tools: Read, Write, Edit, Bash, Glob
---

# Social Media Content & Publishing

Design branded social media graphics and publish to 11+ platforms — all from Claude Code.

## What This Skill Does

Two capabilities in one:
1. **Design** — Create branded posts (single images + carousels) using AI
2. **Publish** — Post to 11 social platforms via Upload Post API

## Setup

### Part A: Design Tools

**Already installed from Day 1:** You need `GEMINI_API_KEY` for image generation.

**For carousels**, install inference.sh CLI:
```bash
npx skills add inference-sh/skills@agent-tools
infsh login
```

**Brand assets needed:**
- Your brand logo (PNG, transparent background)
- Brand colors (hex codes)
- Brand style description

If you did Day 6 (Web Intelligence), you already have a brand profile with all of this.

### Part B: Publishing — Upload Post

1. **Sign up** at [upload-post.com](https://upload-post.com)
2. **Pricing:** ~$25 for 5 brands (each brand can connect up to 11 channels/platforms)
   - Each "brand" can connect up to 11 platforms (Instagram, TikTok, YouTube, LinkedIn, etc.)
   - Example: 1 brand = Instagram + LinkedIn + Facebook + TikTok + X + Threads + Pinterest + more
3. **Connect your social accounts** in the Upload Post dashboard
4. **Get your API key** from the dashboard
5. **Set the key:**
   ```bash
   export UPLOAD_POST_API_KEY=your-key-here
   ```

### Supported Platforms

| Platform | Post Types |
|----------|-----------|
| **Instagram** | Feed, Stories, Carousels, Reels |
| **TikTok** | Videos |
| **YouTube** | Videos, Shorts |
| **LinkedIn** | Posts, Carousels |
| **Facebook** | Posts, Stories |
| **X (Twitter)** | Posts, Threads |
| **Threads** | Posts |
| **Pinterest** | Pins |
| **Bluesky** | Posts |
| **Reddit** | Posts |
| **Google Business** | Posts |

---

## Workflow 1: Create a Branded Post

### Step 1: Define Your Brand

Tell Claude your brand details (or reference your Day 6 brand profile):
```
My brand colors are:
- Primary: #111111 (black)
- Accent: #E63B2E (red)
- Background: #F5F3EE (off-white)

My logo is at: ~/brand-profiles/mybrand/assets/logo.png
Style: minimal, modern, Swiss-design
```

### Step 2: Generate the Image

```
Create an Instagram post (1:1) announcing our new product launch.
Title: "Introducing AI Studio"
Subtitle: "Create content 10x faster"
Use my brand colors and include the logo.
Save to ~/social-posts/product-launch.png
```

Claude uses Gemini 3 Pro (nano-banano-pro skill from Day 1) to generate the image.

### Aspect Ratios by Platform

| Platform | Recommended Ratio | Pixels |
|----------|------------------|--------|
| Instagram Post | 1:1 or 4:5 | 1080x1080 or 1080x1350 |
| Instagram Story | 9:16 | 1080x1920 |
| LinkedIn Post | 1:1 or 4:3 | 1080x1080 |
| Twitter/X | 16:9 | 1200x675 |
| Pinterest | 2:3 | 1000x1500 |
| Facebook | 1:1 | 1080x1080 |

---

## Workflow 2: Create a Carousel

Use the 7-slide framework for high engagement:

| Slide | Purpose |
|-------|---------|
| 1 | **Hook** — Bold claim or question that stops the scroll |
| 2 | **Context** — Why this matters |
| 3-6 | **Value** — One tip/point per slide, numbered |
| 7 | **CTA** — Follow, save, share, visit link |

```
Create a 7-slide Instagram carousel about "5 Ways AI Can Save You 10 Hours/Week"
Use my brand colors. Make it educational and shareable.
Export all slides as PNGs to ~/social-posts/carousel/
```

For HTML-based carousels with inference.sh:
```bash
infsh app run infsh/html-to-image --input '{
  "html": "<div style=\"width:1080px;height:1350px;...your html...\"></div>"
}'
```

---

## Workflow 3: Publish to Social Media

### Post a Single Image

```
Post ~/social-posts/product-launch.png to Instagram and LinkedIn with this caption:

"Introducing AI Studio — create content 10x faster with AI-powered tools.

Link in bio for early access.

#AI #ContentCreation #ProductLaunch"
```

### Post a Carousel

```
Post all images in ~/social-posts/carousel/ as an Instagram carousel with this caption:

"5 ways AI saves me 10+ hours every week 👇

Save this for later ↗️

#AI #Productivity #Tips"
```

### API Call Structure

```bash
curl -s -X POST "https://api.upload-post.com/api/upload_photos" \
  -H "Authorization: Apikey $UPLOAD_POST_API_KEY" \
  -F "user=YOUR_PROFILE_NAME" \
  -F "platform[]=instagram" \
  -F "platform[]=linkedin" \
  -F "description=Your caption here" \
  -F "photos[]=@/path/to/image.png"
```

**Multi-platform:** Add multiple `-F "platform[]=..."` to post to several platforms at once.

### Schedule a Post

```bash
  -F "scheduled_date=2026-04-15T10:00:00" \
  -F "timezone=Asia/Jerusalem" \
```

### Add First Comment (Instagram)

```bash
  -F "first_comment=Link in bio! 🔗" \
```

---

## Critical Rules

1. **ALWAYS show the image to the user before posting** — read and display it
2. **ALWAYS show the caption for approval** before posting
3. **NEVER post without explicit user confirmation** — this is real, public posting
4. **Ask which account/profile** if the user has multiple connected
5. **Verify platform selection** — confirm where the post is going
6. **Check the aspect ratio** matches the target platform

---

## Full Pipeline Example (Days 1-7)

```
1. Day 6: Build brand profile from my website
2. Day 1: Generate a branded post image with my colors and logo
3. Day 7: Create the caption and publish to Instagram + LinkedIn
4. Day 7: Create a carousel version for higher engagement
5. Day 7: Schedule the carousel for tomorrow at 10am
```

---

## Best Practices

1. **Brand consistency** — always use your brand colors and logo
2. **Platform-native sizes** — don't post a 16:9 image to Instagram (crop it to 1:1)
3. **Carousels > single images** — 2-3x more engagement on Instagram and LinkedIn
4. **Schedule, don't post immediately** — plan your content calendar
5. **Review everything** — always check image + caption before publishing
6. **Use the hook framework** for carousels — Slide 1 must stop the scroll
7. **Keep text readable** — large font, high contrast, minimal words per slide
