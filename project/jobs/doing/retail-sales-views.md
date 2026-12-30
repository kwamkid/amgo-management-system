# Retail sales views + demand columns

<!-- toc -->
**Contents** (2)
- 📈 /retail sales tabs, store stock, picking-list demand — 28 Dec 2569, commits d7361c4 eb8eaa5 7edfedc 1b9c2fb 0b605df 9
- Resume note
<!-- /toc -->

## 📈 /retail sales tabs, store stock, picking-list demand — 28 Dec 2569, commits d7361c4 eb8eaa5 7edfedc 1b9c2fb 0b605df 9d9bf66 0836829 bf7ee7e
- [x] The Mall feed moved to the VPS with auto OTP (IMAP) — knowledge/retail-feed.md
- [x] Central pop-ups closed with Esc in central_export.mjs (VPS)
- [x] Sales tabs daily/store/product, daily table, short store names, white bg (d7361c4 eb8eaa5 7edfedc) — pushed
- [x] Breadcrumb chain logo + sub-tab (1b9c2fb); picker circle + no hint line (0b605df 9d9bf66) — pushed
- [x] Store tab stock / out / days left / status (0836829)
- [x] Picking list + product-by-store: ขาย 3/7 วันล่าสุด, พีค 3/7 วัน; all retail grids in SectionCard flush (bf7ee7e) — UAT-0710
- [x] Pushed 0836829, bf7ee7e (on origin/main by 30 Dec 2569)
- [x] Daily table: "sold / stock left" per store, all chains — 07d6d6f (pushed 30 Dec 2569)

## Resume note
Resume at: nothing left — all pushed (07d6d6f).
### State
All retail code committed; tsc + eslint clean on retail files. Mobile 375px never measured (Chrome would not resize below ~606px).
### Gotchas
Local dev cache is stale when feeds post to production (data ended 26 Dec locally).
### Read first
project/knowledge/retail-feed.md (28 Dec sections)
