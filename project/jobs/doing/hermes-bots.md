<!-- toc -->
**Contents** (4)
- 🤖 Hermes bots (Jarvis · Friday · Edith) — 2026-10-31
- 2026-11-04 — brief page + bots can update tasks
- 2026-12-02 — morning brief: counter sales + tasks by person
- Resume note
<!-- /toc -->

## 🤖 Hermes bots (Jarvis · Friday · Edith) — 2026-10-31
- [ ] SEO/AEO accuracy: owner says amgo ranks don't match the adayfresh website project — ask what to compare against, then compare; SEO stays out of the morning brief until trusted.
- [ ] First real leave decision via web (https://app.amgovenger.com/leaves/management) by หน่อย/กอล์ฟ — verify the row in `leave_requests` after it happens (ฟรองค์ e6bcc8ed was pending on 31 Oct).
- [ ] AGD backlog in /Users/ampstark/Dropbox/99.1-CoWork-Project/01-AGD/memo/todo.md "Hermes bots": brand kits Stokke/GB/Tommee Tippee · Friday aoo brand API (cost-stripped) · Higgsfield key · aoo-side `sales_summary compare`, `stock max_qty/cost_value` · abcthebaby.com tracked SEO keywords.

## 2026-11-04 — brief page + bots can update tasks
- [ ] รอคุณแอม: OK to commit+push the uncommitted /brief code (app/(admin)/brief/, app/api/bot/brief/, lib/services/briefService.ts, components/shared/BarList.tsx, migration 20261104090000_daily_briefs.sql already applied) — typecheck first. Push amgo (/brief page, POST /api/bot/brief, table daily_briefs already applied) — until deployed the 04:00 DM says "หน้าสรุปยังไม่พร้อม".
- [ ] Check the first real 04:00 brief on /brief (charts, mobile) after deploy.
- [ ] Owner said "สั่งซื้อ done 29/10" — ask which task: "ไฟล์ใบสั่งซื้อ C1 (Excel) 2 ใบ" and/or "ส่งใบสั่งซื้อตู้ที่ 1 — Hape".

## 2026-12-02 — morning brief: counter sales + tasks by person
- [x] Brief total/% exclude AGD pc_counter batches; counter on own line (VPS script, not git; notes 678b2e9).
- [x] Urgent tasks (≤30 days late) grouped by assignee; >30 days = stale count per person; long DMs split.
- [ ] รอคุณแอม: 18 overdue tasks have no assignee (show as "ไม่มีคนรับ" in the brief) — assign them in amgo tasks.

## Resume note
Resume at: ask the owner whether to commit+push the /brief page code (2026-11-04 section); then SEO/AEO accuracy question.

### State
- All bots on Anthropic direct (Haiku, Sonnet via delegate_task). Morning brief cron 04:00 TH, Edith task DMs + Friday leave-count DM 08:30 TH. Leave approvals = web page link, no buttons (Amgo Approvals app deleted, `amgo-approvals` service disabled).

- 2 Dec 2569 morning_brief.py (backup `.bak-20261202`): daily total + % now EXCLUDE AGD `pc_counter` (dept-store counter sales keyed in batches on report day — 30 Nov had 677k in one day → brief showed ฿879k ▲519%); counter amount shown on its own line, per company `counter`/`counterSeries` in the data. "งานด่วน" = overdue ≤30 days only; older ones counted on a separate "งานค้างเกิน 30 วัน" line. Same day (backup `.bak-20261202b`): urgent tasks listed BY PERSON (nickname, count, top 3 + "+N", "ไม่มีคนรับ" for unassigned) so the owner can chase; stale line shows per-person counts; `send()` splits >1900-char messages on line breaks instead of truncating.

### Gotchas
- `hermes insights` ignores `-p`; read state.db directly on the host. Config via `hermes -p <bot> config set`; SOUL/config change needs `hermes gateway restart`.
- Secrets: clipboard → `/root/.<name>_key` (600) → profile `.env`; never echo.

### Read first
- /Users/ampstark/Dropbox/99.1-CoWork-Project/01-AGD/.claude/rules/domains/hermes-bots.md · VPS scripts /root/morning_brief.py, /root/edith_reminders.py, /root/credit_report.py
