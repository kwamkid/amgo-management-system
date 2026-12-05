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
- [x] Stale old-name copies deleted on the VPS (2 Dec, owner "ใช่"): 15 folders across edith/friday/jarvis; sync re-run, only new names remain; Edith has 0 files under 01-order-forms / 02-invoices / 01-pricelist / .ai/data. Note: 2 Hape email notes in `.ai/5-partners/hape-hq/emails/*price-list*.md` reach Edith (link to price-list files + a few $ retail figures) — owner to decide
- [ ] รอคุณแอม: should Edith stop seeing Hape email notes `01-AGD/02-hape/.ai/5-partners/hape-hq/emails/2026-11-03-hape-kreative-idols-price-list.md` + `2026-10-26-hape-jadore-price-list-s1-s2.md` (links to price-list files + a few $ retail figures, no cost/margin)? Yes → add an exclude rule (e.g. `**/emails/*price-list*`) to EDITH filters in `00-Hermes/hermes-sync.sh` + VPS `/root/hermes-sync.sh` (backup first), delete the 2 files from edith's knowledge on the VPS, re-run sync, verify
- [ ] `hermes-bots.md` doing file line 11 still points at `01-AGD/memo/todo.md` (now `01-AGD/.ai/memo/todo.md`) — fix when that topic is next open

## Resume note
Resume at: ask the owner the Edith email-notes question (first open item); the hermes-bots.md path fix waits until that topic is open.
### State
Nothing uncommitted for this topic. VPS cleanup done and verified 2 Dec.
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
