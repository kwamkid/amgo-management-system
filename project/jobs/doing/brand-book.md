# 📘 Brand book + marketing plan skills · J'adore brand book & marketplace images — 2026-12-05, commits 4ef5e9a 781a92c 0b60514 39d0ed1

> Topic: global skills /brand-book + /marketing-plan, amgo pages /marketing/<brand>/doc/<kind>, the J'adore brand book and the Glitter Cloud Shopee image set. J'adore launch tasks (B2S, stock) stay in [jadore-launch.md](jadore-launch.md).

<!-- toc -->
**Contents** (1)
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
- [ ] รอคุณแอม: web storefront URL (link in bio + captions)
- [x] Post #3 pick-one poll 4:5 → media/jadore/_brand/content/2026-12-12-03-pick-one/03-pick-one.png (?s=pick-1). Product-only cutouts for all 8 designs via cutout-white.mjs (free) in assets/jadore/social/cut/ — 2026-12-06
- [x] Redid posts #2 + #3 in the APPROVED style (owner: first version 'not the agreed style') — wave headline + lime sub/line, real cutouts on table, contact shadows; shared assets/jadore/jadore-look.js (waveHead auto-shrinks to fit, contactShadows). Plan = top-menu full-width layout — 2026-12-06
- [ ] Owner reviews content plan; then fill §5 KPI targets + open questions; full /marketing-plan sections later
- [ ] (old) J'adore marketing plan with /marketing-plan (launch: 20 s ASMR clip, image posts, 3 ad sets A TikTok teens / B Meta parents / C gift exchange, live by ~12 Dec) — new chat
- [ ] Brand book §8 still shows the older square covers; swap in the 3:4 set (34-01…07) and re-push

## Resume note
Resume at: owner reviews content plan (https://app.amgovenger.com/marketing/jadore/doc/marketing_plan); marketplace images paused by owner 5 Dec; next build = 3:4 sets for the other C1 models via assets/jadore/marketplace-colour.html (style A) + AI hand step.
### State
39d0ed1 unpushed. Other chats' uncommitted files in the repo (import, websites, pricelists) — not ours. Higgsfield balance 107.47.
### Gotchas
Every J'adore social post uses the approved marketplace style A (34-01): wave headline + lime sub/line, real cutouts standing on flat table, white logo top-right — never bullet lists / white boxes / straight headlines (owner 6 Dec).
Owner taste: flat colours only (no gradient/glow/3D/gloss text) · real photos before AI · hand must show the product's own action · headline Mitr thin + letter-spacing on a wave, sub + lime line parallel on the same wave · images 3:4. Cutout: cutout-white.mjs (2px border ring forced bg) — white box sides need the polygon fix (boxpoly) or HF alpha merge. Higgsfield bg remover erases translucent tops and returns 2048px. Contact shadows: measure lowest opaque pixel (colour template does it in JS).
### Read first
~/.claude/skills/brand-book/SKILL.md · 01-AGD/02-hape/.ai/brand-book/jadore.md §8–10 · assets/jadore/marketplace-colour.html, marketplace-table.html
