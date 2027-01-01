# Follow-ups on a date

> Never block closing a topic. `/todo` lists the ones due. Format: `- [ ] YYYY-MM-DD · <topic> · <check> → <action>`

<!-- toc -->
<!-- /toc -->

---


- [ ] 2026-11-20 · ui-check · once /brief has a daily brief row, run `/ui-check /brief` (only the empty state was measured) → fix any overflow
- [ ] 2026-12-01 · voice-tasks · after the next real meeting clip, compare the /tasks/voice credit bar drop with the clip's "ใช้ ~N เครดิต" → if off by >30%, re-measure and change SCRIBE_CREDITS_PER_HOUR in lib/voice/format.ts
- [ ] 2026-11-21 · cron · read `cron_runs` (REST, service key): auto-checkout, web-nightly, cleanup-photos, seo-daily, task-reminders, web-expiry, birthday, payroll-cutoff all ok=true for 2026-11-20/21 → tell owner to DELETE the 10 disabled cron-job.org jobs; any failure → fix, re-enable the matching old job meanwhile
- [ ] 2026-11-20 · tasks-edith · after 14:00/17:30 TH read VPS /root/hermes-credits/edith-chase.log + Edith DMs: chase sent to staff, summary reached แอม, a "#57 เสร็จ" reply got PATCHed → fix SOUL/script on failure
- [ ] 2026-11-30 · jadore-launch · check whether Alina sent launch photos (H19) and test reports (H20) → add to jadore-marketing.html (img/ + ผลทดสอบ block) and tick they-owe; nothing → remind owner to chase Alina
- [ ] 2026-11-24 · cron-monitor · open https://app.amgovenger.com/settings/system: every job green after its first slot (late rules in lib/monitor/health.ts lastDueStart) → fix false 'late'/'failing'
- [x] 2026-11-24 · marketing-plan · (done 2026-11-27: aoosocial rows 22–25 Nov ×36 accounts, fetched 06:00 TH for yesterday; amgo marketing_metric_daily followers/reach/views for all 7 brands; KPI tab reads it. J'adore = 0 is real — IG 0 followers/0 posts) after 06:30 read aoosocial account_insights_daily (rows for 2026-11-23) + amgo marketing_metric_daily source=aoosocial metric followers/reach/views → KPI tab shows them; none → check aoosocial cron_job_runs sync-account-insights
- [ ] 2026-11-24 · marketing-plan · J'adore sales KPI still '—' → check aoo has J'adore sales since 22 Nov (sales_summary brand J'adore); none = launch not selling yet, fine
- [ ] 2026-11-30 · cron-monitor · no cron-job.org failure mails all week → tell owner to delete the Inactive old jobs (AMGO + AooSocial folders; all 11 AooSocial ones are in its tick schedule)
- [ ] 2026-11-27 · abc-year-end · sponsor replies due (prize tiers taken per supplier) → fill prize list on sponsor page; gaps → tell owner which tiers still need a sponsor
- [ ] 2026-11-30 · web-scan · after the 02:00 TH scan: Discord System Alerts has no "ต่อ SSH ไม่ได้" for yuttana/amgovenger/ampstark (ssh.* A records added in CF 29 Nov) → any left: check web_jobs raw_log
- [ ] 2026-12-01 · aoosite-ci · GitHub Actions quota resets (owner) → `gh run list -R kwamkid/aoosite -L 10`: seo-sync + analytics-rollup green again; still "payments have failed" → tell owner
- [ ] 2026-12-04 · edith-second-brain · Fri 16:00 TH: did the owner get the weekly "unanswered questions + newly blocked files" DM from Jarvis (`/root/hermes_questions.py`)? → if not, check `crontab -l` and run it with `--dry` on the VPS
- [x] 2026-12-01 · agdragon-mail · (done 1 Dec: NS Cloudflare, MX/SPF/DKIM/DMARC ok; addresses = Google Groups forwarding to personal Gmails; send-as via smtp.gmail.com:587 TLS + each Gmail's own app password; admin@agdragon.co.th not needed) `dig +short NS agdragon.co.th @8.8.8.8` = bryce/daisy.ns.cloudflare.com and MX = smtp.google.com → tell owner to press "ตั้งค่าการเปลี่ยนเส้นทาง"/re-check in Google Admin domains (status should turn green); still SiteGround NS → owner checks the .co.th registrar saved the change
- [x] 2026-12-03 · hape-c5-pricelists-central · aoo: Pocket Money shop prices now 129/189/289 (E8397 149) and the 78 new J'adore + Hape products created? (aoo MCP `stock`) → if not, remind owner / re-message aoocommerce-a9 — checked 2026-12-04: both done
- [ ] 2026-12-03 · hermes-bots · 04:00 Jarvis brief: total excludes counter sales, urgent tasks grouped by person, no truncation → if wrong, fix /root/morning_brief.py (backups .bak-20261202, .bak-20261202b)
- [ ] 2026-12-03 · edith-second-brain · ABC Google Business phones (Mega Bangna, Vibhavadi, Rama 2 → 064-265-2555; distribution point → 096-629-7109) passed Google review? business.google.com group "ABC the Baby" → if rejected, re-submit or tell owner
- [ ] 2026-12-07 · tommee-tippee-ads · contest campaign 120256549063120054 ended 6 Dec: spend, post engagements, shares (meta-ads MCP, AGD 539887226664886) → report to owner before winners are announced
- [ ] 2026-12-06 · edith-second-brain · bot speed after toolset cut (4 Dec 03:20 UTC): on VPS run `python3 /tmp/slow.py edith` (copy: 00-Hermes/tools/slow_turns.py) + tokens/call for chats after 4 Dec 03:20 UTC; before = Edith 35.6k tokens/call, median reply 14 s, Friday 28.2k → report before/after to owner
- [ ] 2026-12-26 · cron · no cron-job.org "AMGO — web" / aoocommerce "Chat" Timeout mails since deploy (9c2cd04 · 3614308ff) → if still failing, check cron_runs durations for web-uptime
- [ ] 2026-12-27 · retail-feed · J'adore Central World (10114, stock -68) booked the refill and Phuket-CDS (10121, -36) got the transfer from KIS-Phuket (48 pcs)? Check retail_stock_latest after the 07:30 run → if still negative, tell owner; Phuket-CDS will only have ~12 pcs (~5/day) → suggest refill
- [ ] 2026-12-27 · retail-feed · first morning stock-alert push ran? cron_runs job=retail-alerts + queue_jobs kind=retail.alerts result (users/sent per chain) after 08:00 → if missing check /settings/system and Vercel logs; if sent=0 with users>0 the owner's devices have no push subscription
- [ ] 2026-12-29 · hape-c5 · Alina answered H21 (J'adore container before 20 Jan)? → if not, owner chases; then switch B2S plan to 20 stores or postpone
- [ ] 2027-01-05 · ui-brand-book-v2 · how many people tap "กล้องไม่ขึ้น? เปิด Chrome": run supabase/queries/camera_help_clicks.sql → report counts per person/source to owner
- [ ] 2027-01-02 · retail-feed · feeds done by ~07:00 on 31 Dec–2 Jan? grep `posted sales` per day in /root/hermes-credits/{central,themall}.log; any `retry`/`WARN`/fail.png → read it and fix
- [ ] 2027-01-06 · jadore-social-ads · Meta campaign 120257023322730054 stops 23:59 → report results, ask owner to extend or end
- [ ] 2027-01-02 · brand-book · after /push: open https://app.amgovenger.com/marketing/joolz/doc/brand_book on a phone — floating contents button above the tab bar, hero/gallery styled → fix if not
