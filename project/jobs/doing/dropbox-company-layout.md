# 🗂 Dropbox company folders → one template — 2026-11-29

> Template `Dropbox/99.1-CoWork-Project/99-Templates/company/` (function folders → work folders; brands as subfolders inside each function; `07-finance` 🔒 cost · `08-people` 🔒 salary; AI files in hidden `.ai/`). Human guide `99-Templates/README.md`. Move tool `99-Templates/.ai/reorg.py <root> <map.json> [--apply]` (depth-aware link rewrite; dry-run first).

<!-- toc -->
**Contents** (1)
- Resume note
<!-- /toc -->

- [x] Template + README created
- [x] 02-ADF moved (pricing/cost xlsx → 07-finance; bot sync path → `02-ADF/.ai/BRAND-MOOD-AND-TONE.md`)
- [x] 02-Joolz moved (brands joolz / choojai; margin calculator → 07-finance)
- [x] 04-CodeLab moved (3,597 files, 161 path fixes, fonts/logo links verified)
- [x] 07-NerdMarTech moved (5,593 files, 147 path fixes; projects → `09-operations/projects/`; each project keeps its own 00-Context; `project/` stays at root)
- [ ] 01-AGD: owner will come back — rework so each brand has a function layout similar to the template (today brand → year → kind). Must update with it: `00-Hermes/hermes-sync.sh` + `/root/hermes-sync.sh` (EDITH_DOCS, brand paths), Edith/Friday SOULs, `01-AGD/.ai/system/SYSTEM.md`, `.claude/rules/brand-system.md`, `reindex.py`, order-plan tools in `02-hape/2026/99-data/`, amgo `.claude/rules/agd-workspace.md`. Show the owner the move list first.
- [ ] `hermes-bots.md` doing file line 11 still points at `01-AGD/memo/todo.md` (now `01-AGD/.ai/memo/todo.md`) — fix when that topic is next open (other topic's file).

## Resume note
Resume at: AGD rework — only when the owner asks; start by proposing the per-brand function layout and the move list.
### State
Text backups of each moved company are in this session's scratchpad (temporary). Codex system skill `imagegen` still defaults to `output/imagegen/` — a Codex run inside a company folder may recreate a top-level `output/`; file it into `04-marketing/…`.
### Gotchas
Plain string replace breaks relative links (`../../02-Assets`) and teaching pages that show example folder names — use reorg.py (skips paths that don't exist and names shadowed by a closer folder of the same name).
### Read first
`99-Templates/company/CLAUDE.md`
