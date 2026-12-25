---
paths:
  - "app/api/**"
  - "lib/queue/**"
  - "lib/services/**"
---

# งานเบื้องหลังต้องใช้คิวกลาง (เจ้าของสั่ง 8 ต.ค. 69)

"อะไรที่ทำในอนาคตใช้คิวได้ทั้งหมด" — งานที่นานเกินไม่กี่วินาที / เรียก API ข้างนอก / ทำหลายชิ้น
ห้ามทำใน request ตรง ๆ และห้ามให้หน้าเว็บวนเรียกเอง (ปิดหน้าแล้วหยุด = ไม่ใช่คิว)

- ลงคิว: `enqueue(sb, [{ kind, payload, groupKey, label }])` แล้ว `after(() => kickQueue(origin))` — `lib/queue/queue.ts`
- ชนิดงานใหม่: เพิ่มใน `lib/queue/handlers.ts` · งานละชิ้นเล็ก จบ ≤ ~15–40 วิ (Vercel ตัด 60 วิ)
- ยังไม่พร้อม (รอผลข้างนอก) คืน `{ retryAfterMs }` · พัง = throw (ลองใหม่เอง 1/2/4 นาที)
- หน้าเว็บโชว์ความคืบหน้าด้วย `<QueueFloat>` (components/shared) + `getQueueGroup(groupKey)` (lib/services/queueService.ts)
- route ที่ cron-job.org เรียก: รับทั้ง GET และ POST · ตอบเร็ว (cron-job.org รอได้ 30 วิ) — ลงคิวแล้วจบ
- งานฟลีต (`web_jobs`) มีตัวรันของตัวเอง (โฮสต์ละงาน) แต่เริ่มทันทีแบบเดียวกัน · cron ทุก 10 นาทีของมัน (เดิม 2 นาที · ลด 15 ต.ค. 69) ปลุกคิวกลางเฉพาะเมื่อมีงานถึงเวลา อย่าปิด · **Vercel Hobby มี Active CPU 4 ชม./เดือน — ห้ามเพิ่ม cron ถี่กว่า 10 นาทีหรือ polling ฝั่ง client ถี่กว่า 30 วิ โดยไม่ถามเจ้าของ**
- Fleet jobs (`web_jobs`) run only from production — localhost has no `WEB_SECRET_KEY` and claims the jobs itself; never regenerate that key (stored host secrets are encrypted with it). Why: project/knowledge/learning/web-fleet.md
- **Scheduled jobs = a row in `lib/cron/schedule.ts` with a `group` (people · web · data) (+ inline runner in `lib/cron/runner.ts` if light).** cron-job.org has one job per group: `/api/cron/<group>` every 10 min (2026-11-23, like aoocommerce) — never add per-job cron-job.org entries; a new group needs the owner to add one · lock/history = `cron_runs` · latest state = `system_heartbeats` (board /settings/system; queue kinds as `queue:<kind>`) · a finished-failed job makes the group answer 502 · test with `/api/cron/<group>?dry=1&at=<ISO>`. Detail: docs/cron.md §2.
- The group dispatcher must answer within ~20 s of request start (budget from t0, never a fixed wait on top of claim/record) — a job ≥25 s (web-uptime) caused Timeout mails every 3 h (25 Dec 2569).
