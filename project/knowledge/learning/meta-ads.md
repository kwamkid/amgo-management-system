# Meta Ads — traps and techniques

> Lessons from running Meta ads through the meta-ads MCP + Ads Manager · newest at the bottom · append-only via `/memo`

<!-- toc -->
**Contents** (1)
- 2026-12-03 — Boosting an existing post on a new-experience Page
<!-- /toc -->

---

## 2026-12-03 — Boosting an existing post on a new-experience Page
- A Page can show two IDs: post URLs use the profile ID (Tommee Tippee Thailand: `61575126301619`), ads use the Page ID (`660941587091889`). Same Page.
- MCP `object_story_id` = `<page_id>_<post_id>` failed at publish with error 3858759 "post not owned by page", even with the correct ID (the post list in Ads Manager shows the same ID).
- Fix: build campaign + ad set + ad via MCP, then in Ads Manager (Chrome) open the ad → Identity = the Page → **Change post** → pick the post from the list → Publish. Selecting it through the dialog works.
- Thailand ad sets need `regional_regulation_identities` (`universal_beneficiary` + `universal_payer`, error 3858634). Candidates come back in the activate error. AGD ads: AG Dragon Co., Ltd. `1854789252187703` for both (owner choice).
- `video_feeds` in `facebook_positions` is deprecated → the ad set create is rejected.
- A Page owned by another business (Mayborn) can still be advertised from the AGD ad account if the user has full Page access; adding it to AMGO is blocked when the Page is linked to that business's dataset (never unlink it).
