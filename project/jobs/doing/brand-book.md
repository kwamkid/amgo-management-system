# 📘 Brand book + marketing plan skills · J'adore brand book & marketplace images — 2026-12-05, commits 4ef5e9a 781a92c 0b60514 39d0ed1

> Topic: global skills /brand-book + /marketing-plan, amgo pages /marketing/<brand>/doc/<kind>, the J'adore brand book and the Glitter Cloud Shopee image set. J'adore launch tasks (B2S, stock) stay in [jadore-launch.md](jadore-launch.md).

<!-- toc -->
**Contents** (2)
- 🧃 Joolz brand book in amgo + export/MCP — 2027-01-01, commits ebe0391 6e046a5 cec5c2c d9ba1a8
- Resume note
<!-- /toc -->

- [x] Skills ~/.claude/skills/brand-book (SKILL · template · render.mjs · page.css · cutout-white.mjs · marketplace-crop.sh) + ~/.claude/skills/marketing-plan — 2026-12-05
- [x] amgo brand_docs table (owner ran migration 20261205100000) + /marketing/<brand>/doc/<kind> page + header buttons + scripts/brand-doc-push.mjs (uploads media to bucket brand-docs) — 4ef5e9a 781a92c 0b60514 pushed; 39d0ed1 (poster upload) local
- [x] J'adore brand book in Thai, branded page (video hero, packshots, clips, Higgsfield brief), pushed to amgo as draft — Dropbox 01-AGD/02-hape/.ai/brand-book/jadore.md
- [x] Glitter Cloud Shopee set 3:4 1200×1600: 34-01 cover (table + wave headline), 34-02 product+logo, 34-03…07 each colour with AI-added squeezing hand (+ -nohand) — media/jadore/_brand/marketplace-picks/854516 Glitter Cloud Squish/shopee/
- [x] Push 39d0ed1 (brand-doc-push uploads video posters) — pushed 0b60514..39f0e9b 2026-12-05
- [ ] รอคุณแอม: review brand book sections 4–12 → then `node scripts/brand-doc-push.mjs jadore brand_book <html> --status approved`
- [ ] รอคุณแอม: Shopee main image (the owner makes it, 5 Dec) — when it arrives, file it as shopee/34-01 and add to brand book §8
- [ ] รอคุณแอม: confirm colour names vs real stock — Hape "GREEN" Fun Cube looks yellow, "YELLOW" Gum Droppable looks orange; Thai name for 854518 Teal Green (now "สีเขียวอมฟ้า")
- [ ] Same 3:4 set (cover · product+logo · each colour + hand) for Fun Cube, Magic Orb, Spiky Orb, Gum Droppable, Cloud Dino & Unicorn, Glow Squish, 3PK — when owner says go (≈1.25 credits per colour hand)
- [ ] รอคุณแอม: lab logos (SGS/BV) on images only with written permission — ask Hape; until then text badges
- [x] J'adore content plan 8 Dec–30 Jan (3/week Tue/Thu/Sat, 24 posts, AI-first from real Hape clips) — 02-hape/.ai/marketing-plan/jadore.md, pushed draft to amgo marketing_plan — 2026-12-05
- [x] Content plan v2: month calendar (.cal in page.css) · §3 products + materials (no new shoots, owner 6 Dec) · material column · test clip #1 Kling 3.0 5s 10cr from Jadore1749 (media/jadore/_brand/content/2026-12-08-01-asmr-glitter/kling3-v1.mp4; shape drifts after 2.5s) — 2026-12-06. Credits 97.47. Costs: Seedance 2.5 5s 720p=35, 8s 1080p=128; Kling 3.0 5s=10
- [x] AI clip v2: GPT Image 2.6 recoloured start frame to flat purple (1.25cr) + Kling 3.0 start=end frame (10cr) → kling3-v2-purple.mp4, shape holds. Owner asked why AI when Hape clips exist → plan now says ASMR = Hape clip first (854516_20260928_1 = 14s purple squeeze), AI only when missing. Credits 86.22 — 2026-12-06
- [x] Post #1 done from real Hape clip: media/jadore/_brand/content/2026-12-08-01-asmr-glitter/01-asmr-glitter-9x16.mp4 (pad 9:16 flat purple + Mitr text via Chrome overlay PNG). AI v3 kling3-v3-glitter.mp4 (glitter swirl, keep pink) kept as option. TOC removed via `<!-- no-toc -->` in render.mjs. Credits 76.22 — 2026-12-06
- [x] Post #2 carousel 4 slides 4:5 → media/jadore/_brand/content/2026-12-10-02-who-carousel/ · template assets/jadore/social-carousel.html (?s=who-N, cutouts copied to assets/jadore/social/) — 2026-12-06
- [x] Channel fix (owner 6 Dec): Shopee + own web storefront only, stores not listed → carousel slides 2/4, plan #6 #18 #24, brand book §1/§4 updated + pushed — 2026-12-06
- [x] Web storefront = ABC the Baby brand page https://www.abcthebaby.com/brand/jadore/ (owner 6 Dec). Post #1 caption = long Glitter Cloud launch text with this link (owner likes long, explanatory captions; wants "ของแท้ ปลอดภัย" wording) — 2026-12-06
- [x] J'adore FB+IG page footers set in aoosocial (FB has ABC link; IG says link in bio). Hashtags from DataForSEO TH monthly volume 6 Dec: สกุชชี่ 90.5k · squishy 9.9k · ของขวัญปีใหม่ 40.5k (Dec 246k) · ของขวัญจับฉลาก 9.9k (Dec 90.5k) · สกุชชี่ของแท้ 1.6k · fidget toys 1k · squishy toy 720 · stress ball 720 · ของเล่นคลายเครียด 320 · สกุชชี่น่ารัก 170 · สกุชชี่ก้อนเมฆ 110 (skip สกุชชี่ราคาถูก: brand book) — set on post #1
- [x] aoosocial fd5d8b6 pushed + deployed (IG footer now after a blank line)
- [ ] Check abcthebaby.com/shop/search?q=J'adore Glitter Cloud actually lists buyable products (search page looked empty via curl; may be client-rendered)
- [x] Post #3 pick-one poll 4:5 → media/jadore/_brand/content/2026-12-12-03-pick-one/03-pick-one.png (?s=pick-1). Product-only cutouts for all 8 designs via cutout-white.mjs (free) in assets/jadore/social/cut/ — 2026-12-06
- [x] Redid posts #2 + #3 in the APPROVED style (owner: first version 'not the agreed style') — wave headline + lime sub/line, real cutouts on table, contact shadows; shared assets/jadore/jadore-look.js (waveHead auto-shrinks to fit, contactShadows). Plan = top-menu full-width layout — 2026-12-06
- [ ] Owner reviews content plan; then fill §5 KPI targets + open questions; full /marketing-plan sections later
- [ ] (old) J'adore marketing plan with /marketing-plan (launch: 20 s ASMR clip, image posts, 3 ad sets A TikTok teens / B Meta parents / C gift exchange, live by ~12 Dec) — new chat
- [ ] Brand book §8 still shows the older square covers; swap in the 3:4 set (34-01…07) and re-push
- [x] Post #4 ASMR Glow Squish: 854522_3to4_EN 9–15.6s (glow in dark; later frames have a stray black rectangle) + 854522_20260928 → media/jadore/_brand/content/2026-12-15-04-asmr-glow/04-asmr-glow-9x16.mp4 (15s, free, overlay via Chrome headless --default-background-color=00000000) — 2026-12-06
- [x] Post #5 gift carousel 3 slides ?s=gift-1…3 → media/jadore/_brand/content/2026-12-17-05-gift-carousel/ · 3PK box cutout assets/jadore/social/cut/854970-3pk.png (cutout-white.mjs threshold 180 removes the grey floor shadow) · "under 300" only (3PK = ฿649) — 2026-12-06
- [x] Captions #1 #4 #5 drafted into plan §5 (plan re-pushed draft) — 2026-12-06
- [ ] Next post: #6 (Sat 19 Dec) needs owner answers first (storefront URL + Shopee live date); then #7…#24 in calendar order (plan §4), each logged with ✅ in the calendar row + §5 gallery
- [x] Post #1 draft in aoosocial (FB J'adore Thailand + IG jadorethailand) https://app.aoosocial.com/posts/2595956c-b479-460d-b5e8-682f0cb4625e — 2026-12-06. AGD workspace key = ~/.config/aoosocial/api-key-agd (MCP default key is Nerd MarTech → call the client with AOOSOCIAL_API_KEY=$(cat …api-key-agd) via a node script importing aoosocial/public/mcp/aoosocial-client.mjs)
- [x] aoosocial fix d78de31 (pushed): API stores video width/height/duration → vertical 3–90s API videos post to FB as Reels. Post #1 draft now uses the ORIGINAL 3:4 Hape clip 854516_20260928_1 (owner prefers 3:4 over the padded 9:16) — 2026-12-06
- [ ] Drafts #4 #5 in aoosocial when owner says (owner prefers 3:4 originals: #4 could use 854522_20260928 3:4 as-is) (captions in plan §5)
- [ ] Captions #2 #3 were only in a lost chat → rewrite into plan §5
- [ ] รอคุณแอม: approve the redone look of posts #2 (4 slides) and #3 (poll)
- [ ] รอคุณแอม: Shopee listing live date (must be live before post #6 on Sat 19 Dec)
- [ ] รอคุณแอม: who publishes the posts — offer to schedule drafts in aoosocial
- [x] Brand doc page TOC links hung (srcdoc iframe resolved `#id` against the app URL) → `9962915` temp fix, then `305a0a4` render in-app without iframe: lib/marketing/brandDocHtml.ts + components/marketing/BrandDocView.tsx + `.aoo-doc` in globals.css (sticky TOC, mobile toggle). Tested Brand Book + Marketing Plan desktop + 390px; pushed — 2026-12-16

## 🧃 Joolz brand book in amgo + export/MCP — 2027-01-01, commits ebe0391 6e046a5 cec5c2c d9ba1a8
- [x] Joolz brand book pushed (slug joolz, approved, 28 media) → /marketing/joolz/doc/brand_book (asked by the aoosite session "ชุดสี UI และเมนูไซด์บาร์")
- [x] ebe0391 page.css extras ported (.hero.clean .gallery.wide .bb-ad .bb-logos/.bb-tile, --head-ls/--head-lh/--brand-pure theme vars)
- [x] 6e046a5 Joolz card in its own "Alpha Fresh" group on /marketing (COMPANY_GROUPS, logo public/brands/joolz.webp)
- [x] cec5c2c "ส่งออก" button (.md + picture list) + MCP amgo-dev brand_doc_list / brand_doc_get (admin keys, tested on live data: 3 docs, 27 Joolz images)
- [x] d9ba1a8 contents = floating brand-colour button + panel, full-width body (checked desktop in Chrome; phone size not seen)
- [ ] Code above not pushed (ebe0391 6e046a5 cec5c2c d9ba1a8) — owner runs /push
- [ ] รอคุณแอม: brand book pages are login-only; owner said "Public" — taken as approved; ask if a no-login public link is wanted

## Resume note
Resume at: posts #1–#5 done; waiting for owner: J'adore page in aoosocial, storefront URL, Shopee live date (before #6) (files in media/jadore/_brand/content/), plan live at https://app.amgovenger.com/marketing/jadore/doc/marketing_plan (draft).
### State
Plan md: 01-AGD/02-hape/.ai/marketing-plan/jadore.md (layout: top, {half} sections) → render.mjs → brand-doc-push.mjs jadore marketing_plan. Higgsfield 76.22 credits. Shared skill files changed outside git: ~/.claude/skills/brand-book/{render.mjs,page.css}, marketing-plan/SKILL.md.
### Gotchas
Social posts = approved marketplace style A only (wave headline, real cutouts on table) via assets/jadore/social-carousel.html + jadore-look.js. Hape clips first for ASMR (AI only when missing; Kling 3.0 10cr/5s, Seedance 2.5 35cr/5s 720p). Sales channel now = Shopee + own web storefront; stores not listed yet. #1 recipe: ffmpeg pad=1080:1920:0:240:0x9C1ACF + Chrome-rendered transparent PNG overlay (Mitr in ~/Library/Fonts). Product-only cutouts: cutout-white.mjs on pack/*.jpg (free), saved in assets/jadore/social/cut/.
### Read first
plan §3–§5 · assets/jadore/social-carousel.html · this file's open items
