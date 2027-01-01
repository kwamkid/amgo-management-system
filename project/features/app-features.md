# App features — what the app can do

> By module: what it does · what it uses · limits · package · since. Customer wording, English. Not drafted yet.

<!-- toc -->
**Contents** (20)
- Correct past check-in times (แก้เวลาเข้า-ออก) — since 2026-12-26
- Website fleet: aoosite sites — since 2026-12-09
- OCPB labels: price line, brand filter, extra staff — 2026-12-03
- Morning brief page (สรุปเช้า) — since 2026-12-02
- Price list index (ใบราคา) — since 2026-12-02
- Bug reports + releases (Bug report · Releases) — since 2026-11-23
- Marketing plans per brand (แผนการตลาด) — since 2026-11-22
- Background job status board (สถานะงานระบบ) — since 2026-11-23
- Tasks on the phone + task notifications (งานของทีม) — since 2026-11-20
- Meeting recordings → tasks (เสียงประชุม → งาน) — since 2026-11-17
- UAT test cases: reference picture per step — since 2026-11-09
- Order plans: brand owners edit their own brand — since 2026-11-11
- Expenses (เบิกค่าใช้จ่าย) — since 2026-11-03
- Home screen quick actions — since 2026-11-05
- Password vault (รหัสบัญชี) — since 2026-11-05
- Internal forecast pages share saved settings — since 2026-12-04
- Brand book + marketing plan pages per brand — since 2026-12-05
- Bot memory per person (ความจำของบอท) — since 2026-12-04
- Department store stock & sales (/retail) — since 2026-12-25
- New look + app-style phone menu (brand book v2) — since 2026-12-29
<!-- /toc -->

---

## Correct past check-in times (แก้เวลาเข้า-ออก) — since 2026-12-26
HR/admin fix the in/out time of any past day from the attendance report (daily tab, "แก้เวลา"). Hours, OT and lateness are recalculated; OT past the location's closing time only when ticked; reason required and every change logged (who, old → new). Complements "fill a missed day" and "close a forgotten checkout".

## Website fleet: aoosite sites — since 2026-12-09
- **What it does:** a site in the fleet can be marked WordPress or aoosite (our Next.js sites on Vercel). aoosite sites stay on the list with an aoosite tag and keep uptime, domain and SSL expiry checks, but get no plugin update, malware scan or backup jobs and drop out of the fleet counts.
- **Uses:** web_sites.platform · /websites · /websites/jobs.
- **Limits:** the platform is set in the database (no switch on the page yet).
- **Package:** internal, not sold.

## OCPB labels: price line, brand filter, extra staff — 2026-12-03
- **What it does:** every OCPB (สคบ.) label now prints "ตรวจสอบราคา ณ จุดขาย" instead of a price (price is no longer required). Merged rounds (Hape + J'adore) get a brand switch above the grid so one brand can be ticked and printed alone. Named staff outside admin/manager (Guide) can open the labels page.
- **Uses:** label_access table (one row per extra person) · /import/labels.
- **Limits:** label_access gives labels only, never the order plan or cost.
- **Package:** internal, not sold.

## Morning brief page (สรุปเช้า) — since 2026-12-02
- **What it does:** /brief shows the daily 04:00 snapshot Jarvis builds: sales yesterday per company (dept-store counter sales shown apart, not in the total), 14-day trend, AGD brands/channels/branches/top products/low stock, late/absent/leave, overdue tasks grouped by assignee (>30 days listed separately), NEXT.md, weekly/monthly comparisons. A live table "who works in the task system" shows per person: closed 7/30 days, % on time, open, overdue, last close, and a "quiet" tag (open work, nothing closed or written in 14 days). Browse past days with arrows.
- **Uses:** Hermes VPS script /root/morning_brief.py → POST /api/bot/brief (table daily_briefs) · aoo MCP sales · amgo tasks.
- **Limits:** admin only (owner + กอล์ฟ); no cost or salary on the page. Task stats are always "now", not the brief's date.
- **Package:** internal, not sold.

## Price list index (ใบราคา) — since 2026-12-02
- 2026-12-14: became **Sales material (สื่อการขาย)** at /materials (old /pricelists redirects): tabs Price lists · catalogues / Presentations / Plans · forecast, each item a card with large brand logos, who it is for and a sentence on what it is; open, copy link, Excel.
- 2026-12-16: cards can carry ready-to-send texts — "Chat message" copies 3–4 Thai lines + the link; "Email" opens a dialog with subject + body per language (TH/EN, some ZH/JA), each with a copy button; deck links open in the chosen language.
- **What it does:** /pricelists lists every price list page in one place with the brands inside each (logo badges), who it is for, open, Excel download and copy-link to send to a customer.
- **Uses:** static pages under public/ (built from the AGD workspace); the list is lib/constants/priceLists.ts.
- **Limits:** index visible to admin + brand managers (SRP access); the price list files themselves are public to anyone with the link. A new price list needs one row added to the list.
- **Package:** internal, not sold.

## Bug reports + releases (Bug report · Releases) — since 2026-11-23
- Anyone in a dev project reports a bug with steps, expected/actual, device and up to 8 pictures, or in one tap from a failed UAT result (steps, note and pictures carried over). Bugs get numbers per project (BUG-0001) and move on a board: new · accepted · fixing · testing · closed (or won't fix, with a reason).
- When a manager marks a bug fixed, the reporter is asked to retest and answers "gone" or "still there" (with what they still see). Every move is kept in the bug's history; push notifications go to managers, the reporter and the assignee. A bug can link to its UAT case and the case lists its bugs.
- Releases: a named round per project with a goal and dates (planned · active · released); managers drag cases and bugs into it and see progress (done / total).
- Developer bots read and update bugs and releases (bot API, MCP `bug_*` / `release_*`, CLI).
- **Package:** internal, not sold.

## Marketing plans per brand (แผนการตลาด) — since 2026-11-22
- One plan per brand and period: action plan (tasks), KPI targets vs actual, key dates, post calendar.
- Actual numbers fill in daily: sales and pieces from aoocommerce, posts and followers/reach/views from aoosocial (Instagram: followers only). Admin links each brand to its aoo brand names, marketplace shops and social accounts at /marketing/settings.
- Access: admin + brand owners of that brand.

## Background job status board (สถานะงานระบบ) — since 2026-11-23
- Admin page /settings/system: a light per scheduled job and queue job type (ok · running · late · failing · never) with the last 30 runs.
- Scheduled jobs run in 3 groups (people · web · data); a failed job e-mails the owner via cron-job.org.

## Tasks on the phone + task notifications (งานของทีม) — since 2026-11-20
- Phone list grouped by urgency (overdue on a light red background), tabs ต้องทำ / กำลังทำ / เสร็จแล้ว, tap circle = done. Tapping a task opens a read view: status buttons save instantly, progress as a chat with photo upload; "แก้ไข" opens the full form.
- Quick add on the phone: title + due chips (today / tomorrow / Friday / pick) + who does it.
- Push to phones: assigned to you · someone updated your task (assignees + creator) · task closed · daily 08:30 (due today, follow-up day, appointment, overdue on day 1/3/7 then weekly). Edith (Discord) actions push too.
- Home screen "งานของฉัน" box after check-in: overdue + due today; checking in with such tasks lands on the home screen.
- Uses: Supabase tasks/task_updates, web push, central cron tick. Limit: push reaches only devices that turned notifications on.

## Meeting recordings → tasks (เสียงประชุม → งาน) — since 2026-11-17
- **What it does:** admin pastes a Plaud share link or uploads an audio file (iPhone Voice Memos .m4a, mp3, wav, ogg, webm, ≤ 50 MB) on /tasks/voice. The system transcribes it, drafts tasks (assignee, due date, brand, quote with timestamp) and waits for review: map speakers to staff, edit, accept or reject each draft; accepted drafts become normal tasks linked back to the recording. Runs in the background queue, so the page can be closed.
- **Uses:** Plaud share links · ElevenLabs Scribe (speech-to-text, webhook) · Claude Opus (batch) · private Supabase storage.
- **Limits:** admin only; audio deleted after 90 days (transcript kept); each transcription spends ElevenLabs credits (~1,240 per audio hour; credits left and per-clip usage shown on /tasks/voice, 2026-11-20). iPhone Share-Sheet shortcut "ส่งเข้า amgo" sends a Voice Memo straight in (bot key scope `voice`, 2026-11-19).
- **Package:** internal, not sold.

## UAT test cases: reference picture per step — since 2026-11-09
- Each step of a test case can carry a picture showing where to press. Testers see a small thumbnail beside the step on the board and tap it to enlarge (phone too).
- Pictures are added by developer bots (MCP `uat_upload_image`, bot API, CLI) or kept when a case is edited on the web. PNG, JPEG or WebP, up to 2 MB each.
- **Package:** internal, not sold.

## Order plans: brand owners edit their own brand — since 2026-11-11
- Staff who own a brand in the SRP Calculator (editor) can change carton quantities and see purchase cost on that brand's import order plans; other brands stay hidden. Viewers stay read-only without cost.
- Search in order plans (since 2026-11-17): type words in any order, symbols ignored (® ™ ² ⁵), Thai and English mixed — "tripp natural chair" or "set2 pink" finds the line. Stock shown = sellable stock in the main warehouse only.

## Expenses (เบิกค่าใช้จ่าย) — since 2026-11-03
- **What it does:** staff claim money they paid themselves, or ask the company to pay a supplier directly (bill/invoice attached). Pick the company first, pick the accounting category as icon tiles (auto-suggested from the description), attach up to 10 photos/PDFs. Finance approves once, exports one SCB bulk-transfer file per company, the owner approves the transfer in the SCB app, finance attaches the slip and marks it paid. Staff see each stage on their claim and get a Discord @mention when paid or rejected.
- **For finance:** stage tabs with counts (awaiting approval · awaiting bank file · awaiting transfer · paid this month), filters (search · person · company · category), detail view with large receipt gallery, edit category/details/files before paying, bulk approve, re-download any exported bank file, month-end Excel in the company's EXPENSES REIMBURSEMENT form.
- **Uses:** SCB Business Anywhere upload file (CPX Toolkit format) · Discord webhook · Supabase storage for receipts/slips/files.
- **Limits:** the bank file pays SCB accounts only (other banks are skipped and listed); no withholding tax (handled in aoo); no SMS/email to payees.

## Home screen quick actions — since 2026-11-05
- **What it does:** the first screen gives staff two big cards for what they do most: check in/out (shows whether they are in, since when, or done for the day) and expenses (shows money waiting to come back). Leave and everything else stay in the menu.
- **Limits:** staff who don't need to check in see only the expense card. If not checked in, the first open of the day still goes straight to the check-in page.

## Password vault (รหัสบัญชี) — since 2026-11-05
- **What it does:** one place for shared shop and service logins (user, password, OTP phone, note), locked per account. Admins choose who can view, edit or delete each account, one at a time or across many. People with no access do not see the account exists. Every opening, edit and permission change is logged.
- **What it uses:** paste rows straight from a Google Sheet to import, filter by platform logo, search by platform, brand, email or phone.
- **Limits:** logins are encrypted, so losing the key loses them. Someone with view access can still copy a password; change it when they leave. All admins have full access.
- **Package:** internal, not sold.


## Internal forecast pages share saved settings — since 2026-12-04
- Private pages under `/internal/` (cost/margin, only the people listed in `lib/auth/internalPages.ts`) save what the user picks (sales level, pcs/day per tier, stores, view) to the database, so every device and every allowed person sees the same numbers; shows who saved last and when.
- First page: J'adore + Pocket Money forecast `/internal/hape/jadore-pocketmoney-forecast.html` — Phase 1 (pcs, sales, store charge + VAT, cost, profit per tier per chain; month / 3 months / 1 year) and a yearly forecast with store roll-out.
- Uses: `/api/internal/state` + table `internal_page_state`. Limit: one shared copy per page (last save wins).

## Brand book + marketing plan pages per brand — since 2026-12-05
- **What it does:** /marketing/<brand> shows "Brand Book" / "Marketing Plan" buttons; each opens the brand's branded HTML page (personality, voice, wording, pillars, colours/fonts, real product photos and clips, image briefs) at /marketing/<brand>/doc/<kind>.
- **Uses:** table brand_docs (RLS marketing_can: admin every brand, brand manager = SRP access of that brand) · public storage bucket brand-docs for page media · written only by scripts/brand-doc-push.mjs from the global /brand-book and /marketing-plan skills (Markdown + HTML live in the CoWork Dropbox).
- **Limits:** read-only in the app; push refuses cost words (FOB, margin, GP, ต้นทุน, กำไร). Media URLs are public (marketing images only).
- **Package:** internal, not sold. First book: J'adore (draft).
- **Since 2027-01-01:** Joolz (Alpha Fresh) brand book, in its own company group on /marketing · full-width page with a floating contents button · "ส่งออก" downloads the book as Markdown + picture links · Claude sessions read it through the amgo-dev MCP (brand_doc_list, brand_doc_get) to write captions or use the pictures as references.

## Bot memory per person (ความจำของบอท) — since 2026-12-04
- Every night (00:45) each person's chats with Jarvis / Friday / Edith are summarised per day (topic, outcome, open items). When someone says "ต่อเรื่องเมื่อวาน" the bot pulls that person's own summaries — never anyone else's (amgo checks the Discord id).
- Admins read every summary at `/bot-memory` (filter by bot, person, 7/30/90 days).
- Uses: Hermes VPS `/root/hermes_memory.py` (Claude Haiku) → `/api/bot/memory` + table `bot_memories`. Limits: kept 90 days; today's chat appears after midnight; cost/salary words and amounts are stripped.

## Department store stock & sales (/retail) — since 2026-12-25
- **What it does:** one page per chain (Central, The Mall; B2S waiting for data) × brand (or all brands): daily sales, ฿ per bill (Central), stock per product and per store, refill plan per product / per store (days left, refill for N days), GP and discounts, estimated profit (admin). A product can be ticked "เลิกนำเข้า" so it never asks for a refill.
- **Uses:** retail_* tables fed every morning by the Hermes VPS (Central Supplier Connect Power BI exports) and by the owner's Mac (The Mall M-SIS, email OTP) · aoo product photos/prices by barcode · SRP calculator costs.
- **Limits:** sales up to yesterday; Central bills from 26 Dec 2025; The Mall rows are GP article groups, not real SKUs, and have no bills; stock below 0 = chain has not booked the goods received.
- **Package:** internal, not sold. Access: admin, manager, brand managers (own brands); GP for admin + own-brand managers.
- **Since 2026-12-27:** left-menu set "ห้างสรรพสินค้า" (แจ้งเตือน · ยอดขาย · สต็อก · เติมของ · GP · บาร์โค้ด), chain + brand as logo dropdowns, every screen has its own link, breadcrumb + Back · stock alerts in 6 tabs (out but still selling, running low, refill, out and unsold N days, dead stock, negative stock) with "ส่งของแล้ว" ticks (hidden until the store's stock moves, max 7 days) · picking list per store, for several stores at once, one brand or all brands · barcode tab per chain (The Mall group barcodes, Central product barcodes) · morning push 08:00 to admins and brand managers (out + running low, own brands).
- **Since 2026-12-30:** daily sales table shows "pieces sold / stock left" (or หมด) under each store, every chain — to see whether sales dropped because a store ran out.


## New look + app-style phone menu (brand book v2) — since 2026-12-29
- Whole app restyled: flat white cards, IBM Plex Sans Thai 16px, tight 10px phone margins, coloured dot statuses, "amgo" wordmark.
- Phones/tablets: bottom bar (Home · Check-in · + · Work · Menu); "+" = quick actions (leave, expense, day swap, new task, delivery check-in) and approvals with pending counts; Menu = every page as icons. Desktop keeps the side menu.
- Check-in: date/time card, map at street zoom, on-time streak, swipe to check out; save buttons stick to the bottom on phone forms.
- Small motion: count-up numbers, sliding tab bar, leave-left rings, success tick, confetti on approvals.
- Since 2027-01-01: loading screens — rocket on plain background; brand-colour splash while the app opens, in-page loader elsewhere (menu stays), progress window for batch saves.
