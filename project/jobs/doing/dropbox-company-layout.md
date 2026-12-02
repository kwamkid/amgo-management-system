# 🗂 Dropbox company folders → one template — 2026-11-29

> Template `Dropbox/99.1-CoWork-Project/99-Templates/company/` (function folders → work folders; `07-finance` 🔒 cost · `08-people` 🔒 salary; AI files in hidden `.ai/`). Human guide `99-Templates/README.md`. Move tool `99-Templates/.ai/reorg.py <root> <map.json> [--apply]` (depth-aware link rewrite; dry-run first). The aoosite copy of this topic was merged here on 2 Dec 2569 (owner: aoosite = websites only).

<!-- toc -->
**Contents** (1)
- Resume note
<!-- /toc -->

- [x] Template + README created
- [x] 02-ADF · 02-Joolz · 04-CodeLab · 07-NerdMarTech moved to the template (29 Nov)
- [x] 01-AGD final layout (owner 30 Nov 2569, after trying the function layout and finding it too deep): `01-AGD/<NN-brand>/<year>/{01-order-forms 02-invoices 03-brand-material/{01-pricelist 02-catalog 03-test-reports} 04-our-catalog 05-our-pricelist 06-research}` · `<brand>/media/` (_bot, product photo sets) · Claude scripts in `<brand>/.ai/data/<year>/` · abcthebaby standing material at top (logo-ci · character · สคบ · media) · `30-company/<year>/{income,freight}` + `our-story/`. Map `99-Templates/.ai/agd-map-v2.json`: 50 moves, 79 refs by reorg.py + 42 short brand-relative paths by regex. (Round 1 map `agd-map.json` is superseded.)
- [x] hermes-sync.sh new rules, Dropbox + VPS `/root/hermes-sync.sh` (backup `.bak-20261129`); `- **/.ai/data/**` excluded for all bots; EDITH_DOCS never 01-order-forms · 02-invoices · 03-brand-material/01-pricelist
- [x] Edith/Friday SOUL paths, Dropbox `00-Hermes/souls/` + VPS (backup `SOUL.md.bak-20261130`)
- [x] serve.mjs (order-plan) · import-sources.py · reindex.py (.ai/data summarised) · aoo-images.mjs + hape-web-images.sh · SYSTEM.md · brand-system.md · CLAUDE/AGENTS · hermes-bots.md · _brand-template · IMPORTED.md · gb/hape/tommeetippee hubs
- [x] amgo `.claude/rules/agd-workspace.md`: scope line (whole 99.1-CoWork-Project worked from amgo) + AGD memo path → `01-AGD/.ai/memo/` (2 Dec)
- [x] First full sync verified 2 Dec: Edith has 0 files in 01-order-forms / 02-invoices / 01-pricelist / .ai/data / 2-order; Friday has Stokke + TT years, no Hape; Jarvis has all
- [ ] Delete stale old-name copies in the bots' knowledge folders on the VPS — **waiting for the owner's "ใช่"** (rclone keeps files that became excluded; no secrets, only duplicates). Base `/docker/hermes-agent-eziz/data/profiles/<bot>/workspace/knowledge/01-AGD/`:
  - edith: `06-tommeetippee/2026/06-our-decks` · `02-hape/2026/{06-our-decks,07-research,05-test-reports,04-brand-materials}`
  - friday: `06-tommeetippee/2026/{06-our-decks,03-price-lists}`
  - jarvis: `06-tommeetippee/2026/{06-our-decks,03-price-lists}` · `02-hape/2025/03-price-lists` · `02-hape/2026/{06-our-decks,07-research,03-price-lists,05-test-reports,04-brand-materials}`
  - then run `/root/hermes-sync.sh` (or wait for the 15-min cron) and re-list to confirm only new names remain
- [ ] `hermes-bots.md` doing file line 11 still points at `01-AGD/memo/todo.md` (now `01-AGD/.ai/memo/todo.md`) — fix when that topic is next open

## Resume note
Resume at: ask the owner "ใช่" for the stale-folder delete above, delete on the VPS (`ssh -i ~/.ssh/hermes_vps root@72.60.237.40`), re-verify, tick.
### Gotchas
- reorg.py rewrites only .md/.html/.css/.js/.py/.json/... inside the root it is given — not .mjs/.sh, not 00-Hermes, not the VPS.
- Short paths in brand notes (`2026/04-brand-materials/…`) are not caught by reorg.py; regex them separately.
- `.ai/**` is synced to bots → `.ai/data` must stay excluded in hermes-sync.sh.
- rclone filters are first-match and excluded files are not deleted on the bot side (no `--delete-excluded`) → after any rename, clean the old names by hand.
- Deploy sync rules to the VPS BEFORE moving files, so cost files never leak to Edith.
- `_brand-template/_inbox` is still the old inbox name (not touched).
- Plain string replace breaks relative links and teaching pages with example folder names — use reorg.py.
### Read first
`99-Templates/company/CLAUDE.md` · `01-AGD/.ai/system/SYSTEM.md` (brand folder tree)
