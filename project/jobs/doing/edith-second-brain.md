# 🧠 Edith second brain + team-wide tasks + bot chat resets — 2026-11-28

> Plan: [../plans/edith-second-brain-2026-11-28.md](../plans/edith-second-brain-2026-11-28.md) · rules: Dropbox `01-AGD/.claude/rules/domains/hermes-bots.md` (second brain · cost guard v2 · idle reset · plugin-update rule). No amgo code change.

<!-- toc -->
**Contents** (1)
- Resume note
<!-- /toc -->

- [x] Edith reads everyone's tasks via GET /people + /tasks?assignee= (SOUL) · leave/attendance own only · salary Jarvis only
- [x] Second brain live for Jarvis/Friday/Edith: `/root/hermes-brain.py` text layer + INDEX.md, cite file, unknown → `outbox/_questions/` → Fri 16:00 TH DM (`/root/hermes_questions.py`)
- [x] Cost guard v2 (29 Nov): line-level cut for text notes (cost word+amount · any USD · salary · cost tables/sections); Edith 192→219 docs; closed 12 notes that leaked USD order values under v1
- [x] Idle reset: plugin `hermes-session-reset-policy` per profile, 6 h, local patch makes the bot say (varied words) it started over; push-notice cron removed (owner: too noisy); rule "warn + re-apply patch on plugin update"
- [x] AGD Dropbox: notes → hidden `.ai/`, `_inbox` → `00-ไฟล์ใหม่`, decks split `04-brand-materials` (brand sent) / `06-our-decks` (ours); sync, SOULs, block list, rules updated
- [x] 3 Dec owner: Discord tests passed (plan step D) — ask Edith about another person's tasks · a knowledge question (answer + file name) · cost/salary (refuses) · drop a test file with "FOB" in a synced folder (blocked, appears in Fri DM) · "ใครลาวันนี้" (refuses)
- [x] Owner 3 Dec: leave them blocked, no staff versions (Edith rarely needs decks; wants product knowledge instead). Was: 6 files still blocked whole for Edith (decks/html with cost) — `02-hape/2026/06-our-decks/hape-2026-10-23.html` · `02-hape/.ai/3-marketing/jadore-marketing.html` · TT `06-our-decks/2026-commercial-meeting/` ×3 · `10-abcthebaby/.ai/3-marketing/year-end-2026.html` → make staff versions without FOB/margin only if the owner wants Edith to see them
- [x] Owner-brain interview round 1 done 2 Dec (amp.md sections 1–12: 6 companies + bill details, ABC 4 locations, values, staff rules, talk style, goals, team map, aDay admin rules, Joolz/ชูใจ/ZUMMO). Next (owner arranges): brand-manager product briefs, CodeLab curriculum per course. Synced to all 3 bots 2 Dec (hermes-sync.sh, VPS backup `.bak-20261202`)
- [x] KM restructure 2 Dec: owner brain split into Dropbox `00-Hermes/km/` (README quick facts · people/ · rules/decisions.md · companies.md · business/ ×8 · products/ ×12 + _template · replies/ · lessons/ + _template, inbox from bots' `outbox/_lessons`); original kept in `km/_meta/`; sync + SOULs on all 3 bots (no source line, English job titles, lessons drafting); Friday never gets products/hape|flower-monaco|jadore
- [x] Chat logs 2 Dec: nightly export of all 3 bots' chats to Dropbox `00-Hermes/chat-logs/<bot>/<date>.md` (`/root/hermes_chatlog.py`, cron 00:30 TH; backfilled 28 Oct–2 Dec, 431 messages)
- [ ] Analyse the chat logs when the owner asks (what staff ask · what bots could not answer → add to km/) — owner wants this, not started
- [x] Friday SOUL 2 Dec: full amgo task view like Edith (people, assignee, brand, overdue, #number, brief) + "ถอดบทเรียน #57" (backup SOUL.md.bak-20261202c)
- [x] Handed to aoosite sessions 2 Dec: NerdMarTech Services hub page (aoosite-7a) · abcthebaby.com phone 064-265-2555 + hours + Rama 2 address (aoosite-ca) · Google Business Profiles of ABC updated by this session 2 Dec (phones pending Google review → followups 3 Dec)
- [x] 3 Dec: Claude drafted all 12 `km/products/*.md` from aoo product data (retail ฿, 12-month units, web copy) + brand notes/websites; cost scan clean; synced to all 3 bots (Friday without Hape/FM/J'adore)
- [ ] รอคุณแอม: each owner checks the draft and answers its "## Open for … (?)" list (GB เฟื่อง · Stokke แป้งหมี่ · TT ยุ้ย · Taf ออย · Hape/FM/J'adore/CodeLab/ชูใจ คุณแอม · ZUMMO ยิ้ว+กอล์ฟ · Joolz นุต · aDay ปู/ขวัญ); Joolz agent prices added 3 Dec (owner: bots may quote them). Was: each Brand Manager fills (GB เฟื่อง · Stokke แป้งหมี่ · Tommee Tippee ยุ้ย · Taf Toys ออย); Hape/Flower Monaco/J'adore = คุณแอม
- [ ] รอคุณแอม: CodeLab curriculum course by course → `km/products/codelab-courses.md`
- [ ] รอคุณแอม: replies/ scripts for ABC, Joolz, ZUMMO, CodeLab (only aDay exists) · export lesson rule (`km/lessons/export-buyers-went-to-orchards.md` has (?) cause + rule)
- [ ] Side job, not started: aDay "กระเช้าปีใหม่" to Google page 1 (DataForSEO 2 Dec: ~5,400/mo, adayfresh.com ranks 25–30) — run via `/aoo-seo adayfresh.com` in a new chat
- [ ] Side job, not started: Joolz website — collect Grab / LINE MAN links of every shop selling Joolz and list them (site in aoosite)
- [ ] Side job, not started: Hape education website + name (Hape trademark → ask Hape before using "Hape" in the name)
- [x] 3 Dec: CodeLab SERP re-run done, all 5 → aoo-seo sites/codelabthailand.com/competitors.md. Was: "เรียน vex", "vex robotics", "เรียนหุ่นยนต์", "เรียน coding เด็ก", "vex robotics ประเทศไทย" failed 2 Dec (DataForSEO connection drops) — one call at a time
- [x] Contact wording 2 Dec: bots tell staff "ทักคุณแอมทาง Discord หรือ LINE ก่อน ถ้ายังไม่ตอบใน 5–10 นาที โทรได้เลย 089-153-0539" (km README · rules/decisions · people/amp-talk · replies/README · replies/aday-fresh, which also says "เรามี manager"); synced, verified on Edith; no restart
- [x] 3 Dec: Joolz agent prices + "1 set = 1 ลัง = 1 foam box, minimum 1 set of any kind" in `km/products/joolz.md`, synced (d6f1de5)
- [ ] รอคุณแอม: fix 3 Hape products priced ฿0 / ฿0.10 in aoocommerce (found while drafting `km/products/hape.md`; names in its Open list)
- [ ] Review bot lesson drafts as they arrive in `00-Hermes/km/lessons/_inbox/<bot>/` → file into `km/lessons/` (none yet)
- [x] 4 Dec: new Discord avatars for all 3 bots — aoo line-art cartoons (Jarvis orange · Friday purple, male · Edith green), face-crop v2 live; files `00-Hermes/avatars/*-v2-1024.png`, set via Discord API (no restart)
- [x] 4 Dec: chat reset — `session_reset` both: 2 h idle + daily 04:00 Thai (`at_hour: 21` UTC) on all 3 profiles; SOUL "New topic hint" (bot suggests /new once on a new topic); gateway restarted, all 3 reconnected. Tip posted in #jarvis (not pinned: owner said no pin). Web chat + local AI explained, owner keeps Discord + Claude
- [x] 4 Dec: privacy — Edith/Friday memory + session_search off (they could pull other staff's chats); per-person memory live: amgo bot_memories + /api/bot/memory + /bot-memory (4aac979, pushed 870026d), VPS `hermes_memory.py` nightly 00:45 TH, SOUL rule on all 3, backfilled 7 days
- [x] 4 Dec: speed — Edith/Friday unused toolsets off (~35k tokens/call before) + SOUL "Speed" rule; before/after check on 6 Dec in followups

## Resume note
Resume at: the "Open for … (?)" answers as they arrive from Brand Managers → edit `00-Hermes/km/products/<brand>.md` and run `/root/hermes-sync.sh` on the VPS.
### State
All 12 product drafts live on bots. 4 Dec: avatars, 2 h/04:00 chat reset, per-person memory (nightly `/root/hermes_memory.py` → /api/bot/memory), Edith/Friday toolsets cut (no memory/session_search/browser…). Speed before/after check due 6 Dec (followups). Local SOUL copies in `00-Hermes/souls/` match the VPS (backups `SOUL.md.bak-20261204`, `-b`, `-c`; configs `config.yaml.bak-20261204`, `-b`, `-c`).
### Gotchas
Cost guard drops any line with กำไร/profit/margin/GP/PO/freight + an amount — write "ส่วนต่าง". Wait on `pgrep -f "^/bin/bash /root/hermes-sync.sh"`. SOUL/config edits need `hermes gateway restart` (warn owner first). Friday must never get Hape/J'adore/Flower Monaco. Hermes memory + session_search are profile-wide, not per user — never re-enable on Edith/Friday. Container clock is UTC. bash 3.2 here: edit VPS scripts locally + scp.
### Read first
`00-Hermes/km/README.md` · `01-AGD/.claude/rules/domains/hermes-bots.md`
