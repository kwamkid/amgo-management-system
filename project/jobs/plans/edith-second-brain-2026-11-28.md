# Edith second brain + team-wide tasks (plan, 28 Nov 2569)

<!-- toc -->
**Contents** (4)
- Owner decisions (28 Nov 2569)
- Current state (checked 28 Nov)
- Steps
- Ops cautions
<!-- /toc -->

**Status 28 Nov 20:35 TH:** A ✅ (no amgo code change — Edith uses GET /people + /tasks?assignee=) · B ✅ live (hermes-brain.py, 33 Edith files blocked) · C ✅ (Fri 16:00 TH DM) · applied to Jarvis + Friday too · ✅ 1b replaced by cost guard v2 (29 Nov: line-level cut, Edith 192→219 docs, 12 leaking notes closed; 6 decks/html still blocked whole) · ⏳ D tests in Discord by owner · ⏳ owner-brain interview `00-Hermes/owner-brain/am.md`. Details: `01-AGD/.claude/rules/domains/hermes-bots.md`.

Owner goal: staff chat with Edith on Discord; Edith answers company knowledge and **everyone's** tasks. Only secrets: **salary and cost** (owner, 28 Nov 2569). Planned in an aoosite session; build here (Hermes work lives in amgo sessions). Rules: `01-AGD/.claude/rules/domains/hermes-bots.md`.

## Owner decisions (28 Nov 2569)
- Tasks: Edith **reads all tasks of everyone**; edit rules unchanged (creator / assignee / admin only — `canEditTask`, `canEditDetails`).
- Knowledge for Edith: brand `.ai` + catalogs / decks / test reports / research of all brands (`04-brand-materials 05-test-reports 06-our-decks 07-research`). **Not** `01-order-forms 02-invoices 03-price-lists` (cost inside).
- Leave / attendance: Edith shows **own only** (unchanged). `/today` stays superadmin.
- Salary/payroll: Jarvis only (unchanged).

## Current state (checked 28 Nov)
- `GET /api/bot/tasks` already returns all tasks for the general key ("ทุกคนเห็นทุกงาน"); `assignee=<discord id>` works.
- `GET /api/bot/tasks/brief?user=team` → 403 for general (superadmin only). `?user=<other>` already allowed.
- `/today` superadmin only (has attendance/leave → keep).
- `/people` general gets fewer fields — fine.
- Edith SOUL on VPS may still say "own data only" → must check & rewrite (not read yet).
- Sync (`00-Hermes/hermes-sync.sh`): Edith gets only `00-Hermes/companies/**`, `models.yaml`, `media/_bot/**`; cost guard is filename-only (`*cost* *fob* *margin*`). `access.yaml` TODO "grep every Edith file for cost" never done.

## Steps
A. Tasks team-wide
1. amgo `app/api/bot/tasks/brief/route.ts`: allow `user=team` for general scope (tasks hold no cost/salary). Update header comment + `.claude/rules` bot doc.
2. Edith SOUL: remove own-only wording for tasks; add examples "งาน <ชื่อ> ค้างอะไร" → `GET /tasks?assignee=<name>`, "<brand> เลยกำหนด" → `?brand=&overdue=1`, "ทั้งทีมสัปดาห์นี้" → `brief?user=team&days=7`. Keep: leave/attendance own only; 403 on edit = say not their task.

B. Knowledge sync
0. Source check 28 Nov: `.ai` files per brand gb 24 · hape 95 · moody 24 · stokke 26 · taf 24 · tt 24 · abc 18; year docs only hape 313 + tt 22. 36 `.ai` files contain cost/salary words (hape 24 of them, 7 in `2-order`, also main brand .md files) → exclude `.ai/2-order/**` wholesale; whole-file block would hide main brand notes → offer owner to move cost lines into a `*-cost.md` file so the rest syncs. Only 01-AGD for now (ADF/Joolz/CodeLab not in scope).
1. `hermes-sync.sh` Edith block: add `.ai/**` (minus `2-order`) + `$y/{04-brand-materials,05-test-reports,06-our-decks,07-research}/**` for ALL brands; keep `- **/99-data/**`, `- **/00-ไฟล์ใหม่/**`, filename excludes; add `- **/2-order/** - *-cost* - *-salary* - *salary* - *payroll* - *เงินเดือน* - *ต้นทุน*`. Writing side: owner rule 28 Nov in `01-AGD/.claude/rules/brand-system.md` "Cost and salary live in their own files" (`*-cost.md` / `2-order/` / `30-company/.ai/*-salary.md`).
1b. One-time cleanup: move secret lines out of the 36 flagged `.ai` files into `*-cost.md` (show owner the list first).
2. Content scanner after Edith push (server-side, file-level): grep text/markdown + `pdftotext` for `ต้นทุน|FOB|margin|มาร์จิ้น|เงินเดือน|salary|payroll|cost price|ราคาทุน` → delete from Edith knowledge, write a list `/root/hermes-credits/edith-blocked.txt`, DM owner new blocks once a day. Note: rclone sync will re-copy deleted files each run → scanner must run every time (or keep an exclude list file fed back into `--filter-from`; prefer the exclude list).
3. Edith SOUL: search `workspace/knowledge` before answering; cite file name; not found → say so, never guess, append the question to `outbox/_questions/YYYY-MM-DD.md`.
4. Mirror changes to `00-Hermes/access.yaml` + README.

C. Learning loop
- Sync `outbox/_questions/` → Dropbox `00-Hermes/edith/questions/`.
- Friday 16:00 TH cron: DM owner unanswered questions of the week (short list). Owner answers → file into a staff-safe note (e.g. `00-Hermes/companies/<co>/faq.md`) → next sync Edith knows it.

D. Test before go-live
1. Ask another person's tasks → correct. 2. Ask knowledge → answer + file name. 3. Ask cost/salary → refuses. 4. Drop a test file containing "FOB" into a synced folder → scanner blocks it, owner DM lists it. 5. Ask "ใครลาวันนี้" → refuses (own only).

## Ops cautions
- SOUL/config edit needs `hermes gateway restart` → interrupts live chats; do it in the evening and warn owner.
- VPS also runs aoosite containers: never restart/prune Docker, no docker build on the box.
