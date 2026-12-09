# Web fleet (web_sites · web_jobs)

> Traps when running or changing the WordPress fleet jobs.

<!-- toc -->
**Contents** (1)
- 2026-12-09 — fleet jobs started from localhost all fail
<!-- /toc -->

---

## 2026-12-09 — fleet jobs started from localhost all fail
- Pressing a fleet button on http://localhost:3002 makes the local server claim the jobs (`after(() => kickQueue(origin))`); `.env.local` has empty `WEB_SECRET_KEY` + `WP_SSH_PRIVATE_KEY` (Sensitive vars, `vercel env pull` returns ""), so all 42 jobs failed in 37 s with "ยังไม่ได้ตั้ง WEB_SECRET_KEY". No site was touched (fails before SSH).
- Fix: re-queue from https://app.amgovenger.com/websites/jobs. Never "fix" it with `openssl rand -hex 32` as the error suggests: `lib/services/web/secretBox.ts` encrypts stored host secrets with that key, a new key makes them unreadable. To run locally, copy the prod value from Vercel by hand.
- A plugin_update job updates a few plugins then re-queues itself (`summary.continued`), so one fleet run of 42 sites = ~140 jobs over ~2.5 h at the 10-min cron pace.
