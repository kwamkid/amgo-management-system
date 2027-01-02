# 🐛 Bugs & traps — grep before debugging

> Traps we keep re-hitting: symptom → root cause → fix → file links,
> grouped by subsystem, dated. **Grep this BEFORE debugging** so a bug
> logged once is never re-debugged. Append-only via `/memo`.

<!-- toc -->
**Contents** (38)
- 2027-01-02 — Brand doc TOC button transparent (J'adore, Hape) · fixed `91bd6f9`
- 2027-01-02 — Page loader not centred (in modals, cards, phones) · fixed `c81fb29`
- 2027-01-01 — DataForSEO mail "40501 Invalid Field" on llm_responses/live; ChatGPT AEO checks all failing · fixed `cd97e4
- 2026-12-30 — Central / The Mall feeds missed the morning, data came only at 10:30–11:00 (or by hand) · fixed on the VPS
- 2026-12-25 — cron-job.org "AMGO — web" Timeout mail every 3 h (and rare aoocommerce "Chat") · fixed `9c2cd04` · aoocomme
- 2026-12-16 — Brand Book / Marketing Plan: clicking a TOC item hung on loading · fixed `305a0a4`
- 2026-12-13 — Deck slides blank on phones; thumbnail strip snapped back while scrolling · fixed `ba38d3a`
- 2026-12-01 — Space in the task description wiped the space and threw the caret to the start · fixed `d71f597`
- 2026-11-30 — Jarvis/Friday/Edith all answer "HTTP 401: invalid x-api-key" · fixed (VPS only)
- 2026-11-27 — Typing a space in the task description turned into "&nbsp;" garbage · fixed `16c727b`
- 2026-11-22 — /marketing/[brand] reloads data forever; phone shows 0 tasks · fixed (uncommitted)
- 2026-11-19 — Approve button pushed off screen (/leaves/management) + weak sidebar contrast · fixed `f2c833b`
- 2026-11-18 — Person strip count badge digits cut off (/tasks) · fixed `936d08f`
- 2026-11-18 — Plaud link import: "Share not found" · fixed `5b12f44`
- 2026-11-17 — Order plan stock didn't match aoo (Stokke STK #5) · fixed `45e5a85`
- 2026-11-10 — Working a swapped day off: can't check out · fixed `08232b6`
- Database / migrations
- หน้า bulk / เงินเดือน
- Tests
- Discord noti
- UI
- Discord
- UI (เพิ่มเติม)
- AOO Website / คิวงาน WordPress
- เงินเดือน / งวดจ่าย / ตารางวันทำงาน
- แจ้งเบอร์ลูกค้าเข้า Discord (iOS Shortcut)
- เอกสารบริษัท / สั่งพิมพ์ / ไฟล์ Word
- เข้าสู่ระบบ / session
- เอกสารบริษัท — เพิ่มเติม
- SRP Calculator
- 4 ก.ย. 69 — เช็คเอาท์ไม่สำเร็จ (มาร์ค รหัส 31) · แก้แล้ว `77ce6cd`+`5ece72b`
- 4 ก.ย. 69 — LINE Login จากแอปที่ติดตั้ง (PWA) ไปโผล่ Chrome/Safari แทนแอป · แก้แล้ว `8d911fc`
- 4 ก.ย. 69 — ลบรูปสต็อกบนมือถือ "กดไม่ได้" + ลบแล้วไฟล์ยังค้าง · แก้แล้ว `01fc92d`
- คนไม่มีกะติด "สาย" 42% เพราะถูกจับใส่กะสาขา (7 ก.ย. 69)
- 9 ต.ค. 69 — แก้ `globals.css` แล้ว dev server ไม่อัปเดต (สีดำ/ไม่มี bullet/สีเทา)
- 15–17 ต.ค. 69 — กับดัก Postgres / PostgREST / Realtime ที่เจอระหว่างทำ tracking + SEO API
- 2026-10-28 — iPhone user (อ๋อมแอ๋ม) can't log in with LINE at all; works only on computer · mitigated `f1415ca`
- Labels (ฉลาก สคบ.)
<!-- /toc -->

## 2027-01-02 — Brand doc TOC button transparent (J'adore, Hape) · fixed `91bd6f9`
Symptom: floating contents button had no background. Cause: brand-book page.css has `--toc: 220px` (old sidebar width) and the theme reader maps `--toc` → `--doc-toc` = button colour → invalid colour → transparent. Fix: [brandDocHtml.ts](../../lib/marketing/brandDocHtml.ts) skips toc/toc-ink values starting with a digit.

## 2027-01-02 — Page loader not centred (in modals, cards, phones) · fixed `c81fb29`
Cause: `.aoo-loader--page` always had full-viewport min-height, even inside a Modal/SectionCard, and on phones ignored the tab bar. Fix: full content height only when it is the page's sole content (`.aoo-main > …`, minus `--tabbar-h` < 1024px); 240px in cards, 160px in `[role=dialog]`; `width:100%`.

## 2027-01-01 — DataForSEO mail "40501 Invalid Field" on llm_responses/live; ChatGPT AEO checks all failing · fixed `cd97e44`
- Root cause: DataForSEO retired `gpt-5-mini` (and `gemini-2.5-flash`); our fallback only tried the next model on 5xxxx, so a rejected model name failed every ChatGPT question.
- Fix: [aeo.ts](../../lib/services/seo/aeo.ts) → `gpt-5.4-mini` / `gpt-5.4-nano`, Gemini fallback `gemini-2.5-flash-lite`; fallback now also on `model_name` errors. ChatGPT cost ~$0.015 → ~$0.03/question.
- Check live names (free): `GET /v3/ai_optimization/<chat_gpt|perplexity|gemini>/llm_responses/models`.

## 2026-12-30 — Central / The Mall feeds missed the morning, data came only at 10:30–11:00 (or by hand) · fixed on the VPS
- Central: `waitForURL(/connect\.central\.co\.th/)` matched the b2clogin page itself (its `redirect_uri` query holds that host) → "logged in" before login finished → menu "Reports" never drawn (29 Dec). Fix: wait on `new URL(u).hostname`. Plus: consent pop-up (28 Dec, Esc dismiss), menu reload once, one in-run retry after 60 s (Power BI visual slow), fail screenshot.
- The Mall: after "Log In Now" the SSO still remembered us and went straight back to M-SIS (no OTP page) → waitForURL(mauthen) timed out (28 Dec). Fix: accept a return to M-SIS and check the API.
- Retry gap was 3 h → now every 15 min 06:30–13:45 TH, flock, silent until done / last run. First real run 30 Dec: both done 06:48. Files: VPS /opt/central-connect/*.mjs, /root/*_connect.py (copies 00-Hermes/tools/) · rule `8bf37b0`.

## 2026-12-25 — cron-job.org "AMGO — web" Timeout mail every 3 h (and rare aoocommerce "Chat") · fixed `9c2cd04` · aoocommerce `3614308ff`
- Symptom: failed/successful mails alternating; jobs themselves all ok (cron_runs ok=true).
- Cause: web-uptime takes 25–32 s; [lib/cron/dispatch.ts](../../lib/cron/dispatch.ts) waited a fixed 25 s + claim + record + cold start → past cron-job.org's 30 s. aoocommerce `app/api/cron/[group]/route.ts`: 20 s per-target wait + awaited heartbeat write.
- Fix: settle budget counted from request start (amgo 20 s, aoocommerce 15 s) · aoocommerce heartbeats moved into after(). Long jobs keep running in after().

## 2026-12-16 — Brand Book / Marketing Plan: clicking a TOC item hung on loading · fixed `305a0a4`
- Cause: doc shown in a sandboxed `srcdoc` iframe; `#hash` links resolve against the parent URL, so the iframe navigated to the app itself.
- Fix: dropped the iframe — doc `<main>` is sanitised and rendered in-app ([brandDocHtml.ts](../../lib/marketing/brandDocHtml.ts), [BrandDocView.tsx](../../components/marketing/BrandDocView.tsx)); TOC scroll runs after a double rAF so the closing mobile TOC doesn't make it overshoot.

## 2026-12-13 — Deck slides blank on phones; thumbnail strip snapped back while scrolling · fixed `ba38d3a`
- Phone: scaled `.deck-stage` stayed at its left offset and landed off-screen (x=605) → pin stage absolute at 50%/50% + `translate(-50%,-50%) scale()` (`public/deck/deck.css`).
- Strip: a MutationObserver re-centred on every body class change (hover) → re-centre only on open / slide change (`public/deck/deck.js`). Engine source of truth: `aoo-techstack/slides/`.

## 2026-12-01 — Space in the task description wiped the space and threw the caret to the start · fixed `d71f597`
- Symptom: /tasks → เพิ่มงาน → รายละเอียดงาน (RichTextEditor): each space bar press lost the space and moved the caret to the start of the box (staff report to the owner, 30 Nov). Regression from the 27 Nov `&nbsp;` fix below.
- Root cause: `sanitizeRichText` was not stable for plain text ending in a space: `&nbsp;` decoded to U+00A0, which the next pass's `trim()` removed. The editor's sync effect saw value ≠ DOM and rewrote `innerHTML` on every space.
- Fix: trim after decoding (lib/utils/richText.ts) + the editor skips the DOM sync when the value is the one it just emitted (components/aoo/rich-text.tsx). Stability test added in scripts/test-rich-text.mjs. Not pressed in a browser by Claude. UAT-0437.

## 2026-11-30 — Jarvis/Friday/Edith all answer "HTTP 401: invalid x-api-key" · fixed (VPS only)
- **Cause:** the shared bot Anthropic key (`/root/.anthropic_key` = every profile `.env`) was revoked; config was fine.
- **Fix:** test each key without printing it (`curl /v1/models` → 200/401) · owner made a new bot key → `pbpaste | ssh` into `/root/.anthropic_key` + `profiles/{jarvis,friday,edith}/.env` (backups `*.bak-20261130*`) → `hermes gateway restart` → `hermes -p jarvis chat -q` answered · clipboard cleared. Rule note in `01-AGD/.claude/rules/domains/hermes-bots.md`.

## 2026-11-27 — Typing a space in the task description turned into "&nbsp;" garbage · fixed `16c727b`
- Symptom: /tasks → เพิ่มงาน → description box (RichTextEditor): after a space the box showed `&nbsp;` and got worse with each keystroke.
- Root cause: Chrome returns a trailing space as `&nbsp;` in innerHTML; with no tags `sanitizeRichText` treated it as plain text and escaped `&` again → `&amp;nbsp;`, and the editor wrote that back into the DOM.
- Fix: decode entities before escaping in the plain-text branch (idempotent) — lib/utils/richText.ts; test in scripts/test-rich-text.mjs. UAT-0358.

---

## 2026-11-22 — /marketing/[brand] reloads data forever; phone shows 0 tasks · fixed (uncommitted)
Symptom: 40+ requests per table within seconds, task list empty on a fresh load. Root cause: `useToast()` returns a new `showToast` every render; it sat in the load effects' deps → set state → re-render → effect re-runs and cancels the previous load. Fix: keep it in a ref (`toastRef.current = showToast` in a no-deps effect), deps = data keys only — [app/(admin)/marketing/[brand]/page.tsx](../../app/(admin)/marketing/[brand]/page.tsx). Found by counting `performance.getEntriesByType('resource')` in the probe iframe.

## 2026-11-19 — Approve button pushed off screen (/leaves/management) + weak sidebar contrast · fixed `f2c833b`
- Symptom: a long leave reason pushed อนุมัติ/ไม่อนุมัติ past the right edge (desktop with sidebar open).
- Cause: `truncate` on a `flex-1` item without `min-w-0` → flex item never shrinks below its text. Fix: `min-w-0` up the chain, `shrink-0` on actions, stack (`flex-col sm:flex-row`) on phones — [page.tsx](../app/(admin)/leaves/management/page.tsx).
- Same pass: sidebar section labels/chevrons `--fg-4` (3.1:1) → `--fg-3`; nav icons vivid tone on own 14% tint (2.9:1) → `--tone-ink`; `text-xl..4xl` were unbound Tailwind 20/24/30/36px → bound to type tokens in globals.css (print sheets keep old sizes).

## 2026-11-18 — Person strip count badge digits cut off (/tasks) · fixed `936d08f`
- Symptom: numbers on the avatar badges (41, 16, 7…) clipped top/bottom.
- Cause: 14px (`--fs-caption`) digits in an 18px badge with 2px border and the Thai font's tall line-height.
- Fix: badge 20px, `line-height: 1`, strip gets top padding — `.aoo-people-strip__count` in app/globals.css.

## 2026-11-18 — Plaud link import: "Share not found" · fixed `5b12f44`
- Symptom: /tasks/voice "ดึงจาก Plaud" → `Plaud share error: Share not found` for a valid link.
- Cause: the owner's account is on the APAC host; `api.plaud.ai` answers status 40400 instead of the -302 region redirect the code expected.
- Fix: on 40400 retry `api-apse1` / `api-euc1` (lib/voice/plaud.ts `PLAUD_REGIONS`).

## 2026-11-17 — Order plan stock didn't match aoo (Stokke STK #5) · fixed `45e5a85`
- Symptom: plan "ตอนนี้" column ≠ aoo stock page for คลังหลัก RAMA2 (Serene Pink 12 vs −2; MuTable V2 / Snoozi / Clikk Travel Bag 0 vs 2–6).
- Cause 1: plan stock summed every warehouse (stores, consignment, Window & Show). Cause 2: aoo MCP `stock` rows with `by_warehouse` can have `barcode: null` (barcode only in `sku`) → match on barcode alone gave 0.
- Fix: `scripts/aoo-live.mjs` now counts `คลังหลัก RAMA2` only by default (`--warehouse`, `--all-warehouses`), keys rows on barcode‖sku‖code; STK5 round stock + suggested recomputed. Hape `plan:live` passes `--all-warehouses` until owner decides.

## 2026-11-10 — Working a swapped day off: can't check out · fixed `08232b6`
- **Symptom:** staff who filed a schedule swap in advance (worked_date = today) check in on their day off, then can't check out.
- **Root cause:** the check-in path in [useCheckIn.ts](/hooks/useCheckIn.ts) opened the undismissable `SwapDayPrompt` on `expectedMode === 'off'` alone, without `hasSwapFor` (the page-load path checks `swapFiled`). `createSwap` then rejects the duplicate ("มีใบสลับวันหยุดที่ใช้วันนี้อยู่แล้ว"), the modal never closes and covers the checkout button. Refresh escaped it. `expected_work_mode` ignores `schedule_swaps`, so the mode is still 'off'.
- **Fix:** check-in checks `hasSwapFor` too · [SwapDayPrompt.tsx](/components/checkin/SwapDayPrompt.tsx) closes on the duplicate error as a fallback.
- **Lesson:** an undismissable modal needs the same "already answered?" gate on every path that opens it, plus an exit when submit says it's already done.

## Database / migrations

### 2026-08-10 — ลบคอลัมน์แล้วของจริงพัง ทั้งที่โค้ดในเครื่องไม่ใช้แล้ว
- **อาการ:** HR กดบันทึกเงินเดือนไม่ผ่านทั้งหน้า · postgres log: `column users.business_unit_id does not exist` ×9
- **ต้นเหตุ:** ลบคอลัมน์ตอนย้ายโครง แต่โค้ดที่ **deploy อยู่** ยังเขียนคอลัมน์นั้น — ลบได้ต่อเมื่อโค้ดบนของจริงเลิกใช้ ไม่ใช่โค้ดในเครื่อง
- **แก้:** กู้คอลัมน์เปล่าคืนชั่วคราว (`20260810042000_restore_business_unit_id_until_deploy.sql`) → deploy → ค่อยลบจริง (ยังค้างอยู่ ดู devplan)

### 2026-08-10 — insert ชน unique แล้วทั้งใบขึ้นว่า "มีปัญหา"
- **อาการ:** HR แก้เงินเดือนแล้วกดบันทึกซ้ำ → duplicate key `user_compensation_user_id_effective_from_key` → อ่านเหมือนทั้งหน้าแก้ไม่ได้
- **ต้นเหตุ:** ตารางมี `unique(user_id, effective_from)` แต่โค้ดใช้ `insert`
- **แก้:** ใช้ `upsert(..., { onConflict: 'user_id,effective_from' })` ทุกจุดที่เขียนเงินเดือน — [actions.ts](/app/(admin)/employees/bulk/actions.ts) · [PayCard.tsx](/components/users/PayCard.tsx)

### 2026-08-10 — trigger `UPDATE OF role` ไม่ยิงเมื่อ role ถูกเปลี่ยนโดย trigger อื่น
- **อาการ:** เปลี่ยนตำแหน่งแล้ว role เปลี่ยนใน DB แต่ JWT claim ค้างค่าเก่า
- **ต้นเหตุ:** `UPDATE OF col` ดูจาก **SET list ของคำสั่ง** ไม่ใช่ค่าที่เปลี่ยนจริง — role ถูกเซ็ตโดย BEFORE trigger จึงไม่เข้าเงื่อนไข
- **แก้:** ให้ sync trigger ฟัง `update of role, job_function_id` · และ trigger ใน Postgres รันเรียงตามชื่อ (a→z) — `users_derive_role` ตั้งชื่อให้มาก่อน `users_guard_self_edit` โดยจงใจ

### 2026-08-10 — trigger กัน self-edit บล็อก service key ไปด้วย
- **อาการ:** `/api/users/delete` ตอบสำเร็จแต่ข้อมูลไม่เปลี่ยน (soft delete ไม่เคยทำงาน)
- **ต้นเหตุ:** guard เช็ค `is_hr()` ซึ่งอ่าน role จาก JWT — service key ไม่มี JWT จึงถูกเหมาว่าเป็นพนักงาน แล้วโดนดันค่ากลับ **เงียบ ๆ ไม่มี error**
- **แก้:** `auth.uid() is null` = โค้ดฝั่งเซิร์ฟเวอร์ ปล่อยผ่าน · บทเรียน: guard ที่ "ดันค่ากลับเงียบ ๆ" ต้องมีเทสต์เท่านั้นถึงจะเห็น ([test-self-edit-guard.mjs](/scripts/test-self-edit-guard.mjs))

### 2026-08-11 — PostgREST ตัดผลลัพธ์ RPC ที่ 1,000 แถว เงียบ ๆ ไม่มี error
- **อาการ:** ตารางวัน (day slot) ทั้งเดือนขึ้นข้อมูลแค่ถึงวันที่ 25-26 · บางคนได้ 25 บางคน 26 (โดนตัดกลางวัน เพราะเรียงตาม work_date, ชื่อ)
- **ต้นเหตุ:** Supabase/PostgREST มี max-rows 1,000 — ต่อให้ RPC รับ `p_limit 100000` ก็คืนแค่พันแรก · ทั้งเดือน = 39 คน × 31 วัน ≈ 1,200 แถว เลยหลุดช่วงท้ายเดือน · กระทบทุกจุดที่ "ดึงทั้งช่วง" รวมถึงเลขมา/ขาดของหน้าสรุปเงินเดือน
- **แก้:** `fetchReportAll()` ขอเป็นช่วงละ 1,000 ต่อกันจนครบ `total_count` ([reportService.ts](/lib/services/reportService.ts)) · บทเรียน: query ที่อาจเกินพันแถวต้องวน batch เสมอ อย่าเชื่อ limit ก้อนเดียว (เคยเจอแบบเดียวกันกับ select ธรรมดาตอนทำ attendance_report RPC)

### 2026-08-10 — วันที่ 29-31 ล้นเดือนกุมภา
- **อาการ:** รอบจ่ายวันที่ 30 → กุมภาได้ 2 มีนาคม
- **แก้:** `clamp_day()` ตัดมาที่วันสุดท้ายของเดือน · รอบ "สิ้นเดือน" เป็นคนละกติกากับรอบ 28/4 (จ่ายท้ายรอบ ไม่ใช่ต้นรอบถัดไป) — ธง `pays_at_period_end`

## หน้า bulk / เงินเดือน

### 2026-08-10 — แก้เงินเดือนแล้ว "ตัวเลขไม่ยอมเปลี่ยน"
- **อาการ:** HR กรอก 16,500 บันทึกสำเร็จ แต่หน้ายังโชว์ 1 บาท
- **ต้นเหตุ:** โค้ดเขียนแถวใหม่ลง `effective_from = start_date` แต่หน้าจอโชว์แถวที่ **วันที่ล่าสุด** — แถวทดสอบ 1 บาทลงวันใหม่กว่าเลยชนะตลอด
- **แก้:** แก้ในหน้า bulk = **ทับแถวที่หน้าจอโชว์อยู่** (แถว effective ล่าสุด) · แถวลงวันล่วงหน้า (หลังพ้นโปร) ต้องไม่ถูกนับเป็น "ปัจจุบัน" — กรอง `effective_from <= today` ก่อนเสมอ

## Tests

### 2026-08-10 — เทสต์ทิ้งข้อมูลค้างบนพนักงานจริง (ครั้งที่ 2 แล้ว)
- **อาการ:** นางสาวซอฟียะห์กลายเป็นชื่อ "ทดสอบHR" สถานะทดลองงาน
- **ต้นเหตุ:** snapshot ค่าเดิมแค่ 3 คอลัมน์แต่แก้ 11 คอลัมน์ → คืนไม่ครบ
- **แก้:** อ่าน **ทั้งแถว** (`select('*')`) ก่อนแก้ แล้วเทียบทีละช่องหลังคืน · กู้ของจริงคืนจาก audit_log ได้ (old_values เก็บครบ)

### 2026-08-10 — ตัวรันเทสต์ขึ้น ✅ ทั้งที่ชุดนั้นล่ม
- **ต้นเหตุ:** สคริปต์ตายก่อนพิมพ์บรรทัดสรุป → pass=0 fail=0 → runner ตีความว่าเขียว
- **แก้:** pass 0 + fail 0 + ไม่ได้ skip = 💥 ล่ม นับเป็น fail ([run-tests.mjs](/scripts/run-tests.mjs))

### 2026-08-10 — test-register ยิงใส่ production
- **ต้นเหตุ:** BASE default จาก `NEXT_PUBLIC_APP_URL` ซึ่งใน .env.local คือ URL ของจริง
- **แก้:** เทสต์ที่ยิง HTTP ต้อง default localhost และปฏิเสธ host อื่นเสมอ

## Discord noti

### 2026-08-14 — การ์ดเช็คเอาท์ขึ้นโอทีทุกคน ทั้งที่ส่วนใหญ่ไม่มีสิทธิ์ OT
- **อาการ:** noti เช็คเอาท์ใน Discord ขึ้น "โอที 4.1 ชม." กับพนักงานทุกคน เลขก็ไม่ตรงกับที่บันทึก
- **ต้นเหตุ:** hook คิดเลขเองแบบดิบ (เวลาปัจจุบัน − เช็คอิน − 8) ไม่หักพัก ไม่ตัดเวลาปิดร้าน และไม่สนสิทธิ์ OT — คนละเลขกับ `calculateWorkingHours` ที่บันทึกจริง
- **แก้:** `checkinService.checkOut` คืน `{totalHours, overtimeHours}` ที่คำนวณจริง → noti ใช้เลขนั้น + `resolveOtEligible()` (รายคน > ตำแหน่ง) โชว์ช่องโอทีเฉพาะคนมีสิทธิ์ ([useCheckIn.ts](/hooks/useCheckIn.ts) · [checkinService.ts](/lib/services/checkinService.ts))
- **บทเรียน:** ตัวเลขที่โชว์ต้องมาจากตัวคำนวณเดียวกับที่บันทึก — ห้ามคิดซ้ำในชั้น UI

### 2026-08-14 — mention ในตัว embed ไม่เด้งเตือน (บั๊กแฝงการ์ดวันเกิด)
- **อาการ:** การ์ดวันเกิดใส่ `<@id>` + `allowed_mentions` แล้ว แต่เจ้าตัวไม่เคยได้ noti
- **ต้นเหตุ:** Discord แสดง mention ใน embed เป็นชื่อเฉย ๆ — **ping ได้เฉพาะ mention ที่อยู่ใน `content`** (นอกการ์ด) และ `allowed_mentions` ก็มีผลกับ content เท่านั้น
- **แก้:** ย้าย mention ออกมาเป็น content คู่กับ embed — ใช้กับทั้งวันเกิดและ tag คนอนุมัติใบลา ([webhook.ts](/lib/discord/webhook.ts) · [cron/birthday](/app/api/cron/birthday/route.ts))

## UI

### 2026-08-15 — สั่ง bg-pink-500 แล้วได้สีม่วงเข้ม
- **อาการ:** ตั้งจุด WFH เป็น `bg-pink-500` แต่บนจอออกม่วง (rgb 126,49,104)
- **ต้นเหตุ:** theme กลางใน [globals.css](/app/globals.css) แปลงสีทั้งตระกูล: `pink-*` → plum ม่วงเข้ม · `rose-*` → coral ส้ม · `purple-*` → grape — ชื่อสี Tailwind ในโปรเจกต์นี้**ไม่ใช่สีมาตรฐาน**
- **แก้:** สีที่ต้องตรงเป๊ะ (เช่นให้ตรงกับการ์ด Discord) ใช้ arbitrary value ตรง ๆ เช่น `bg-[#ec4899]`

### 2026-08-14 — icon ใน ActionMenu/aoo เงียบหาย ไม่มี error
- **อาการ:** ใส่ `icon: 'History'` ให้เมนูแล้ว icon ขึ้นแค่บางตัว (1 จาก 3)
- **ต้นเหตุ:** `LucideIcon` ของ aoo ใช้ `ICON_MAP` แบบ register ชื่อ — ชื่อที่ไม่อยู่ใน map จะ `return null` เงียบ ๆ
- **แก้:** เพิ่มชื่อ icon เข้า import + ICON_MAP ใน [components/aoo/button.tsx](/components/aoo/button.tsx) ก่อนใช้เสมอ

### 2026-08-10 — Tailwind width ชนกัน ช่อง input หดเหลือแต่กรอบ
- **ต้นเหตุ:** class กลาง (`FIELD`) มี `w-full` แล้วใส่ `w-28` เพิ่มรายช่อง — Tailwind ตัดสินจากลำดับใน stylesheet ไม่ใช่ลำดับ class ที่เขียน
- **แก้:** ห้ามใส่ width ใน class กลาง ให้ตั้งรายช่องเท่านั้น ([PayCard.tsx](/components/users/PayCard.tsx))

## Discord

### 2026-08-13 — แจ้งเตือนเงียบหายเฉพาะพนักงานทั่วไป (ของแอดมิน/HR ยังออก)
- **อาการ:** เช็คอิน/ขอลาไม่มีแจ้งเตือนเข้า Discord ตั้งแต่ 8 ส.ค. — แต่บางคน (เจ้าของ) ยังออกปกติ เลยดูดับ ๆ ติด ๆ ไม่มี error ที่ไหนเลย
- **ต้นเหตุ:** ตัวส่งรันฝั่ง**เบราว์เซอร์ของคนเช็คอินเอง** + webhook URL ถูกย้ายเป็นความลับใน `app_config` (`is_secret` — RLS ให้อ่านเฉพาะ hr/admin) → พนักงานทั่วไปอ่าน URL ไม่ได้ → `getWebhookUrl()` คืน null → ข้ามการส่งเงียบ ๆ
- **แก้:** เบราว์เซอร์ประกอบ embed แล้ว POST `/api/discord/send` (ต้องล็อกอิน) — server อ่าน URL ด้วย admin client + เช็คสวิตช์รายประเภท · ลบ route เก่า `/api/discord/webhook` ที่ไม่มี auth ทิ้ง — [webhook.ts](/lib/discord/webhook.ts) · [send/route.ts](/app/api/discord/send/route.ts)
- **บทเรียน:** ฟีเจอร์ที่ "ทำงานเมื่อ role สูงเทส แต่เงียบกับพนักงาน" ให้สงสัย RLS ก่อนเสมอ — และการปิดความลับต้อง grep หา client ที่อ่านค่านั้นทุกจุด

### 2026-08-14 — webhook Discord ที่ตายแล้ว (ถูกลบในฝั่ง Discord) เช็คได้โดยไม่ต้องส่งข้อความ
- `curl GET <webhook URL>` — 200 = ใช้ได้ · 404/401 = โดนลบ/token เสีย (ไม่มีข้อความหลุดเข้าห้อง) — ใช้ตอนไล่ว่าช่องไหนเสีย

## UI (เพิ่มเติม)

### 2026-08-14 — SelectMenu ในฟอร์มเตี้ยกว่า Input และ width คุมด้วย class ไม่ได้
- **อาการ:** dropdown หน่วยในฟอร์มสูตร เตี้ยกว่าช่องกรอกข้าง ๆ (32 vs 40px) และยืดเต็มแถวทั้งที่ใส่ `className="w-24"`
- **ต้นเหตุ:** SelectMenu default `size='sm'` (32px — ตั้งใจไว้ใช้ในตาราง) และปุ่ม trigger ตั้ง `width:'100%'` แบบ inline ซึ่งชนะ Tailwind class เสมอ
- **แก้:** ในฟอร์มต้องส่ง `size="md"` เสมอ (40px เท่า Input) และคุมความกว้างด้วย **div ครอบ** (`<div className="w-20 shrink-0"><SelectMenu .../></div>`) — [recipes/page.tsx](/app/(admin)/production/recipes/page.tsx)
- เกร็ดเดียวกัน: `className` ของ Input กลางลงที่ **กล่องครอบ** — ใช้คุม width ได้ แต่ text-center/text-size ไม่ทะลุถึง input ข้างใน

## AOO Website / คิวงาน WordPress

### 2026-08-15 — cron ยิงไม่ผ่าน 401 ทั้งที่รหัสถูก — เพราะ method ไม่ใช่ header
- **อาการ:** cron-job.org ตอบ 401 ทุกรอบ · curl จากเครื่องได้ 200 ทั้ง Bearer / x-cron-secret / ?secret= · เสียเวลาไล่ header อยู่ครึ่งวัน
- **ต้นเหตุ:** cron ตั้งเป็น **POST** (clone มาจาก job เก่า) แต่ `/api/web/jobs/next` กับ `/api/web/uptime` สงวน POST ไว้ให้ปุ่มบนหน้าเว็บที่ต้องมี session — cron จึงตกด่านแรกก่อนถึงการเช็ครหัส · ส่วน `/api/cron/*` ชุดเก่าเขียน `POST → GET` ไว้เลยใช้ได้ทั้งคู่ กลบปัญหาไว้
- **แก้:** cron ตั้ง **GET เสมอ** (ดู rules.md) + ให้ POST ที่ถือรหัส cron ผ่านได้ด้วย — [jobs/next](/app/api/web/jobs/next/route.ts) · `a8a82ba`
- **บทเรียน:** ก่อนโทษ header ให้ดู method — และอย่าให้ POST มีสองความหมายข้าม route family

### 2026-08-15 — 8 เว็บขึ้น "ล่ม" ทั้งที่เปิดได้ปกติ
- **อาการ:** เว็บบน SiteGround ขึ้นล่มทั้ง 8 ตัว Hostinger ไม่มีสักตัว
- **ต้นเหตุ:** ตัวเช็คส่ง UA `AMGO-SiteMonitor/1.0` — SiteGround ตอบ **403 ให้ UA แปลกหน้าทุกตัว** (พิสูจน์: UA เดิม 403 / UA Chrome 200)
- **แก้:** ใช้ UA เบราว์เซอร์จริง + `Accept: text/html...` — [uptime](/app/api/web/uptime/route.ts) · `a8a82ba`

### 2026-08-15 — เว็บที่ปลั๊กอินค้างเยอะ อัปเดตไม่ได้เลยตลอดกาล
- **อาการ:** aplussme.com (ค้าง 11 ตัว) ล้มเหลวทุกครั้ง `SSH หมดเวลา (45 วินาที)` — และมันคือเว็บที่ต้องการอัปเดตมากที่สุด
- **ต้นเหตุ:** `wp plugin update --all` รวดเดียวเกิน timeout → ล้มทั้งใบ ไม่ได้อัปเดตสักตัว (ยิ่งค้างเยอะยิ่งไม่มีวันสำเร็จ)
- **แก้:** วนอัปเดต **ทีละตัว** ในงบเวลา 38 วิ → หมดเวลาแล้วต่อคิวใบใหม่ให้ตัวที่เหลือ + บวก `total_jobs` ของ batch ด้วย ไม่งั้น batch ไม่มีวันปิด — `11e42cf`
- ⚠️ ยังทะลุ 60 วิได้ถ้าปลั๊กอินตัวสุดท้ายที่เริ่มตอนวินาทีที่ 37 ใช้เวลาเอง 40 วิ (ตัวกวาดงานผีรับไว้แล้ว แต่ยังไม่ได้แก้ต้นเหตุ)

### 2026-08-15 — คิวตายสนิท 30 นาที เพราะงานผีค้างสถานะ running
- **อาการ:** งาน 26 ใบค้าง queued ไม่ขยับเลย 3 งานขึ้น running มา **1,818 วินาที** ทั้งที่ Vercel ตัดที่ 60 วิ
- **ต้นเหตุ:** ฟังก์ชันถูกฆ่ากลางคัน โค้ดปิดงานไม่ได้ทำงาน แถวค้าง `running` ตลอดกาล → กติกา "โฮสต์เดียวกันรันทีละงาน" มองว่าโฮสต์ไม่ว่างตลอดไป → **คิวของทั้งโฮสต์ตาย**
- **แก้:** `web_claim_jobs` กวาดงานที่ `running` เกิน 5 นาทีเป็น failed ก่อนหยิบงานใหม่ทุกครั้ง — [migration](/supabase/migrations/20260815190000_web_claim_jobs_reap_stale.sql) · `ac1cd0e`
- **บทเรียน:** คิวที่มีกติกา "ทีละงานต่อทรัพยากร" ต้องมีตัวกวาดงานผีเสมอ ไม่งั้นครั้งเดียวที่ฟังก์ชันตายกลางคัน = ล็อกถาวร

### 2026-08-15 — endpoint ใหม่ 500 เพราะค่าที่ CHECK constraint ไม่รับ
- **อาการ:** `/api/web/nightly` ตอบ 500 ทุกครั้ง และทิ้ง batch เปล่าไว้ในประวัติทุกรอบที่กด
- **ต้นเหตุ:** เขียน `triggered_by: 'cron'` แต่ constraint รับแค่ `'user'` กับ `'schedule'` — เขียนโค้ดใหม่โดยไม่ได้ไปดูว่าตารางรับค่าอะไรบ้าง
- **แก้:** ใช้ `'schedule'` + ให้ route ลบ batch ของตัวเองทิ้งถ้า insert งานไม่สำเร็จ — `ab63a63`

### 2026-08-15 — เทียบ hash คนละวิธี แล้วสรุปผิดว่า token คนละตัว
- **อาการ:** สรุปว่า token ใน `.codex/config.toml` คนละตัวกับของ Claude Code แล้วเกือบแนะนำให้เจ้าของ revoke ผิดใบ (MCP จะพังทันที)
- **ต้นเหตุ:** ฝั่งหนึ่งใช้ `sed | shasum` ซึ่ง **ติด `\n` ท้ายค่าไปด้วย** อีกฝั่งใช้ `hashlib.sha1(v.encode())` ที่ไม่มี — ค่าเดียวกันแต่ hash ไม่ตรง
- **บทเรียน:** เทียบลายนิ้วมือความลับ ต้องใช้วิธีเดียวกันทั้งสองฝั่งเสมอ · และก่อนแนะนำให้ revoke อะไร ให้พิสูจน์ซ้ำด้วยวิธีที่สอง

### 2026-08-15 — `git add -A` กวาดไฟล์ที่มี token ติดไปด้วย
- **อาการ:** GitHub push protection บล็อก — เจอ Supabase PAT ใน `.codex/config.toml:9`
- **ต้นเหตุ:** ChatGPT desktop (มี Codex ในตัว) สร้างไฟล์นี้ตอน 14:02:05 หลังเจ้าของกด import MCP จาก Claude Code — ผมเช็ค `git status` ไปก่อนหน้านั้น แล้วสั่ง `git add -A` โดยไม่เช็คซ้ำ
- **แก้:** `git reset --soft HEAD~1` → unstage → `.gitignore` → commit ใหม่ · token ไม่เคยถึง GitHub (บล็อกก่อนรับ)
- **บทเรียน:** ดู `git status` **ทันทีก่อน** `git add -A` เสมอ ไม่ใช่ดูตอนเริ่มคุย (ดู rules.md)

### 2026-08-15 — HelpTooltip: `triggerStyle={{}}` ไม่ได้ล้างสไตล์เดิม
- **อาการ:** เส้นประลากใต้ปุ่ม 4 ปุ่มในแถวจนดูเหมือนเป็นปุ่มเดียวกัน
- **ต้นเหตุ:** ข้างในเป็น `{ ...defaultTriggerStyle, ...triggerStyle }` — ส่ง `{}` ไปคือไม่ทับอะไรเลย ค่า default (`borderBottom: 1px dotted`, `cursor: help`) จึงยังอยู่
- **แก้:** เขียนทับทีละค่า `{ borderBottom: 'none', cursor: 'inherit', display: 'inline-flex' }` — ค่าคงที่ `PLAIN_TRIGGER` ใน [jobs/page.tsx](/app/(admin)/websites/jobs/page.tsx)

### 2026-08-15 — ตัวรันงานมี fallback ที่เดาชนิดงาน (เกือบ backup ทั้งฟลีตโดยไม่ได้สั่ง)
- **อาการ:** `runJob` เขียนว่า "ถ้าไม่ใช่ 3 อย่างแรก = ทำ backup" — พอเพิ่มชนิดงาน `plugin_check` ลง DB ก่อน deploy โค้ด production เวอร์ชันเก่าจะหยิบไป **สำรองข้อมูล 49 เว็บแทน**
- **แก้:** ตัด fallback ทิ้ง โยน error ชัด ๆ ว่า "ยังไม่รองรับงานชนิดนี้ — โค้ดอาจยังไม่ได้ deploy" · จับได้ก่อนสั่งงานจริง
- **บทเรียน:** dispatcher ที่ทำงานอันตราย ห้ามมีสาขา else — ต้อง match ให้ครบแล้ว throw

### 2026-08-15 — ปิดปุ่มสั่งงานกลุ่มกว้างเกินไป (พลาดซ้ำ 2 รอบในวันเดียว)
- **อาการ:** เจ้าของกดอัปเดตรายเว็บไป 2 เว็บ แล้ว **ปุ่ม "อัปเดตปลั๊กอิน" ที่ทำทั้งกลุ่มกดไม่ได้เลย** — ทั้งที่ควรกดได้แล้วไปทำ 47 เว็บที่เหลือ
- **ต้นเหตุ:** เขียน `disabled={busy || queueBusy}` (รอบแรก ปิดทั้งแถบเมื่อคิวไม่ว่าง) → แก้เป็น `disabled={busy || activeTypes.has(type)}` (รอบสอง ยังปิดอยู่ดีเมื่อมีงานชนิดนั้นเดินที่ไหนก็ได้) · **สับสนระหว่าง "มีงานชนิดนี้เดินอยู่" กับ "เว็บนี้มีงานค้าง"**
- **แก้:** ปุ่มกลุ่มปิดเฉพาะตอนคำขอกำลังส่ง (`busy`) เท่านั้น · spinner เหลือเป็นป้ายบอกสถานะ ไม่ล็อกปุ่ม · ปลอดภัยเพราะฝั่งเซิร์ฟเวอร์กรองเว็บที่มีงานค้าง/เพิ่งทำ/UTD ออกอยู่แล้ว — `affeb0c`
- **บทเรียน:** ปุ่มที่ทำงานกับ "หลายรายการ" ห้ามปิดเพราะบางรายการติดอยู่ — ให้ทำ**ส่วนที่เหลือ** แล้วรายงานว่าข้ามอะไรไปบ้าง · การกันงานซ้ำเป็นหน้าที่ของเซิร์ฟเวอร์ ไม่ใช่การซ่อนปุ่ม

### 2026-08-16 — งบเวลา `plugin_update` บวกกันแล้วเกิน 60 วิ (ล้ม 40 ใบ สำเร็จ 36)
- **อาการ:** งานอัปเดตปลั๊กอินล้มเกินครึ่ง ทุกใบขึ้นเหตุผลเดียวกัน `งานถูกตัดกลางคัน (เกิน 5 นาทีโดยไม่ปิดงาน)`
- **ต้นเหตุ:** งบ 38 วิ เช็คแค่ **ก่อนจะเริ่มปลั๊กอินตัวถัดไป** — ตัวที่เริ่มไปแล้วยังกิน SSH timeout 45 วิได้ = ลูปไปถึง 83 วิ · แถม `listPlugins` ใบสอง + `coreVersion` หลังลูป **ไม่ได้กันเวลาไว้เลย** → เคสแย่สุด 184 วิ ชนเพดาน Vercel 60 วิ (ใบที่ "สำเร็จ" ก็แตะ 59.6 วิแล้ว)
- **ผลเสียจริงคือบัญชีเพี้ยน ไม่ใช่อัปเดตไม่ติด** — ปลั๊กอินขึ้นจริงเพราะแต่ละตัวเป็น SSH คนละคำสั่งที่จบไปแล้ว แต่ใบงานไม่ได้บันทึกผล → Discord แจ้งล้มเก้อ + ตัวนับ `web_plugin_blocks` ไม่ถูกเขียน (กติกาเลิกลองหลังพลาด 2 ครั้งจึงไม่ทำงาน) + คิวโฮสต์ถูกดอง 5 นาทีต่องานผี 1 ใบ
- **แก้:** นับเวลาจากวินาทีแรกของงาน · กันเวลาท้ายไว้ 14 วิ · แต่ละปลั๊กอินได้ `min(25 วิ, เวลาที่เหลือ)` — cap ที่ "เวลาที่เหลือ" ทำให้ไม่มีทางพาลูปเลย deadline โดยโครงสร้าง — [jobBudget.ts](/lib/services/web/jobBudget.ts) · `fd42fbf`
- **บทเรียน:** เช็ค deadline **ก่อนเริ่ม** อย่างเดียวไม่พอ ถ้าสิ่งที่เริ่มไปมี timeout ของตัวเองที่ยาวกว่าเวลาที่เหลือ · และงานที่มีขั้นตอนปิดท้ายต้องกันเวลาให้มันด้วยเสมอ

### 2026-08-16 — วัดเวลาต่อปลั๊กอินจาก `progress_done` แล้วได้ค่าเพี้ยน 3 เท่า
- **อาการ:** คำนวณได้ median 29.5 วิ/ตัว ซึ่งจะแปลว่าออกแบบงบเวลาใหม่ยังไงก็ไม่พอ — เกือบทิ้งวิธีแก้ที่ถูกแล้ว
- **ต้นเหตุ:** สองชั้นซ้อนกัน · (1) `progress_done` ถูกเขียน **ก่อน** เริ่มแต่ละตัว ค่าสุดท้ายในฐานข้อมูลจึงเป็น n−1 ไม่ใช่ n · (2) `finished_at − started_at` รวม `listPlugins` สองใบ + `coreVersion` (~17.6 วิ) ไว้ด้วย
- **แก้:** `(duration − 17.6) / (progress_done + 1)` → ของจริงคือ **median 10.6 วิ · p90 18 วิ · max 39.5 วิ** ซึ่งทำงานได้สบาย
- **บทเรียน:** ตัวนับความคืบหน้าที่เขียน "ก่อนลงมือ" ใช้เป็นตัวหารไม่ได้ตรง ๆ · และก่อนเชื่อค่าเฉลี่ยที่ดูสูงผิดปกติ ให้ถอด overhead คงที่ออกก่อนเสมอ

### 2026-08-17 — ปลั๊กอินเสียเงินที่ license หมด ระบบมองไม่เห็นว่าตกรุ่น (ขึ้นเขียวว่า "ครบ")
- **อาการ:** Wordfence เมลมาว่า joolzjuice.com มีปลั๊กอิน 5 ตัวตกรุ่น **3 ตัวมีช่องโหว่** แต่ระบบเราขึ้น `pending_plugin_count = 0` = ครบแล้ว
- **ต้นเหตุ:** ปลั๊กอินเสียเงินจะรายงานว่ามีเวอร์ชันใหม่**ก็ต่อเมื่อ license ยังไม่หมด** · พอหมดอายุมันเงียบสนิท `wp plugin list` จึงเห็น `update = none` — ระบบเราอ่านค่านั้นตรง ๆ เลยเชื่อว่าไม่มีอะไรค้าง
- **ยืนยันด้วยข้อมูล:** เวอร์ชันในฐานข้อมูลเราตรงกับที่ Wordfence บอกเป๊ะทั้ง 5 ตัว แต่ `new_version` เป็น `null` หมด · ทั้งฟลีต `elementor-pro` มี 8 เว็บ (3.28.3 → 4.0.4) **ไม่มีเว็บไหนรายงานอัปเดตเลยสักเว็บ**
- **ยังไม่แก้** — ดู devplan · ทางที่คิดไว้คือเก็บ "เวอร์ชันล่าสุดที่ควรเป็น" ของปลั๊กอินเสียเงินไว้เอง แล้วเทียบกับที่ติดตั้ง ขึ้นธง "license หมด" แยกจาก "ค้างอัปเดต" ปกติ
- **บทเรียน:** เขียว ≠ ปลอดภัย เมื่อแหล่งข้อมูลเดียวที่เรามีคือตัวเว็บเอง · เฝ้าอะไรที่ต้องมี license ต้องมีแหล่งเทียบจากข้างนอก ไม่งั้นสิ่งที่หมดอายุจะกลายเป็นสิ่งที่ "ไม่มีปัญหา"

## เงินเดือน / งวดจ่าย / ตารางวันทำงาน

### 2026-08-22 — งวดที่บันทึกล่วงหน้า ตรึงตัวเลขผิดไว้ถาวร (ผีโอที 82,000 บาท)
- **อาการ:** งวดกันยายน 39 แถวถือ `ot_hours` เท่ากับ `ot_rate` เป๊ะ ๆ (PC 10 คน · 5 คนได้ 87.5 ชม. เท่ากันทั้งที่วันทำงาน 6/7/8/8/10 ไม่เท่ากัน) และ `work_days` เป็นของ 1–11 ส.ค. แบบครึ่ง ๆ
- **ต้นเหตุ:** หน่อยเปิดหน้า /payroll เดือนกันยาแล้วกดบันทึกตั้งแต่ 11 ส.ค. — **แถวที่ saved แล้วชนะ auto-fill เสมอ** ตัวเลขที่ยังไม่จริงจึงค้างถาวรจนถึงวันจ่าย · ไม่มีอะไรกันไม่ให้บันทึกเดือนที่ยังไม่เกิด
- **แก้:** ล็อกรายแถว — ก่อนถึงวันตัดยอดบันทึกไม่ได้ (`cutoffPassed` ใน [payrollService](/lib/services/payrollService.ts)) · cron ตัดยอด **อัปเดตแถวที่มีอยู่แล้วด้วย** ไม่ใช่แค่สร้างใหม่ ไม่งั้นแถวที่เกิดก่อนวันตัดยังค้างตัวเลขครึ่ง ๆ ต่อไป — `54338fe`
- **บทเรียน:** ที่ไหนมีกติกา "ของที่บันทึกแล้วชนะของที่คำนวณ" ที่นั่นต้องมีกติกาคู่กันว่า **บันทึกได้ตอนไหน** ไม่งั้นกดผิดครั้งเดียวคือผิดถาวร

### 2026-08-22 — `schedule_exceptions.work_mode` ไม่มีค่า `'work'`
- **อาการ:** trigger อนุมัติใบสลับวันหยุดล้ม `violates check constraint "schedule_exceptions_work_mode_check"`
- **ต้นเหตุ:** เขียน `'work'` เอาเอง แต่ constraint รับแค่ `onsite` / `wfh` / `off` (WorkScheduleCard ใช้ `onsite` มาตลอด)
- **แก้:** ใช้ `'onsite'` — [20260816090000_schedule_swaps.sql](/supabase/migrations/20260816090000_schedule_swaps.sql)
- **บทเรียน:** ถ้าไม่ได้ลองอนุมัติจริงสักใบ จะไปพังตอน HR กดอนุมัติใบแรกบนของจริง · เขียน trigger เสร็จต้องยิงเทสต์ครบวงจรทันที ไม่ใช่แค่ apply migration ผ่านแล้วจบ

### 2026-08-22 — `raise notice` ใน DO block ไม่ถูกส่งกลับมาทาง MCP
- **อาการ:** รันเทสต์ trigger ด้วย `do $$ ... raise notice ...` แล้วได้ผลลัพธ์ว่าง — เกือบสรุปว่า "ไม่ error = ผ่าน" ทั้งที่ไม่ได้เห็นค่าสักตัว
- **แก้:** สร้าง `create temp table t(step, got, want)` แล้ว `insert` ผลแต่ละขั้น ปิดท้ายด้วย `select ... case when got=want then 'ผ่าน' end` — ได้ตารางผลออกมาจริง
- **บทเรียน:** "ไม่ error" ไม่ใช่ "ผ่าน" · เทสต์ที่พิสูจน์ไม่ได้ว่าตรวจอะไรไปบ้าง มีค่าเท่ากับไม่ได้เทสต์

### 2026-08-22 — เกือบลบงานที่ HR พิมพ์เอง เพราะดูแต่ตัวเลขที่ผิด
- **อาการ:** ผมสรุปว่างวดกันยาเป็น "ของค้างจาก auto-fill/เทสต์" แล้วเสนอลบทิ้ง เจ้าของอนุมัติ — พอไปดูจริงก่อนลบ พบ `updated_by` = หน่อย (HR) และมีหมายเหตุพิมพ์มือ 10 แถว (สะกดตกด้วย) + ช่องพิเศษที่แก้เอง
- **แก้:** หยุด บอกเจ้าของว่าผมสรุปผิด สำรอง JSON ทั้ง 39 แถว + ส่งข้อความที่หน่อยพิมพ์คืนในแชท แล้วค่อยลบ
- **บทเรียน:** **ก่อนลบแถวไหนต้องดู `updated_by` + เนื้อหาที่พิมพ์มือเสมอ** ตัวเลขที่ระบบเติมผิด ไม่ได้แปลว่าทั้งแถวเป็นขยะ · และเมื่อเจ้าของอนุมัติบนข้อมูลที่เราให้ผิด คำอนุมัตินั้นใช้ไม่ได้ ต้องกลับไปบอกก่อน

### 2026-08-22 — เทสต์ที่รัน `.ts` ด้วย node ต้องมีนามสกุลเต็ม + ห้ามมี path alias
- **อาการ:** `ERR_MODULE_NOT_FOUND: Cannot find module '.../payrollCycle'` และก่อนหน้านั้น `Cannot find package '@/types'`
- **ต้นเหตุ:** node type-stripping ไม่เดานามสกุลให้ และแปล alias `@/` ไม่ออก (เทสต์เดิมรอดมาได้เพราะบังเอิญ import แต่ไฟล์ที่ไม่มี relative import)
- **แก้:** เปิด `allowImportingTsExtensions` ใน tsconfig + import เป็น `'./payrollCycle.ts'` · ไฟล์ที่เทสต์ยิงตรงต้องไม่มี alias — ถ้าจำเป็นให้แยกกติกาล้วน ๆ ออกมาเป็นไฟล์ต่างหาก (`payrollCycle.ts` · `scheduleSwapRules.ts` · `workingHoursService.ts`)

### 2026-08-19 — สำรองข้อมูลไม่เคยสำเร็จเลยสักครั้ง เพราะธงที่ไปปิดปลั๊กอินที่เป็นเจ้าของคำสั่ง
- **อาการ:** กดสำรองหลายรอบไม่เคยขึ้น · ในฐานข้อมูลมีงานสำรองแค่ 2 ใบตั้งแต่มีระบบ ล้มทั้งคู่ด้วย "งานถูกตัดกลางคัน"
- **ต้นเหตุ:** `wpAt()` ต่อ `--skip-plugins --skip-themes` ให้ทุกคำสั่งอัตโนมัติ ซึ่ง**ถูกสำหรับคำสั่งของ WP-CLI เอง** แต่ `wp ai1wm backup` เป็นคำสั่งที่**เกิดจากปลั๊กอิน** All-in-One WP Migration — สั่งไม่ให้โหลดปลั๊กอิน คำสั่งก็หายไปด้วย
- **พิสูจน์:** รันสองบรรทัดติดกันบนเว็บเดียวกัน ต่างกันแค่ธง · มีธง = `'ai1wm' is not a registered wp command` · ไม่มีธง = ทำงานปกติ
- **แก้:** `backupSite` ไม่ใช้ `wpAt` แล้ว ใช้ธงของ ai1wm เอง (`--exclude-cache --exclude-spam-comments --exclude-post-revisions`) — [wpCli.ts](/lib/services/web/wpCli.ts) · `6aed02a`
- **บทเรียน:** ธง "กันปลั๊กอินพังทำ CLI ล้ม" ใช้ไม่ได้กับคำสั่งที่ปลั๊กอินเป็นคนสร้าง — ก่อนเติมธงรวมให้ทุกคำสั่ง ต้องแยกก่อนว่าคำสั่งไหนมาจากแกน คำสั่งไหนมาจากปลั๊กอิน

### 2026-08-19 — `nohup ... & echo started` กลืน error ทุกชนิด
- **อาการ:** งานสำรองรายงานว่า "กำลังทำงานเบื้องหลัง" ทุกครั้ง ทั้งที่คำสั่งตายตั้งแต่วินาทีแรก มาหลายเดือน
- **ต้นเหตุ:** เชลล์คืน exit code ของ `echo` เสมอ = 0 · error จริงไปนอนใน `~/aoo-backup-last.log` ที่ไม่มีใครอ่าน
- **แก้:** สคริปต์ส่ง log ท้ายกลับมาทุกครั้ง เจอ pattern ที่เป็นความล้มเหลวถาวรให้โยน error — [wpCli.ts](/lib/services/web/wpCli.ts)
- **บทเรียน:** สั่งแบบ fire-and-forget ต้องเก็บ log กลับมาดูเสมอ ไม่งั้นเท่ากับไม่มีการตรวจสอบเลย

### 2026-08-19 — ลูปเฝ้าไฟล์คิดเวลาแค่ "เวลานอน" ไม่นับค่าต่อ SSH
- **อาการ:** งานสำรองโดน Vercel ตัดที่ 60 วิ แล้วกลายเป็นงานผี ดองคิวโฮสต์ 5 นาที
- **ต้นเหตุ:** คอมเมนต์เขียนว่า "เฝ้า ~35 วิ" แต่นับแค่ `sleep` 7 รอบ ไม่ได้นับการต่อ SSH อีก 7 ครั้ง (~5.5 วิ/ครั้ง) + 2 คำสั่งแรก = **~84 วิ**
- **แก้:** ยุบเหลือต่อ SSH **ครั้งเดียว** แล้วให้ฝั่งโฮสต์เป็นคนนอนรอเอง (`for i in 1..5; do sleep 5; ... done` ในสคริปต์เดียว)
- **บทเรียน:** งบเวลาของลูปต้องนับ **ต้นทุนของสิ่งที่อยู่ในลูป** ด้วยเสมอ — บั๊กแฝดกับ `plugin_update` เมื่อ 16 ส.ค.

### 2026-08-20 — ปลั๊กอิน ai1wm ตัวฟรี สำรองผ่าน CLI ไม่ได้ (เป็นฟังก์ชันเปล่า)
- **อาการ:** ติดตั้งตัวฟรีให้ 2 เว็บแล้วสั่งสำรอง ได้ `This feature is available in Unlimited Extension.`
- **ต้นเหตุ:** อ่านโค้ดปลั๊กอินบนเครื่องแล้ว — `class-ai1wm-wp-cli-command.php` ในตัวฟรี เมธอด `export` · `backup` · `import` · `restore` · `reset` **ชี้ไป `info()` เหมือนกันหมด** ซึ่งมีหน้าที่เดียวคือพิมพ์โฆษณา ไม่มีโค้ดสำรองเลย · ส่วนเสริมแบบเสียเงินคือตัวที่เอาเมธอดจริงมาแทน
- **สำคัญ:** มันกั้น **เฉพาะ CLI** — สำรองผ่านหน้า wp-admin ตัวฟรีทำได้ปกติ (จึงมีเว็บที่ไม่มีส่วนเสริมแต่มีไฟล์สำรอง เพราะคนกดเอง)
- **ฟลีตเรา:** 45 เว็บมีส่วนเสริม · 4 เว็บมีแต่ตัวฟรี = สั่งสำรองผ่านระบบไม่ได้
- **บทเรียน:** ก่อนสรุปว่า "ติดตั้งปลั๊กอินแล้วจะใช้ได้" ให้เทียบกับเว็บที่ใช้ได้อยู่แล้วว่ามีอะไรมากกว่ากัน — ผมข้ามขั้นนี้แล้วบอกเจ้าของผิด

### 2026-08-20 — แจ้งเตือนเว็บล่ม 125 ครั้งใน 7 วัน โดยไม่มีเว็บไหนล่มจริงสักตัว
- **อาการ:** เจ้าของได้แจ้งเตือนรัว ๆ กดเข้าไปดูเว็บก็เปิดได้ปกติ
- **จุดที่อ่านออก:** ล่มตอน :00 แล้วกลับมาตอน :00 ของชั่วโมงถัดไป สลับไปมา — เว็บล่มจริงไม่ทำตามนาฬิกา
- **ต้นเหตุ 4 ชั้นซ้อนกัน:**
  1. **พลาดครั้งเดียวก็เตือน** ไม่มียืนยันซ้ำ → แก้เป็นยิงซ้ำ 3 ครั้ง ต้องพลาดหมดถึงนับ
  2. **ยิงทีละ 8 เว็บโดยไม่สนโฮสต์** โฮสต์เดียวมี 24 เว็บ = โดน 8 request พร้อมกันจาก IP เดียว โฮสต์ตอบ 403/ตัดสาย · หลักฐาน: 4 เว็บบนโฮสต์เดียวกันล่มพร้อมกันเป๊ะตอนตี 3 กลับมาพร้อมกันเป๊ะตอนตี 4 → แก้เป็นโฮสต์ละไม่เกิน 2
  3. **"จอขาว" ตัดสินจากข้อมูลที่อ่านค้างกลางทาง** หน้าหนัก 600 KB โดนตัดสายตอนตี 1 (ช่วงงานสแกน/สำรองรีดโฮสต์) → แก้เป็นฟันธงได้เฉพาะตอนอ่านครบ
  4. **SiteGround ตอบ 202 ตัวเปล่าให้ IP ศูนย์ข้อมูล** (หน้ากันบอท) · 202 < 400 จึงผ่านด่าน "ขึ้นอยู่" แล้วไปโดนตัดสินว่าจอขาว 7 เว็บทุกชั่วโมง → แก้เป็นตัดสินเนื้อหาได้เฉพาะตอนตอบ **200**
- **แก้:** `e228f8c` · `c0deefa` — [uptime/route.ts](/app/api/web/uptime/route.ts)

### 2026-08-20 — SiteGround บล็อก IP ของ Vercel ทั้งดุ้น แก้ด้วยโค้ดฝั่งเราไม่ได้
- **อาการ:** หลังแก้ 4 ข้อข้างบนแล้ว รอบ 17:00 ยังเตือน `joolzjuice.com` ล่ม — `http_status: 0` หมดเวลา 15 วิ ทั้ง 3 ครั้ง
- **พิสูจน์:** ยิงเว็บเดียวกัน **8 ครั้งได้ 200 ทุกครั้ง** พร้อม 583 KB — จากเครื่องคน 5 ครั้ง (0.5–5 วิ) และจาก**ตัวโฮสต์ของเว็บเอง** 3 ครั้ง (0.07–0.5 วิ) · มีแต่ Vercel ที่ไม่ผ่าน
- **ต้นเหตุ:** กันบอทตาม IP ศูนย์ข้อมูล — เรื่องเดียวกับ 202 แค่ยกระดับเป็นตัดสายเงียบ ๆ · **ไม่ใช่บั๊กที่ regex แก้ได้ เป็นเรื่องจุดยืนที่เรามอง**
- **แก้:** ยิงจากข้างนอกไม่ผ่านครบ 3 ครั้ง → SSH เข้าตัวโฮสต์แล้ว `curl` จากในเครื่อง ถ้าได้ 2xx/3xx = เราถูกบล็อก ไม่ใช่เว็บล่ม นับเป็น `blocked` ไม่ยิง Discord — `3ec0d71`
- **ข้อจำกัดที่ยอมรับ:** ถามจากในบ้านจับ DNS เพี้ยน/ไฟร์วอลล์ปิดโลกไม่ได้ · ใช้เป็น**ตัวตัดสินหลังยิงข้างนอกพลาดแล้ว**เท่านั้น ไม่ได้แทนการเช็คภายนอก

---

## แจ้งเบอร์ลูกค้าเข้า Discord (iOS Shortcut)

### 2026-08-20 — Discord ปฏิเสธทุกใบ เพราะช่องปลายทางเป็น forum ไม่ใช่ช่องแชท
- **อาการ:** ยิง webhook ตามปกติแล้วไม่มีอะไรขึ้นในช่อง `-agd-ลูกค้าให้ติดต่อกลับ`
- **ต้นเหตุ:** ช่องนั้นเป็น **forum channel** — Discord บังคับว่าทุกโพสต์ต้องเป็นกระทู้ใหม่ ไม่มี `thread_name` = ตีกลับ ไม่ใช่ error ที่เดาได้จากชื่อฟิลด์
- **แก้:** ส่ง `thread_name` = เบอร์ + เรื่อง (ตัดที่ 100 ตัว) — [notify/route.ts](/app/api/callback/notify/route.ts)
- **บทเรียน:** ก่อนต่อ webhook ต้องรู้ก่อนว่าช่องปลายทางเป็นชนิดไหน · ช่องแชทกับ forum ใช้ payload คนละแบบ

### 2026-08-20 — "เบอร์ไม่ถูกต้อง" ทั้งที่กดจากหน้า Share Contact จริง ๆ
- **อาการ:** กด Share → Shortcut แล้วเด้ง `เบอร์ไม่ถูกต้อง` ทุกครั้ง เดาไม่ออกว่าอะไรผิด
- **พิสูจน์:** ใส่ตัวบันทึกคำขอลง `callback_logs` แล้วได้บรรทัดที่ตอบทุกอย่าง — `"phone": "electronic business card"`
- **ต้นเหตุ:** Share Contact ส่ง **Contact Card** ไม่ใช่ข้อความ · `Shortcut Input` แปลงเป็น text จึงได้คำบรรยายชนิดไฟล์ ไม่ใช่เบอร์
- **แก้:** ใน Shortcut ต้องมี `Get Details of Contacts → Phone Number` คั่นก่อนส่ง — ฝั่ง API แปลง `+66` → `0` ให้เอง
- **บทเรียน:** ของที่ iOS ส่งผ่าน share sheet เป็นวัตถุ ไม่ใช่ข้อความ · แปลงเป็น text ตรง ๆ จะได้ชื่อชนิดไฟล์มาแทนเนื้อหา

### 2026-08-20 — Shortcut ยิงไปแล้วเงียบ เพราะ Get Contents of URL ตั้งต้นเป็น GET
- **อาการ:** เจ้าของบอก "กดผ่านไปแล้วแต่ไม่โพส" · ไม่มีอะไรใน log เลยสักบรรทัด
- **ต้นเหตุ:** `Get Contents of URL` ของ Shortcuts ใช้ **GET** เป็นค่าตั้งต้น ต้องกดเปลี่ยนเป็น POST เอง — endpoint รับแต่ POST เลยไม่เคยถึงตัวจัดการ
- **แก้:** เพิ่ม GET handler ที่ตอบว่า *"ต้องใช้ POST ไม่ใช่ GET"* — คนตั้งค่าผิดจะเห็นสาเหตุทันทีบนจอมือถือ · `ba00fbb`
- **บทเรียน:** endpoint ที่คน**ตั้งค่าด้วยมือบนอุปกรณ์อื่น** ต้องตอบ method ที่ผิดให้เป็นคำอธิบาย ไม่ใช่ 405 เปล่า ๆ

### 2026-08-20 — `user_allowed_locations` ไม่ใช่ตารางบอกว่าใครดูแลสาขาไหน
- **ต้นเหตุ:** ชื่อชวนเข้าใจผิด — มันคือ**สิทธิ์เช็คอิน** (คนนี้ตอกบัตรที่ไหนได้บ้าง) ไม่ใช่ความรับผิดชอบต่อสาขา · เกือบเอามาแมปคนรับสายลูกค้า
- **แก้:** ทำตารางของตัวเอง `callback_targets` + `callback_target_members` แยกขาด
- **บทเรียน:** ก่อนยืมตารางเดิมมาใช้ ต้องดูว่ามัน**ถูกเขียนด้วยเจตนาอะไร** ไม่ใช่ดูว่าคอลัมน์พอใช้ไหม — วันหนึ่งสิทธิ์เช็คอินเปลี่ยน คนรับสายจะเปลี่ยนตามโดยไม่มีใครตั้งใจ

---

## เอกสารบริษัท / สั่งพิมพ์ / ไฟล์ Word

### 2026-08-21 — พิมพ์แล้วไม่มีขอบกระดาษเลย ทั้งที่ตั้ง @page ไว้
- **อาการ:** เจ้าของพิมพ์จริงแล้วเนื้อหาชิดขอบกระดาษทั้งสี่ด้าน
- **ต้นเหตุ:** ขอบอยู่ใน `@page { margin: ... }` ซึ่ง **ตัวเลือก "Margins" ในกล่องพิมพ์ของ Chrome สั่งทับได้** เครื่องที่เคยตั้งเป็น None ไว้จะไม่เห็นขอบเลย
- **แก้:** ย้ายขอบไปไว้ใน `padding` ของตัวแผ่นเอง แล้ว `@page { margin: 0 }` — ไม่มีใครสั่งทับ padding ได้ — [DocumentSheet](/components/documents/DocumentSheet.tsx)
- **บทเรียน:** อะไรที่กล่องพิมพ์มีตัวเลือกให้ผู้ใช้ ห้ามฝากความถูกต้องไว้กับมัน

### 2026-08-21 — ตัวหนังสือเล็กมากตอนพิมพ์ ทั้งที่บนจอปกติ
- **อาการ:** ฝั่ง preview ขนาดกำลังดี พอสั่งพิมพ์ตัวเล็กลงราว 40%
- **ต้นเหตุ:** แผ่นตั้ง `width: 100%` และ **ตอนพิมพ์ Chrome คิด 100% ของ element ที่ `position:absolute` จากความกว้างหน้าต่างเบราว์เซอร์ ไม่ใช่ความกว้างกระดาษ** · จอกว้าง 1400px = 370mm → วางเป็น 370mm แล้ว Chrome ย่อลงให้พอดี A4
- **แก้:** ใส่ `width: 210mm` ตายตัว
- **⚠️ ทำไมทดสอบแล้วผ่าน:** หน้าต่าง headless ที่ผมใช้กว้าง 800px ≈ 211mm **บังเอิญเท่า A4 พอดี** — ผ่านด้วยความบังเอิญ ไม่ใช่เพราะถูก · ทดสอบซ้ำที่ 1440px ถึงเห็นของจริง

### 2026-08-21 — คำที่ซ่อนไว้เป็นตัวเว้นที่ กลับมาโผล่ตอนพิมพ์
- **อาการ:** ช่องลงชื่อขึ้นคำว่า "ลงชื่อ" ครบทั้ง 3 บรรทัด ทั้งที่บนจอขึ้นบรรทัดเดียว
- **ต้นเหตุ:** ซ่อนตัวเว้นที่ด้วย `visibility: hidden` (คลาส `invisible`) แต่ print CSS สั่ง `#document-sheet * { visibility: visible }` ทับกลับมาหมด
- **แก้:** ซ่อนด้วย `text-transparent` แทน — กินที่เท่าเดิม และ print CSS ไม่ไปยุ่งกับสี
- **บทเรียน:** ถ้า print CSS ใช้ `visibility` เป็นตัวคุม ห้ามใช้ `visibility` ซ่อนอะไรข้างในอีก

### 2026-08-21 — เครื่องพิมพ์กับ Save as PDF ได้ขนาดไม่เท่ากัน
- **ต้นเหตุ:** **ไม่ใช่บั๊กในโค้ด** — กล่องพิมพ์ Chrome จำค่า **Scale แยกตามเครื่องพิมพ์** ของเจ้าของค้างเป็น `Custom` อยู่ มันย่อทั้งหน้าหลัง CSS ทำงานเสร็จแล้ว
- **แก้:** ตั้ง Scale = Default ที่กล่องพิมพ์ (Margins ใช้ Minimum ถูกแล้ว เพราะขอบอยู่ใน padding)
- **บทเรียน:** ก่อนไล่โค้ด ให้ขอภาพกล่องพิมพ์ที่กาง More settings มาดูก่อน — คำตอบอยู่ในนั้น

### 2026-08-21 — ฝังฟอนต์ลง .docx แล้วตัวหนายังเป็นของปลอม
- **ต้นเหตุ:** ไลบรารี `docx` ไม่มีทางบอกว่าไฟล์ไหนคือตัวหนา — มันเขียน `<w:font w:name="Sarabun">` สองก้อน แล้วใส่ `embedRegular` ทั้งคู่ · Word เจอชื่อซ้ำเลือกอันเดียว อีกอันถูกทิ้ง
- **แก้:** แกะไฟล์หลัง `Packer.toBuffer()` แล้วรวมเป็นก้อนเดียว `embedRegular` + `embedBold` — [buildDocx](/lib/documents/buildDocx.ts) → `fixBoldEmbed()`

### 2026-08-21 — ไฟล์ Word ออกมาไม่มีฟอนต์ฝัง แบบไม่มี error
- **อาการ:** ไฟล์เหลือ 21 KB แทนที่จะเป็น ~106 KB
- **ต้นเหตุ:** `loadFonts()` อ่าน `.ttf` จาก `process.cwd()` — รันจากโฟลเดอร์ผิดก็อ่านไม่เจอ แล้ว `catch` คืน `[]` เงียบ ๆ (ตั้งใจให้ยังออกไฟล์ได้)
- **วิธีตรวจ:** ดูขนาดไฟล์ ~106 KB = ฝังครบ · ~21 KB = ไม่ได้ฝัง
- **บน Vercel:** ใส่ `outputFileTracingIncludes` ใน next.config ไว้แล้ว แต่พลาดแล้วมันเงียบเหมือนกัน ต้องตรวจขนาดไฟล์เอง

### 2026-08-21 — ไอคอนในเมนูหายเงียบ ๆ
- **ต้นเหตุ:** `LucideIcon` หาชื่อใน `ICON_MAP` ไม่เจอแล้ว **`return null`** ไม่มี error ไม่มี warning · ชื่อที่ใส่ (`Printer` `FileDown` `Undo2`) ยังไม่ได้ลงทะเบียน
- **แก้:** เพิ่มไอคอนที่ขาด + ใส่ `console.warn` ใน dev mode — [button.tsx](/components/aoo/button.tsx)

### 2026-08-21 — แก้สิทธิ์ของตำแหน่งแล้วคนที่อยู่ตำแหน่งนั้นไม่เปลี่ยนตาม
- **อาการ:** เปลี่ยน `job_functions.default_role` ของ Brand Manager เป็น manager แล้วคน 2 คนในตำแหน่งนั้นยังเป็น employee
- **ต้นเหตุ:** trigger `users_derive_role` ทำงานตอน **แถว users เปลี่ยน** (insert หรือเปลี่ยน `job_function_id`) ไม่ใช่ตอนแก้ที่ตาราง `job_functions`
- **แก้:** เปลี่ยน `default_role` แล้วต้อง `update users set role = ...` ให้คนเดิมด้วยเสมอ · trigger `users_sync_role_claim` จะมิเรอร์ลง JWT ต่อเอง
- **หมายเหตุ:** JWT ที่ถืออยู่ยังเป็นสิทธิ์เดิมจนกว่าจะ refresh (~1 ชม.) หรือออกจากระบบแล้วเข้าใหม่

---

## เข้าสู่ระบบ / session

### 2026-08-22 — "โดนเด้งออกวันละ 3-4 รอบ" ทั้งที่ session ไม่ได้หมดอายุ
- **อาการ:** พนักงาน 2 คนแจ้งว่าเหมือน session หมดอายุ ต้องล็อกอินใหม่ตลอด
- **เบาะแสอยู่ในภาพที่เขาส่งมาเอง:** แถบที่อยู่เขียนว่า `amgo-management.vercel.app` ไม่ใช่ `app.amgovenger.com`
- **ต้นเหตุ:** **คุกกี้แยกตามโดเมน** และ LINE callback ส่งกลับมาที่ `NEXT_PUBLIC_APP_URL` เสมอ — ล็อกอินจากลิงก์เก่าก็สำเร็จ แต่คุกกี้ไปตกอีกโดเมน · กลับมาเปิด bookmark เดิมก็เจอหน้าล็อกอินอีก อ่านออกมาเหมือน "session หมดอายุ" เป๊ะ
- **แก้:** `redirects()` ใน [next.config.ts](/next.config.ts) เด้งโฮสต์เก่าทั้งหมดไปโดเมนจริง พา path+query ไปด้วย (ลิงก์แชร์เอกสาร `?t=` จะได้ไม่หาย) · ใช้ 307 ไม่ใช่ 308 เผื่อต้องถอดกฎ
- **บทเรียน:** ก่อนไล่โค้ด auth ให้ดูก่อนว่า**ผู้ใช้เปิดจากโดเมนไหน**

### 2026-08-22 — ล็อกอินครั้งเดียวสร้าง session 2-4 อัน
- **อาการ:** `auth.sessions` โตเร็วผิดปกติ — ปู 135 แถวใน 7 วัน
- **วิธีจับ:** ใช้ `lag()` หาช่วงห่างระหว่าง session · **ค่ากลาง = 0 นาที** แปลว่าเกิดพร้อมกันเป็นชุด ไม่ใช่ล็อกอินใหม่ · แยกออกมาได้ว่าล็อกอินจริง 36 ครั้ง เฉลี่ย 3.8 session/ครั้ง
- **ต้นเหตุ:** effect ที่แลก token ใน [/auth/verify](/app/auth/verify/page.tsx) เรียก `router.replace()` + `router.refresh()` อยู่ข้างในตัวเอง แล้วใส่ `[router, params]` เป็น dependency → effect รันซ้ำ → `verifyOtp` ถูกเรียกอีก · **`verifyOtp` ทุกครั้งสร้าง session ใหม่ในฐานข้อมูล**
- **แก้:** `useRef` กั้นให้แลกครั้งเดียวต่อการเข้าหน้าหนึ่งครั้ง
- **รูปแบบเดียวกับ:** กล่องพิมพ์เด้งสองรอบ (21 ส.ค.) — effect ที่มี side effect อยู่ข้างในและมี dependency ที่เปลี่ยนทุก render

---

## เอกสารบริษัท — เพิ่มเติม

### 2026-08-22 — เอกสารบนมือถือตกบรรทัดคำละบรรทัด
- **ต้นเหตุ:** แผ่นเป็น A4 กว้าง 794px ตายตัว (ต้องตายตัว บรรทัดจะได้ตรงกับตอนพิมพ์) แต่มี `max-w-full` ติดอยู่ → จอ 390px **บีบแผ่นแล้วข้อความไหลใหม่** คอลัมน์หัวจดหมายเหลือ ~100px
- **แก้:** ถอด `max-w-full` แล้วห่อด้วย [FitToWidth](/components/documents/FitToWidth.tsx) ที่ **ย่อทั้งแผ่นด้วย transform** — บรรทัดยังขึ้นเหมือนเดิมทุกประการ
- **⚠️ กับดักซ้อน:** `transform` ต้องอยู่ใน `@media screen` เท่านั้น · ตอนพิมพ์แผ่นเป็น `position:absolute` ถ้า ancestor มี transform **แม้แต่ `scale(1)`** ancestor จะกลายเป็นจุดอ้างอิงแทนหน้ากระดาษ แล้วแผ่นหลุดออกนอกหน้า

### 2026-08-22 — พิมพ์แล้วได้หน้า 2 ว่างเปล่า
- **ต้นเหตุ:** แผ่นตั้ง `min-height: 297mm` = เท่ากระดาษ A4 พอดีเป๊ะ ซึ่งล้นได้ 2 ทาง
  1. 297mm = 1122.5px เบราว์เซอร์ปัดเป็น 1123px → ล้นครึ่งพิกเซล
  2. ผู้ใช้ตั้ง **Margins = Minimum** → กรอบหน้าเล็กกว่า A4 แผ่นเต็มความสูงจึงไม่มีทางลง
- **แก้:** `min-height: calc(100vh - 1px)` — ในโหมดพิมพ์ `vh` คือความสูงกรอบหน้าจริงหลังหักขอบที่กล่องพิมพ์กำหนด ลบ 1px กันปัดเศษ
- **⚠️ เครื่องทดสอบจับไม่ได้:** `Page.printToPDF` ให้ "1 หน้า" ทั้งค่าเก่าและค่าใหม่ ทั้ง 3 แบบขอบกระดาษ · แก้ถูกเพราะเดาจากกลไก ไม่ใช่เพราะวัดเจอ (เจ้าของยืนยันทีหลังว่าหายจริง)

## SRP Calculator

### 2026-08-22 — ช่องหมวดในตาราง SRP แก้ไม่ได้
- **อาการ:** เจ้าของจะเปลี่ยนหมวดสินค้าในตาราง SRP แล้วพิมพ์ไม่ได้ ทั้งที่ช่องข้าง ๆ (SKU) พิมพ์ได้
- **ต้นเหตุ:** ช่องหมวดถูก render เป็นข้อความธรรมดา `<td>{p.category}</td>` ไม่ใช่ `<input>` และหัวตารางไม่ได้ใส่คลาส `edit` (พื้นเหลือง) ด้วย — เลยดูเหมือนช่องที่ระบบคำนวณให้ ทั้งที่แค่ลืมทำ
- **แก้:** ทำเป็น input เหมือน SKU + `list=` เสนอหมวดที่แบรนด์นั้นใช้อยู่ (กันพิมพ์ไม่ตรงกันจนหมวดแตก) + ใส่พื้นเหลืองที่หัวตาราง — [srp/[id]/page.tsx](/app/(admin)/srp/[id]/page.tsx) · `862426d`
- **กับดักที่เจอตอนแก้:** พอหมวดแก้ได้ ถ้ากรองหมวดอยู่แล้วแก้หมวดนั้น แถวจะไม่ตรงตัวกรองตั้งแต่ตัวอักษรแรก **แล้วหายไปกลางคำ** — ซึ่งเป็นวิธีใช้จริงพอดี (กรอง Stroller แล้วไล่เปลี่ยนเป็น YOYO®) · กันด้วยการจำ id แถวที่เคอร์เซอร์อยู่ แล้วยกเว้นมันจากตัวกรอง
- **บทเรียน:** ทำช่องให้แก้ได้ในตารางที่มีตัวกรอง ต้องเช็คเสมอว่าค่าที่แก้เป็นตัวเดียวกับที่ใช้กรองไหม

### 2026-09-04 — Discord ค้างอยู่กับบัญชีที่ปิดใช้งานแล้ว ทำให้บัญชีใหม่ผูกไม่ได้เลย
- **อาการ:** พนักงานใหม่ (เท็ม) สมัครแล้วติดหน้า /setup ผูก Discord ไม่ผ่าน ขึ้น "บัญชี Discord นี้ถูกผูกกับพนักงานคนอื่นไปแล้ว" วนอยู่แบบนั้น สมัครไม่จบสักที
- **ต้นเหตุ:** เธอสมัคร 2 รอบด้วย **LINE คนละอัน** (รหัส 54 เวลา 09:03 · รหัส 55 เวลา 09:20) รอบแรกผูก Discord สำเร็จ แล้วมีคนปิดบัญชี 54 ตอน 10:24 — แต่ `discord_user_id` ยังค้างอยู่ที่ 54 · การเช็ค `already_linked` ดูแค่ว่า "มีใครใช้ id นี้ไหม" ไม่ได้ดูว่าคนนั้นยังทำงานอยู่หรือเปล่า
- **แก้:** บล็อกเฉพาะเมื่อเจ้าของเดิมยัง active และไม่ถูกลบ · ถ้าเจ้าของเดิมปิดใช้งานแล้ว ให้ล้างของเก่าแล้วย้ายมาผูกให้เลย — [callback/route.ts](/app/api/auth/discord/callback/route.ts) · `0e78730` · แก้ข้อมูลของเท็มที่ค้างอยู่ให้แล้วด้วย
- **เคสเดียวกันที่จะเจออีก:** พนักงานลาออกแล้วกลับมาทำใหม่ · คนที่เปลี่ยนบัญชี LINE
- **บทเรียน:** เช็ค "ซ้ำไหม" กับข้อมูลที่มีสถานะเปิด/ปิด ต้องถามด้วยเสมอว่า **ของที่ซ้ำนั้นยังใช้งานอยู่ไหม** ไม่งั้นของที่ตายแล้วจะล็อกทางคนเป็นไว้ตลอดกาล
- **ยังไม่ได้แก้:** ระบบยังปล่อยให้คนเดิมสมัครซ้ำได้ถ้าใช้ LINE คนละอัน — ชื่อ-นามสกุลซ้ำเป๊ะก็ไม่เตือน (ดู devplan)

### 2026-09-04 — cron ตัดยอดเงินเดือน "สำเร็จ" ทุกคืนแต่ไม่เคยเขียนอะไรเลย
- **อาการ:** งวด ส.ค. ของรอบ c4 ตัวเลขยังเป็นของวันที่ **13 ส.ค.** ทั้งที่วันตัดยอดคือ 31 ส.ค. และวันนี้ 4 ก.ย. คือวันจ่าย · ฝั่ง c28 ก็ถูกเขียนล่าสุดโดย**คน** (26 ส.ค. 21:42) ไม่ใช่ระบบ ทั้งที่ตัดยอด 25 ส.ค.
- **ต้นเหตุ:** cron ยิง **23:30 ของวันตัดยอด** แต่ประตู `cutoffPassed` คิดว่า `now >= วันตัดยอด + 1 วัน` (ตั้งใจให้ "ตัดตอนสิ้นวัน" ไม่ใช่เที่ยงคืนที่เข้าวันนั้น) · 31 ส.ค. 23:30 จึงยังไม่ผ่านประตู → `savePayroll` กรองแถวออกหมด → โยน error "งวดนี้ยังไม่ถึงวันตัดยอด" → `runPayrollCutoff` จับ error ใส่ `errors[]` → route ตอบ **`success: true`** พร้อม errors ข้างใน
- **ทำไมไม่มีใครเห็น:** ตอบ 200 + `success: true` ทุกคืน · cron-job.org จึงขึ้นเขียวตลอด · และวันธรรมดาที่ไม่ใช่วันตัดยอดก็ตอบแบบเดียวกัน (`cutoffToday: false`) เลยแยกไม่ออกว่าคืนไหนคือคืนที่ควรทำงานแล้วพลาด
- **แก้:** cron รู้อยู่แล้วว่าวันนี้เป็นวันตัดยอด (`cycleCutoffToday`) จึงข้ามประตูได้ — ประตูนั้นมีไว้กัน **คน** กดบันทึกก่อนงวดปิด ไม่ได้มีไว้กัน cron ทำงานในวันที่ถูกต้อง · `savePayroll` รับ `atCutoff` เพิ่ม · และให้ route ตอบ HTTP 500 เมื่อมี error เพื่อให้ cron-job.org ขึ้นแดง
- **บทเรียน:** งานที่ทำ "ตอนสิ้นวัน X" กับเงื่อนไข "เลยวัน X ไปแล้ว" ไม่ใช่เรื่องเดียวกัน ต่างกัน 30 นาทีก็ไม่ทำงานตลอดกาล · และ **งานอัตโนมัติที่ตอบ success ทั้งที่จับ error ไว้ข้างใน = งานที่พังเงียบ** ต้องให้สถานะข้างนอกสะท้อนของข้างใน

### 2026-09-04 — SwapDayPrompt วางไว้ในกิ่ง "ยังไม่เช็คอิน" จึงไม่เคยเด้งจริง (ship ไปแล้ว 3 สัปดาห์)
- **อาการ:** ใบสลับวันหยุดที่ "บังคับตอบ ปิดไม่ได้" (`25fe42d`) ไม่เคยโผล่ให้ใครเห็นเลย — ไม่มีใครบ่นเพราะไม่มีใครเห็นมัน
- **ต้นเหตุ:** `CheckInButton` มี `if (currentCheckIn) return <Card…/>` เป็น early return ทั้งก้อน · ทุกอย่างหลังจากนั้น (modal ท้ายไฟล์) render เฉพาะตอน**ยังไม่เช็คอิน** · prompt ถูกตั้งค่าหลังเช็คอินสำเร็จ = `currentCheckIn` มีค่าแล้ว = เข้ากิ่ง early return = prompt ไม่อยู่ใน tree
- **เจอได้ยังไง:** วางการ์ดรูปสต็อกไว้ที่เดียวกัน แล้ว tsc บอก `currentCheckIn` เป็น `never` — TS รู้ว่าตรงนั้น currentCheckIn เป็น null เสมอ
- **แก้:** ห่อกิ่ง "เช็คอินอยู่" ด้วย fragment แล้วย้ายทั้ง `SwapDayPrompt` และ `StockPhotoCard` เข้าไป — [CheckInButton.tsx](/components/checkin/CheckInButton.tsx)
- **บทเรียน:** ไฟล์ที่มี early return ตามสถานะ ห้ามวาง modal/overlay ไว้ท้ายไฟล์แบบ "เผื่อทุกกรณี" — มันจะอยู่แค่กรณีสุดท้าย · และ **type `never` จาก tsc คือของขวัญ** มันบอกว่าโค้ดนั้นไม่มีทางถูกเรียกในสภาพที่คิดไว้ อย่า cast ผ่าน

## 4 ก.ย. 69 — เช็คเอาท์ไม่สำเร็จ (มาร์ค รหัส 31) · แก้แล้ว `77ce6cd`+`5ece72b`
- อาการ: กดเช็คเอาท์แล้ว "เช็คเอาท์ไม่สำเร็จ" ซ้ำ ๆ · log: `new row violates check constraint "hours_not_negative"`
- เหตุ: เช็คอิน 3 ก.ย. 18:15 กะเช้า 09:00–18:00 (สาย 555 นาที) ลืมปิด มากด 4 ก.ย. 11:46 → `normalEndTime` เห็น 18:00 < 18:15 เลยเลื่อนเลิกงานไป 4 ก.ย. 18:00 (เหมือนกะข้ามคืน) → `isForgotCheckout` = false → เพดานปิดร้าน 18:00 ของ 3 ก.ย. < เวลาเข้า → regular_hours = −0.25
- แก้: เลื่อนวันเฉพาะกะข้ามคืนแท้ (จบ < เริ่ม) · นาทีทำงาน `Math.max(0, …)` · เคสเพดาน ≤ เวลาเข้า = 0 ชม. + needs_review + เวลาออก = เข้า+1 นาที (constraint `checkout_after_checkin`) · cron ปิดกะได้ guard เดียวกัน · เทสต์ใน `scripts/test-checkout-hours.mjs`
- ค้าง: ใบของมาร์คยังเปิดอยู่ — พอ deploy ขึ้น เขากดเองได้ (จะได้ 0 ชม. ธง HR ตรวจ) หรือ HR ปิดให้ · ควรพิจารณาห้าม/เตือนตอนเช็คอินหลังกะจบไปแล้ว

## 4 ก.ย. 69 — LINE Login จากแอปที่ติดตั้ง (PWA) ไปโผล่ Chrome/Safari แทนแอป · แก้แล้ว `8d911fc`
- อาการ: กด LINE ในแอป → เปิดแอป LINE → ยืนยันแล้ว "เด้งกลับไป Chrome" (iPhone ของเจ้าของ) แอปไม่ได้ล็อกอิน
- เหตุ: callback (`/api/auth/line/callback`) ไม่ตั้ง cookie เอง แต่ส่งต่อ `token_hash` ให้หน้า `/auth/verify` แลกใน**เบราว์เซอร์ที่เปิดหน้านั้น** · แอป LINE ยิง callback ให้เบราว์เซอร์หลักของเครื่องเสมอ ไม่ใช่ web app · iOS แอปกับ Safari/Chrome คนละถังคุกกี้ session ที่ได้ในนั้นแอปใช้ไม่ได้
- แก้: nonce ใน `state` (ทางเดียวที่ข้อมูลจากแอปเดินทางผ่าน LINE ได้โดยไม่พึ่งคุกกี้) → verify ในเบราว์เซอร์**ไม่แลก** แต่ฝากที่ `/api/auth/handoff` (ตาราง `auth_handoffs`) → หน้า login ในแอป poll ด้วย nonce ทุก 2.5 วิ แล้วแลกเอง · ปุ่มรอง "ไม่ออกจากแอป" = `disable_ios_auto_login`
- จุดพลาดตอนไล่: บอกผู้ใช้ว่า Android ทั้งที่ UA ใน `auth.sessions` บอก iPhone — ดู UA ก่อนเดาแพลตฟอร์ม · ผู้ใช้ทดสอบด้วยหน้าเก่าที่เปิดค้าง (state ไม่มีธง) ต้องปิดแอปเปิดใหม่หลัง deploy
- ไฟล์: `lib/auth/pwaState.ts` · `lib/auth/pwaHandoff.ts` · `app/api/auth/handoff` · `app/auth/verify` · `app/(auth)/login` · `scripts/test-pwa-login.mjs`

## 4 ก.ย. 69 — ลบรูปสต็อกบนมือถือ "กดไม่ได้" + ลบแล้วไฟล์ยังค้าง · แก้แล้ว `01fc92d`
- อาการ: เจ้าของถาม "ลบรูปที่อัพไปแล้ว กดได้มั้ย" — ไม่มีปุ่มให้กด
- เหตุ: ปุ่มถังขยะเป็น `hidden group-hover:block` — จอสัมผัสไม่มี hover ปุ่มไม่เคยโผล่ · `deleteMyPhotoToday` ลบแค่แถว ไฟล์ค้างใน bucket ตลอดไป (cron ล้างตามแถว) · storage policy ให้ HR ลบไฟล์ได้อย่างเดียว
- แก้: ปุ่มโชว์ตลอด 28px กดแล้วลบทันทีไม่ถาม (optimistic) · ลบแถว→ลบไฟล์ · policy ใหม่ให้เจ้าของลบไฟล์ในโฟลเดอร์ "วันนี้" ของตัวเอง (migration 20260904140000)

## คนไม่มีกะติด "สาย" 42% เพราะถูกจับใส่กะสาขา (7 ก.ย. 69)
- อาการ: พนักงานออฟฟิศ/คลัง/ผู้จัดการเช็คอินที่สาขาแล้วระบบให้เลือกกะของสาขา (กะห้าง 10:00/13:00 ของ PC หรือกะคลังที่ตั้งเพี้ยน ตลาดไท 03:00–13:00 · คลังหลัก "กะที่ 2" 05:00–22:00) → 151/356 เช็คอินใน 30 วันติดสายทั้งที่มาตามเวลา · ส่วน WFH/นอกสถานที่ไม่มีกะให้เทียบ ไม่เคยติดสายเลย
- แก้: `usesLocationShifts(scheduleType)` — เฉพาะ PC (`rotating`) เลือกกะสาขา คนอื่นได้กะเสมือน "เวลาปกติ" จาก `fixedScheduleShift(now)` (กติกา 68) · เช็คเอาท์ดูกะจากเวลาแทน shift_id · ข้อมูลเก่ายังไม่ย้อนแก้ (รอเจ้าของ)


## 9 ต.ค. 69 — แก้ `globals.css` แล้ว dev server ไม่อัปเดต (สีดำ/ไม่มี bullet/สีเทา)
- อาการ: แก้คลาสใน globals.css แล้วหน้า localhost ยังโชว์ของเก่า เจ้าของเห็นว่า "เปลี่ยนผิด" · สาเหตุ: CSS ของ dev server ค้าง ไม่ใช่โค้ดผิด
- แก้: สไตล์สำคัญใส่เป็น Tailwind utility ในคอมโพเนนต์ (เช่น `list-disc pl-6 marker:text-[var(--tone)]`) หรือ restart dev · อย่าสรุปว่าแก้แล้วจนกว่าจะเห็นจริง
- อีกตัว: PostgREST insert หลายแถว error "All object keys must match" → ทุกแถวต้องมี key ครบชุดเดียวกัน (ใส่ `keyword_id: null` ให้ทุกแถว)
- 2026-10-30 variant: new Tailwind classes in `app/(auth)/login/page.tsx` never appeared in the served CSS (Turbopack scans sources once at start; `touch` does nothing). Fix: change `app/globals.css` content (append a comment, then remove it) → rescan. Verify by grepping the served `/_next/static/chunks/app_globals_*.css` for the class before blaming the markup.

## 15–17 ต.ค. 69 — กับดัก Postgres / PostgREST / Realtime ที่เจอระหว่างทำ tracking + SEO API
- `greatest(0, null)` = 0 (ไม่ใช่ null) → ค่าที่ไม่ส่งมากลายเป็น 0 · ต้อง `case when x is null then null else … end` — เจอใน `record_driver_locations` (แบต 0%)
- PostgREST insert หลายแถวที่ key ไม่ครบชุดเดียวกัน → แถวที่ขาดได้ **null ไม่ใช่ default** → ชน NOT NULL (`can_write`) · ใส่ key ครบทุกแถว
- Realtime ครั้งแรกของโปรเจกต์: `MissingPartition` (ยังไม่มี partition ของ realtime.messages) — ต่อใหม่อีกรอบ Realtime สร้างให้เอง แล้ว broadcast จาก trigger ใช้ได้

## 2026-10-28 — iPhone user (อ๋อมแอ๋ม) can't log in with LINE at all; works only on computer · mitigated `f1415ca`
- Symptom: LINE button / LINE email / phone all fail on iPhone; desktop OK. DB account fine (active, not banned, no duplicate pending row) → fails before our callback.
- Likely root cause: LINE Login channel has **"Require two-factor authentication" ON** → web/email login needs a code typed into smartphone LINE (same phone = app switching breaks); desktop browser is trusted for 1 year. Not confirmed with a screenshot.
- Fix: mobile LINE button opens LIFF (`/liff` in LINE app, no login page, no 2FA) + handoff by nonce; Discord icon fallback. See [lib/auth/lineSignIn.ts](/lib/auth/lineSignIn.ts) · [app/liff/page.tsx](/app/liff/page.tsx). "Use LINE Login in your mobile app" toggle is for native SDK apps only — not needed.

## Labels (ฉลาก สคบ.)

### 2026-10-30 — PDF letters spread/squashed, SVG preview fine
- **Symptom:** in the label PDF, bold lines looked letter-spaced and regular lines squashed; the on-page SVG preview was correct.
- **Root cause:** glyph XObjects placed with `cm` scale written by `f3()` (3 decimals) — k ≈ 0.0018 became 0.002, glyphs 10–25% off while advances stayed exact.
- **Fix:** `sc()` (7 significant digits) for every scale factor in [lib/labels/pdf.ts](/lib/labels/pdf.ts). Never round scale factors to fixed decimals.

### 2026-10-30 — A4 label PDF = HTTP 500 "WinAnsi cannot encode ต"
- **Root cause:** sheet footer drew the round name ("… ตู้ 2026-C1") with pdf-lib's StandardFonts.Helvetica (WinAnsi only); tests used an ASCII title.
- **Fix:** footer stripped to ASCII (`ตู้` → Container) in [lib/labels/pdf.ts](/lib/labels/pdf.ts); route returns the error as JSON.

### 2026-10-30 — `npm run types:gen` emptied types/database.ts
- **Root cause:** CLI account lacks the gen-types privilege → error printed, `>` redirect still truncated the file to 0 bytes.
- **Fix:** `git checkout -- types/database.ts`; add new table types by hand (or MCP `generate_typescript_types`, ~200 KB output). Don't run `types:gen` as is.

### 2026-11-03 — "Could not embed because more than one relationship was found" (dev_project_members → users)
- **Symptom:** /dev/uat toast ดึงโปรเจกต์ไม่สำเร็จ; PostgREST refuses `users(...)` embed.
- **Root cause:** the table has two FKs to `users` (`user_id`, `added_by`), so the join is ambiguous.
- **Fix:** name the FK in the select: `users!dev_project_members_user_id_fkey(full_name, nickname)` — [lib/services/devService.ts](/lib/services/devService.ts). Any table with an `added_by`/`created_by` next to the real relation needs this.

### 2026-11-03 — MCP `uat_update` silently ignored `{"fields": {...}}` and reported title/steps as updated
- **Symptom:** aoocommerce chat called `uat_update(no, fields:{priority:2})` → ok, `updated:["title","steps"]`, nothing changed.
- **Root cause:** tool merged unknown keys into `parseCaseInput` with the current title/steps, so unknown keys vanished and the always-present title/steps were reported.
- **Fix (6674334):** accept nested `fields`, reject unknown keys with the allowed list, write and report only the fields sent — [lib/mcp/devTools.ts](/lib/mcp/devTools.ts). Lesson: a write tool must error on unknown input, never ignore it.

### 2026-11-03 — UAT board opened scrolled to the far right on a wide screen (tester saw blank card edges)
- **Symptom:** ไกด์ opened /dev/uat/aoocommerce: 91 cases counted but the รอเทส column was off-screen left, only "ปิดแล้ว" visible.
- **Root cause:** `.aoo-kanban--5` desktop flex container with `scroll-snap-type: x proximity` + `scroll-snap-align: start` on columns; the browser snapped to the end on load.
- **Fix (04b29bc):** no scroll-snap on the 5-column desktop board and `scrollLeft = 0` on mount — [components/dev/UatBoard.tsx](/components/dev/UatBoard.tsx), globals.css. Keep snap only on the mobile kanban.

### 2026-11-03 — MoneyInput had no border/font in forms (owner: "ไม่รู้ว่ากรอกได้")
- **Symptom:** amount fields in the expense form/edit modal looked like plain text, browser default font.
- **Root cause:** `MoneyInput` was a bare `<input>`; each page styled it via className. Forms that passed none got nothing (since 30 Sep).
- **Fix (bf6d206):** look moved into the component — `variant="boxed"` default (same frame as `Input`, `suffix`), `variant="cell"` for tables (`.aoo-money-cell`, `flat`, `error`); payroll, bulk edit, PayCard, expenses migrated; className = width only — [components/aoo/money-input.tsx](/components/aoo/money-input.tsx).

### 2026-11-03 — Expense manage list empty after switching stage (person filter stuck)
- **Symptom:** รอส่งไฟล์ showed 1 ใบ on the tab but "ไม่มีใบในช่องนี้"; person select said "ทุกคน".
- **Root cause:** person filter set in another stage (clicked name) stayed active; the new stage's options lacked that person, so `SelectMenu` showed the placeholder while still filtering.
- **Fix (bf6d206):** clear `fPerson` when it's not in the current stage's people — [app/(admin)/expenses/manage/page.tsx](/app/(admin)/expenses/manage/page.tsx). Lesson: any filter whose options depend on the list must reset when its value leaves the options.

### 2026-11-03 — sed replace of a CSS value hit unrelated sidebar rules
- **Symptom:** before commit, `git diff app/globals.css` showed 2 `.aoo-nav-item` lines changed (`var(--tone-on, #fff)` → `var(--tone-on)`), would break nav icon colour where no `data-tone`.
- **Root cause:** `sed -i 's/color: var(--tone-on, #fff); }/…/'` matched every line with that text, not just the new rule.
- **Fix:** restored both lines before bf6d206. Lesson: edit CSS by exact block (Edit/python with assert on the full line), and diff shared files for `-` lines before committing.
