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
- [ ] รอคุณแอม: Discord tests (plan step D) — ask Edith about another person's tasks · a knowledge question (answer + file name) · cost/salary (refuses) · drop a test file with "FOB" in a synced folder (blocked, appears in Fri DM) · "ใครลาวันนี้" (refuses)
- [ ] รอคุณแอม: 6 files still blocked whole for Edith (decks/html with cost) — `02-hape/2026/06-our-decks/hape-2026-10-23.html` · `02-hape/.ai/3-marketing/jadore-marketing.html` · TT `06-our-decks/2026-commercial-meeting/` ×3 · `10-abcthebaby/.ai/3-marketing/year-end-2026.html` → make staff versions without FOB/margin only if the owner wants Edith to see them
- [ ] Owner-brain interview: round 1 nearly done 2 Dec (amp.md sections 1–12: 6 companies + bill details, ABC 4 locations, values, staff rules, talk style, goals, team map, aDay admin rules, Joolz/ชูใจ/ZUMMO). Open: Q24, 5-year goals of other companies, brand-manager product briefs, CodeLab curriculum. Synced to all 3 bots 2 Dec (hermes-sync.sh, VPS backup `.bak-20261202`)
- [ ] Side jobs from the interview (not started): aDay "กระเช้าปีใหม่" to Google page 1 (DataForSEO 2 Dec: 5,400/mo, we rank 25–30) · Joolz site Grab/LINE MAN reseller links · Hape education website + name · CodeLab: 5 SERP keywords failed, re-run
- [x] Handed to aoosite sessions 2 Dec: NerdMarTech Services hub page (aoosite-7a) · abcthebaby.com phone 064-265-2555 + hours + Rama 2 address (aoosite-ca) · Google Business Profiles of ABC updated by this session 2 Dec (phones pending Google review)

## Resume note
Resume at: the owner-brain interview (`00-Hermes/owner-brain/amp.md`, section "Interview resume point") — Thai questions, many, one question per line, long numbered lists, owner's own words; never invent quotes.
### State
VPS backups `*.bak-20261128/29` (hermes-brain.py, hermes-sync.sh, SOULs, configs, crontab, block list). Plugin patched copy `00-Hermes/plugins/session-reset-policy__init__.py`; `/root/hermes_idle_notice.py` kept but its cron is off.
### Gotchas
Remote `while ps|grep hermes-sync` waits match their own command line — wait on `pgrep -f "^/bin/bash /root/hermes-sync.sh"` instead. Hermes plugins are per profile (`hermes -p <bot> plugins enable`); code changes need `hermes gateway restart`. rclone keeps excluded dest files — delete stale bot copies by literal path after renames.
### Read first
the plan file above · `01-AGD/.claude/rules/domains/hermes-bots.md`
