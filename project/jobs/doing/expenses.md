<!-- toc -->
**Contents** (2)
- 💸 Expenses — reimburse + supplier + SCB file — 2026-11-03, commits 7c50694 bf6d206
- Resume note
<!-- /toc -->

## 💸 Expenses — reimburse + supplier + SCB file — 2026-11-03, commits 7c50694 bf6d206
- [x] Built + pushed 7c50694 bf6d206 (migrations 20261103120000 / 140000 / 160000 run by owner). Rules: .claude/rules/domains/expenses.md. UAT-0109…0117 on the board.
- [x] (owner 4 Nov: later — moved to project/jobs/ideas.md) Other-bank transfer file (ORFT/SMART) for non-SCB payees: owner must resend `CPX_Toolkit_Template-08.69.xls` (deleted after the SCB one was built; read its VBA like the SCB one). Until then KBANK staff พี่โด้ · วัน · วินโก and non-SCB suppliers are skipped by the export.
- [x] (owner 4 Nov: not amgo — belongs in aoo) 3% withholding tax on supplier payments (transfer amount ≠ invoice) — toolkit has WHT/Invoice sheets.
- [x] (owner 4 Nov: no SMS/email — Discord @mention on paid/rejected instead, pushed 799a8b8) SMS/email payment advice in the SCB file like the template (needs supplier email/phone columns + migration; field positions noted in bankTransferFile.ts).
- [x] Pushed 799a8b8: Discord expense notifications (app/api/expenses/notify, settings expense channel, expenseService notifyResult).
- [ ] รอคุณแอม: fix โฟน (อดิศักดิ์ ทองปรอน)'s SCB account in his profile — only 9 digits, export will skip him.
- [x] Pushed a925175 (4 Nov work, UAT-0142): form controls 40px default (SelectMenu default md + font in DatePicker/DateRangePicker/TimePicker, bulk-edit toolbar sm) · stored export files + "ไฟล์ที่ส่งออกแล้ว" re-download · export modal notice.

- [x] 27 Nov: ORFT (other-bank) file built — `RFT` product, mixed export = 2 files; tests 83/83; pushed 27 Nov. Follow-ups pushed 27 Nov: a29d525 (product auto 3PT/RFT, no dropdown) · d812c18 (bank remark = who claimed what) · 261d427 (company debit account dropdown, migration 20261127100000 run by owner). · 304f7da (bank logo + code everywhere) · 361c86b (จ่ายให้ column, bulk reject, PDF preview, full-row hover). · 1350f0a (two-level category: account code + stats sub-category, migration 20261127120000 run by owner). · 27 Nov UI round pushed a14616c..1b56cc0: tab names รอตรวจสอบ / รอเจ๊อนุมัติจ่าย, finance edits amount+company until paid, category = borderless equal icon-tile grid + highlighted description box, auto VAT recompute. · 4d8dd7e..54c57d4: VAT = มี/ไม่มี on the description row, sub-category chips, no side-stripe box. · a5c18ed: BCHDET memo. First real RFT upload accepted by SCB 27 Nov (1 valid, 0 removed). UAT-0353 0354 0355 (+ UAT-0115 rewritten for the new month-end report).
- [x] 27 Nov: SCB rejected the batch memo (38 chars, had names) → memo = descriptions only, ≤30 chars; header buttons on /expenses + /expenses/manage back to default size. Owner to re-upload.
- [x] 27 Nov: CompanySelect (939305c) · 41 old 'other' claims reclassified by SQL (owner ran, verified). Left for accounting: งานแฟร์ 5,416.40 + 2 Petty cash. Possible double claim: 2 × ฟิวเจอร์บอร์ดพารากอน 3,942.95 (owner to check).
- [x] 27 Nov: month-end report back to the EXPENSES REIMBURSEMENT template (owner's file); new subs mapped by `formSlotOf`. UAT-0115 rewritten to this layout.
- [x] 27 Nov: cancel after approval — "ยกเลิกที่เลือก" in รอส่งไฟล์ / รอเจ๊อนุมัติจ่าย tabs → `revokeApproval` (approved → rejected + reason + Discord notice, no migration: finance RLS update). Exported claims warn to reject the line in the SCB app too. Pushed bdb9899. UAT-0356.
- [x] 27 Nov: tax invoice no (`tax_invoice_no`, migration 20261127140000 run by owner + verified) on form / edit modal / later via `TaxInvoiceNoEditor`; month-end file: description suffix, Supplier column, sheet ภาษีซื้อ. Pushed d7ef684 8b3a05d. UAT-0357.
- [ ] รอคุณแอม: re-upload the SCB file after the memo fix (a5c18ed) — if SCB rejects the Internal Debit Note again, lower `BATCH_MEMO_MAX` in lib/services/bankTransferFile.ts or leave the memo empty.
- [ ] รอคุณแอม: check the November month-end file (template layout) against accounting's own file; also whether the extra sheet ภาษีซื้อ is wanted.
- [ ] รอคุณแอม: possible double claim — 2 × ฟิวเจอร์บอร์ดและสติกเกอร์ ร้านพารากอน 3,942.95, both approved; cancel one with ยกเลิกที่เลือก if it is a duplicate.
- [ ] รอบัญชี: pick account codes for the claims left in อื่น ๆ (ค่าใช้จ่ายงานแฟร์ 5,416.40 · 2 × Petty cash พฤศจิกายน 474 / 4,090 · a Test claim — cancel it).
- [ ] Next: export for the Express accounting program — waiting for owner: Express version + screenshot of the screen accounting uses to key staff expenses (no built-in Excel import; options = summary for manual keying, or XpressPlus middleware).

## Resume note
Resume at: Express export — waiting for the owner to send the Express version + a screenshot of the screen accounting uses to key staff expenses (and whether they key one voucher per month / per person / per line). Don't guess the format.
### State
All code pushed (16c727b). Typecheck clean, test-expense-rules 123/123, test-rich-text 6/6. Migrations 20261127100000 / 120000 / 140000 run by owner. types/database.ts still has another session's uncommitted hunks — commit only your own lines (hash-object + update-index).
### Gotchas
- Copy SQL with Thai via `LANG=en_US.UTF-8 pbcopy`.
- New columns: send them only when set/changed so the app works before the owner runs the migration.
- Owner UI taste: icon tiles (bare grid), separate square chips, no one-sided border callouts, CompanySelect with logos.
- Never commit real payee accounts (file_template/, owner's ค่าใช้จ่าย-AGD-2026-11.xlsx).
- amgo dev server is not always running; port 3107 is another project.
### Read first
- .claude/rules/domains/expenses.md · lib/services/expenseExport.ts · lib/services/expenseService.ts
