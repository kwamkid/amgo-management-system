# Owner checks

> Checks only the owner can do (real shop · real money · real device). Never block closing a topic.

<!-- toc -->
**Contents** (1)
- 👁 Owner checks on real shops
<!-- /toc -->

---

## 👁 Owner checks on real shops
- Import: แป้งหมี่ opens https://amgo-management.vercel.app/import#p=STK5-stokke (after refresh) — carton boxes editable and EUR cost column visible.
- Dev tracker: on a phone, drag a card on https://app.amgovenger.com/dev/uat/aoocommerce to ไม่ผ่าน, attach a photo, save — confirms upload + push notification to you (real device + your push subscription).
- Hermes: Friday's 08:30 TH leave DM to หน่อย/กอล์ฟ and Edith task DMs arrive (Discord, not testable by a tester).
- Hermes: morning brief 04:00 TH incl. the weekly (Monday) and monthly (1st) embeds — check the Discord channel.
- aoocommerce: say "ลบตารางเก่าได้" in the aoocommerce chat to drop `uat_cases/uat_results/uat_testers` + bucket `uat-shots` (declined there until you confirm).
- Expenses: Discord — reject a test claim and mark one paid; the claimant gets an @mention in the Leave channel (or the Expense channel if set in ตั้งค่า > Discord).
- Expenses: first real SCB export — approve a real claim, ส่งออกไฟล์ SCB on /expenses/manage, upload the .txt to SCB Business Anywhere, confirm the bank accepts it (OAT, fee BEN), approve in the app, then โอนแล้ว · แนบสลิป (real bank + money).
- Order plans: on the live /import page scroll a long plan and type in search — header folds without stutter, search finds "tripp natural chair" (9779471, 9e9fdc2).
- Payroll Dec 2569 (checked 28 Dec): every deduction is 0 (SSO/tax/absence not entered) and one employee has no company with ฿0 — fix on https://app.amgovenger.com/payroll before paying.
- Voice: AirDrop "ส่งเข้า amgo.shortcut" (Mac Desktop) to the iPhone, add it, share one Voice Memo → notification "ส่งเข้า amgo แล้ว" and a recording on /tasks/voice within ~15 min. Delete the file from the Desktop after (it holds the key).
- Domains: yuttana.com — Cloudflare answers REFUSED (zone not in the account that owns emma/troy NS); add the zone + A/www/MX records there.
- Tasks: on a real iPhone open a task from /tasks — camera button offers camera + library, keyboard doesn't cover the update box; a push arrives when someone else assigns/updates your task (9507ce5, 9e3e710).
- cron-monitor: in cron-job.org disable "AMGO Tick" (3 group jobs people/web/data run since 2026-11-23 10:20).
- Dev tracker bugs/releases (2026-11-24): with a real mouse on /dev/bugs/<slug> drag a card between columns, and on /dev/releases/<slug> drag a case and a bug into a round and back out (Claude's synthetic drag worked, a real hand-drag wasn't tried). Push notifications on your phone: a tester's new bug → you; moving a bug to รอเทส → the reporter; a tester's verdict → managers + assignee.
- expenses · upload one new SCB file (after a5c18ed, 27 Nov) → SCB accepts it and "บันทึกช่วยจำ" shows the memo; if rejected, empty BCHDET [8] again (lib/services/bankTransferFile.ts batchMemo) or make it ASCII.
- agdragon-mail: Google Admin › Groups — each agdragon.co.th group has its person's personal Gmail as member; "who can post" = anyone on the web (outside senders not bounced); remove admin@agdragon.co.th + yuttana@amgovenger.com from groups (or No email), then delete the Admin AGD user to save a licence.
- edith-second-brain · bot memory (4 Dec): DM Edith "เมื่อวานเราคุยเรื่องอะไรกันนะ" → should answer from your 3 Dec summary and name the day; open https://app.amgovenger.com/bot-memory → summaries listed by person
- sidebar (9 Dec, a93f596 · never seen running — dev server was not allowed): open https://app.amgovenger.com/dashboard on desktop and phone → menus with › open their own panel with a back row; gear at the bottom opens settings; collapse to icon rail still works.
- hape-c5 decks (13 Dec, ba38d3a): open https://app.amgovenger.com/hape/hotel/family-room.html on a phone (landscape) → slides fill the screen; on desktop open the strip (T) → "บันทึกเป็น PDF" in Chrome → 16:9 pages, all slides, no controls.
- hr-edit-time (26 Dec, 418d1c3): ask หน่อย to fix one wrong checkout at https://app.amgovenger.com/reports/checkin (รายวัน → แก้เวลา) → hours in the report change; also have her pick a job function for Fah (Arisa) at /employees so schedule + pay cycle follow.
- retail-feed (26 Dec, c8b5239): open https://app.amgovenger.com/retail → GB → สต็อก: one row per product, click one → stores + "เลิกนำเข้าแล้ว"; tick → refill tab count drops; "กลับมานำเข้า" puts it back.
- retail-feed (27 Dec, c702e84 · ba8201c): phone got "แจ้งเตือนสต็อก Central" around 08:00 and tapping it opens https://app.amgovenger.com/retail; on production tick one row "ส่งของแล้ว" → moves to ทำแล้ว, undo works.
- ui-brand-book-v2 (29 Dec, f2c4d29 · 4805180): on your phone after a real check-in, /checkin shows the working-time card and "ปัดเพื่อเช็คเอาท์" swipe; success tick after check-in/out; on-time streak dots appear after 2 on-time days; confetti when approving a leave/expense.
