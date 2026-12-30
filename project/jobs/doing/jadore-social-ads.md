# J'adore social content + Meta ads (AGD) — doing

<!-- toc -->
**Contents** (2)
- 🟣 J'adore social posts · Meta ad #1 · ad images — 2026-12-29…30 (AGD files only, no amgo commits)
- Resume note
<!-- /toc -->

## 🟣 J'adore social posts · Meta ad #1 · ad images — 2026-12-29…30 (AGD files only, no amgo commits)
AGD notes: `01-AGD/02-hape/.ai/jadore.md` → "Paid ads (Meta)" + "Ad image recipe — approved 30 Dec 2569". Template: `02-hape/.ai/brand-book/assets/jadore/social-carousel.html` (slides ad-a…ad-d, ad-a-v…ad-d-v). AGD is not git.

- [x] 2026-12-30 CI font → DB HeaventRounded; ASMR clips, poll video, FAQ, Valentine draft, Children's Day giveaway (2 Jan) + winners template; ABC order line added to all 13 scheduled posts' footers
- [x] 2026-12-30 Meta ad #1 live: campaign 120257023322730054 (teen squeeze clip, ฿300/day, stop 2027-01-06), ad set 120257023323920054, ad 120257023329060054, advertiser AG Dragon
- [x] 2026-12-30 6 ASMR clips re-cut with ABC end card → `media/jadore/_brand/content/ads/2027-01-asmr-abc-end/`
- [x] 2026-12-30 ad image A "บีบแล้วหายเครียด" approved, 4:5 + 9:16 → `media/jadore/_brand/content/ads/2027-01-ad-images/` (scripts in `_tools/`); recipe filed in jadore.md
- [ ] Ad image B "7 แบบ เลือกไม่ถูก!" — 4:5 then 9:16, one image at a time, follow the recipe (true-scale rough via `_tools/comp2.cjs` → gen → `.fx-soft` headline + `.fx-trust` lines); old ad-b slides/scenes from the first batch are wrong scale, rebuild
- [ ] Ad image C "เรืองแสงในที่มืด" (Glow Squish 6 cm) — same process
- [ ] Ad image D "หนึบ ยืด เด้ง" — same process (owner idea: key word acts out its meaning, like the pinched "บีบ")
- [ ] Launch new creatives: upload images (4 × 4:5 + 9:16) and the 6 ABC-end ASMR videos to Meta via aoosocial tiktok-proxy URL → creatives (explicit description, SHOP_NOW → abcthebaby.com/brand/jadore/, no price, no "ทุกรุ่น") → separate ads in ad set 120257023323920054 → campaign daily_budget 100000 (฿1,000, owner approved) → ads_activate_entity → verify + Ads Manager link. Campaign stops 2027-01-06: ask owner whether to extend
- [ ] รอคุณแอม: 9 winner names on 9 Jan → fill winners post #6b (`social-carousel.html?s=kids-win&names=…`)
- [ ] รอคุณแอม: Emporium booth photo (7 Jan) → post #5
- [ ] รอ B2S: J'adore stock in B2S → post #8
- [ ] Valentine draft 78326f47 (heart squishy) — waiting to be finished/scheduled

## Resume note
Resume at: ad image B 4:5 — add a `b` layout to `_tools/comp2.cjs` (copy in `01-AGD/02-hape/media/jadore/_brand/content/ads/2027-01-ad-images/_tools/`), true cm widths, then one Higgsfield gen (gpt_image_2_6, gold-glitter style like A), show owner before 9:16.
### State
Working scripts also in session scratchpad (may be gone). Higgsfield balance 5538.74 (2026-12-30). Render: headless Chrome 1080×1500 crop 1350 (4:5) · 1080×2100 crop 1920 (9:16).
### Gotchas
Owner rejects: batch gens, wrong product scale, heavy/black headline type, boxes/outlines/dark gradients behind bottom text, stretched 4:5 as 9:16. Report credits before/after each gen. Never activate ads without approval (budget raise + launch already approved).
### Read first
`01-AGD/02-hape/.ai/jadore.md` (Paid ads + Ad image recipe)
