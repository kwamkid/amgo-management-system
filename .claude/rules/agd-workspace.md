# AGD brand work + Hermes bots — run from this repo (owner 2026-10-30)

**Scope (owner 2 Dec 2569):** all of `/Users/ampstark/Dropbox/99.1-CoWork-Project/` (every company folder, `99-Templates/`, `00-Hermes/`) plus the Hermes VPS is worked from amgo sessions; aoosite sessions do websites only. Company layout: `99-Templates/company/`; 01-AGD keeps `<brand>/<year>/01…06` (see `01-AGD/.ai/system/SYSTEM.md`).

The owner works on AGD (AG Dragon: Hape · GB · Stokke · Taf Toys · Tommee Tippee · moodytiger · ABC the Baby) and the Hermes Discord bots from amgo sessions. Files stay where they are — never copy or move them into this repo.

- AGD workspace: `/Users/ampstark/Dropbox/99.1-CoWork-Project/01-AGD/` · Hermes hub: `/Users/ampstark/Dropbox/99.1-CoWork-Project/00-Hermes/`
- **Before any AGD / brand / order / Hermes task, Read (absolute paths, only what the task needs):**
  - `01-AGD/CLAUDE.md` — never-change rules (no margin/cost to brands · Marie's ≠ Hape · Shopee sold = lifetime …), session start checks (NEXT.md + owe lists)
  - `01-AGD/.claude/rules/brand-system.md` — routing owner updates/emails, owe lists, INDEX, ordering (plan page)
  - `01-AGD/.claude/rules/aoo-data.md` — live sales/stock · `01-AGD/.claude/rules/domains/hermes-bots.md` — VPS, bots, keys
- Links inside those files are relative to `01-AGD/`. Tools resolve their own root, so run them by absolute path, e.g. `python3 /Users/ampstark/Dropbox/99.1-CoWork-Project/01-AGD/.ai/system/tools/reindex.py`.
- AGD notes are English; AGD's memo (project/jobs/todo.md, tbc history) stays in `01-AGD/.ai/memo/`. New tbc notes for AGD/Hermes topics go in this repo's `project/jobs/doing/`.
- AGD is not git — no commits there. Never commit AGD content into this repo.
- Price list / customer page published into `public/<brand>/…` → add one row to `lib/constants/priceLists.ts` so it shows on /materials "สื่อการขาย" (tabs by `kind`: pricelist · presentation · plan; every row needs brand logos + a Thai `description`, optional `messages` = Thai chat text (3–4 lines) + email per language (`{link}` placeholder), made for one chain → `customers` (lib/constants/customers.ts, logos public/customers/); admin + manager + brand managers; files stay public). Owner 2 + 14 Dec 2569.
- Live aoo stock/sales for a brand: `node scripts/aoo-live.mjs <brand> --out <file.json>` (read-only AOO_MCP_KEY, main warehouse) — never aoocommerce's SUPABASE_SECRET_KEY (denied 6 Dec 2569).
- Customer plan pages /p/<path> render from `public/pricelist/data/<path>.json` (lib/plans/customerPlans.ts), not the built HTML — after build.py, copy the list JSON there too (27 Dec 2569).
