<p align="center">
  <img src="cover.jpg" alt="Social Media Content & Publishing" width="100%">
</p>

<h1 align="center">Day 7 — Social Media Content & Publishing</h1>
<p align="center">
  <strong>10 Days 10 Skills</strong> · Claude Code Course by <a href="https://bestguy.ai">Guy Aga</a>
</p>
<p align="center">
  <img src="https://img.shields.io/badge/Design-Gemini%203%20Pro-E63B2E?style=flat-square" alt="Gemini">
  <img src="https://img.shields.io/badge/Publish-Upload%20Post-111111?style=flat-square" alt="Upload Post">
  <img src="https://img.shields.io/badge/Level-Beginner-E8E4DD?style=flat-square&labelColor=111111" alt="Beginner">
</p>

---

## What is This?

This skill combines **design + publishing** — create branded social media graphics and post them to 11 platforms, all from Claude Code. Design once, publish everywhere.

### Two Skills in One

| Capability | What You Get |
|-----------|-------------|
| **Design** | Branded single images + multi-slide carousels using AI |
| **Publish** | Post to Instagram, TikTok, YouTube, LinkedIn, Facebook, X, Threads, Pinterest, Bluesky, Reddit, Google Business |

### What Can You Do?

```
"Create a branded Instagram post announcing our product launch and publish it"
"Design a 7-slide carousel about AI tips and schedule it for tomorrow at 10am"
"Post this image to Instagram, LinkedIn, and Twitter at the same time"
```

---

## Supported Platforms (11)

| Platform | Post Types |
|----------|-----------|
| Instagram | Feed, Stories, Carousels, Reels |
| TikTok | Videos |
| YouTube | Videos, Shorts |
| LinkedIn | Posts, Carousels |
| Facebook | Posts, Stories |
| X (Twitter) | Posts, Threads |
| Threads | Posts |
| Pinterest | Pins |
| Bluesky | Posts |
| Reddit | Posts |
| Google Business | Posts |

---

## Prerequisites

- [ ] **Claude Code** (Pro or Max subscription)
- [ ] **Gemini API Key** (already have from Day 1 — for image generation)
- [ ] **Upload Post account** (for publishing — [upload-post.com](https://upload-post.com))
- [ ] **Your brand assets** (logo + colors — from Day 6, or provide manually)

---

## Step 1: Set Up Upload Post (Publishing)

1. Go to [upload-post.com](https://upload-post.com) and sign up
2. **Pricing:** ~$25 for 5 social media channels
   - 1 channel = 1 platform for 1 brand (e.g., "My Brand on Instagram" = 1 channel)
   - 5 channels covers most setups (Instagram + LinkedIn + Facebook + TikTok + X)
3. **Connect your social accounts** in the Upload Post dashboard
4. **Get your API key** from the dashboard
5. Set it:
   ```bash
   export UPLOAD_POST_API_KEY=your-key-here
   ```

---

## Step 2: Install the Skill

### The Easy Way (Recommended)

Open Claude Code and paste:

```
Install the social-media-publisher skill from https://github.com/guyaga/10d10s-day07-social-media and help me set up my UPLOAD_POST_API_KEY for publishing to social media. I also need the GEMINI_API_KEY for image generation (I may already have it from Day 1).
```

### Manual Way

```bash
cd ~/.claude/skills/
git clone https://github.com/guyaga/10d10s-day07-social-media social-media-publisher
```

---

## How to Use It

### Create a Branded Post

```
Create an Instagram post (1:1, 1080x1080) for my brand:
- Title: "5 AI Tools You Need in 2026"
- Style: minimal, dark background, bold white text
- My brand colors: #111111, #E63B2E, #F5F3EE
- Include my logo from ~/brand-profiles/mybrand/assets/logo.png
```

### Create a Carousel

```
Create a 7-slide Instagram carousel about "How AI Saves 10 Hours/Week":
Slide 1: Hook — bold question
Slides 2-6: One tip per slide with number
Slide 7: CTA — follow for more

Use my brand colors. 1080x1350 size (4:5 vertical).
```

### Publish to One Platform

```
Post ~/social-posts/product-launch.png to Instagram with caption:
"Introducing AI Studio — create content 10x faster 🚀
#AI #ContentCreation #Launch"
```

### Publish to Multiple Platforms at Once

```
Post ~/social-posts/product-launch.png to Instagram, LinkedIn, and Twitter with this caption:
"We just launched something big. Link in bio."
```

### Schedule a Post

```
Schedule ~/social-posts/carousel/ as an Instagram carousel for tomorrow at 10:00 AM (Israel time) with caption:
"5 ways AI saves me 10+ hours every week 👇
Save this for later ↗️"
```

### Full Pipeline (Days 1, 6, 7)

```
1. Use my brand profile from ~/brand-profiles/mybrand/ (Day 6)
2. Generate a branded post image with my colors and logo (Day 1)
3. Write a caption and publish to Instagram + LinkedIn (Day 7)
```

---

## Carousel Design Tips

### The 7-Slide Framework

| Slide | Purpose | Example |
|-------|---------|---------|
| 1 | **Hook** | "90% of marketers make this mistake" |
| 2 | **Context** | Why this matters to your audience |
| 3-6 | **Value** | One numbered tip per slide |
| 7 | **CTA** | "Follow for more" / "Save this" / "Link in bio" |

### Best Sizes by Platform

| Platform | Best Size | Why |
|----------|-----------|-----|
| Instagram | 1080x1350 (4:5) | Takes up more feed space |
| LinkedIn | 1080x1350 (4:5) | Same reason |
| Twitter/X | 1200x675 (16:9) | Optimized for timeline |
| Pinterest | 1000x1500 (2:3) | Vertical performs best |

---

## Important Rules

1. **ALWAYS review image + caption before posting** — Claude will show you
2. **NEVER post without your explicit "yes"** — this is real, public content
3. **Check which accounts are connected** — know where it's going
4. **Brand consistency** — always use your colors, logo, and style
5. **Carousels > single images** — 2-3x more engagement on Instagram/LinkedIn

---

## Troubleshooting

| Problem | Solution |
|---------|----------|
| "Upload Post API key not found" | Set `UPLOAD_POST_API_KEY` in terminal |
| "No accounts connected" | Connect social accounts at upload-post.com dashboard |
| Post failed on one platform | Check that platform is connected and permissions are correct |
| Image looks wrong on platform | Check aspect ratio matches the platform (see table above) |
| Carousel not posting | Make sure all images are the same size |

---

## Links

- [Upload Post — Sign Up](https://upload-post.com)
- [Upload Post Docs](https://docs.upload-post.com)
- [Course Page — bestguy.ai](https://bestguy.ai/course/10-days-10-skills)
- [HTML Skill Guide (Hebrew)](https://bestguy.ai/course/guides/day07-social-media.html)

---

<p align="center">
  <strong>10 Days 10 Skills</strong> — Claude Code Course<br>
  <a href="https://bestguy.ai">bestguy.ai</a> · Guy Aga © 2026
</p>
