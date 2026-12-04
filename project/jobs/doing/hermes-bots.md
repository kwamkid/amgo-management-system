<!-- toc -->
**Contents** (5)
- 🤖 Hermes bots (Jarvis · Friday · Edith) — 2026-10-31
- 2026-11-04 — brief page + bots can update tasks
- 2026-12-02 — morning brief: counter sales + tasks by person
- 2026-12-04 — Golf gets Jarvis
- Resume note
<!-- /toc -->

## 🤖 Hermes bots (Jarvis · Friday · Edith) — 2026-10-31
- [ ] SEO/AEO accuracy: owner says amgo ranks don't match the adayfresh website project — ask what to compare against, then compare; SEO stays out of the morning brief until trusted.
- [x] Leave decisions via web work — leave_requests rows approved with approved_by/approved_at (latest 1 Dec 2569); checked 2 Dec.
- [ ] AGD backlog in /Users/ampstark/Dropbox/99.1-CoWork-Project/01-AGD/memo/todo.md "Hermes bots": brand kits Stokke/GB/Tommee Tippee · Friday aoo brand API (cost-stripped) · Higgsfield key · aoo-side `sales_summary compare`, `stock max_qty/cost_value` · abcthebaby.com tracked SEO keywords.

## 2026-11-04 — brief page + bots can update tasks
- [x] /brief page pushed 4778f74 (+ counter card, overdue tasks grouped by person, >30 days listed apart); 2 Dec snapshot saved, checked live in Chrome.
- [x] /brief checked live 2 Dec (desktop) — renders all sections.
- [ ] Owner said "สั่งซื้อ done 29/10" — ask which task: "ไฟล์ใบสั่งซื้อ C1 (Excel) 2 ใบ" and/or "ส่งใบสั่งซื้อตู้ที่ 1 — Hape".

## 2026-12-02 — morning brief: counter sales + tasks by person
- [x] Brief total/% exclude AGD pc_counter batches; counter on own line (VPS script, not git; notes 678b2e9).
- [x] Urgent tasks (≤30 days late) grouped by assignee; >30 days = stale count per person; long DMs split.
- [x] /pricelists index page (admin + srp), list in lib/constants/priceLists.ts — 4778f74, checked live.
- [x] /pricelists brand badges (Flower Monaco logo, OTHER_BRANDS) fbba3d2 · /brief per-person task stats card 3683de0 — both checked live.
- [ ] รอคุณแอม: 18 overdue tasks have no assignee (show as "ไม่มีคนรับ" in the brief) — assign them in amgo tasks.

## 2026-12-04 — Golf gets Jarvis
- [x] Golf given Discord role `Jarvis Access` (owner by hand; bot lacks Manage Roles) — Golf confirmed seeing #jarvis. Detail in 01-AGD/.claude/rules/domains/hermes-bots.md.

## Resume note
Resume at: SEO/AEO accuracy — ask the owner what to compare amgo ranks against.

### State
- All bots on Anthropic direct (Haiku, Sonnet via delegate_task). Morning brief cron 04:00 TH, Edith task DMs + Friday leave-count DM 08:30 TH. Leave approvals = web page link, no buttons (Amgo Approvals app deleted, `amgo-approvals` service disabled).

- 2 Dec 2569 morning_brief.py (backup `.bak-20261202`): daily total + % now EXCLUDE AGD `pc_counter` (dept-store counter sales keyed in batches on report day — 30 Nov had 677k in one day → brief showed ฿879k ▲519%); counter amount shown on its own line, per company `counter`/`counterSeries` in the data. "งานด่วน" = overdue ≤30 days only; older ones counted on a separate "งานค้างเกิน 30 วัน" line. Same day (backup `.bak-20261202b`): urgent tasks listed BY PERSON (nickname, count, top 3 + "+N", "ไม่มีคนรับ" for unassigned) so the owner can chase; stale line shows per-person counts; `send()` splits >1900-char messages on line breaks instead of truncating.

### Gotchas
- `hermes insights` ignores `-p`; read state.db directly on the host. Config via `hermes -p <bot> config set`; SOUL/config change needs `hermes gateway restart`.
- Secrets: clipboard → `/root/.<name>_key` (600) → profile `.env`; never echo.

### Read first
- /Users/ampstark/Dropbox/99.1-CoWork-Project/01-AGD/.claude/rules/domains/hermes-bots.md · VPS scripts /root/morning_brief.py, /root/edith_reminders.py, /root/credit_report.py
