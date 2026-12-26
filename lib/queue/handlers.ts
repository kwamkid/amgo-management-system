// lib/queue/handlers.ts
//
// ตัวทำงานของแต่ละชนิดงานในคิวกลาง — งานละชิ้นเล็ก จบใน ~40 วิ
// เพิ่มชนิดใหม่: ใส่ฟังก์ชันใน QUEUE_HANDLERS แล้วลงคิวด้วย enqueue({ kind: '<ชื่อ>' })

import type { QueueHandler, QueueJob } from './queue'
import type { AeoEngine } from '@/lib/services/seo/aeo'
import { syncGsc } from '@/lib/services/seo/gscSync'
import { collectRanks, postDueRanks } from '@/lib/services/seo/rankSync'
import { askOne } from '@/lib/services/seo/aeoSync'
import type { AeoEvent } from '@/lib/services/seo/aeoSync'
import { syncBing } from '@/lib/services/seo/bing'
import { fetchLlmMentions } from '@/lib/services/seo/llmMentions'
import { flushSeoAlerts, recordSeoEvents } from '@/lib/services/seo/seoAlerts'
import { VOICE_HANDLERS } from '@/lib/voice/pipeline'
import { AOO_SALES_KIND, runAooSalesJob } from '@/lib/marketing/aooSales'
import { SOCIAL_POSTS_KIND, syncBrandPosts } from '@/lib/marketing/socialPosts'
import { SOCIAL_INSIGHTS_KIND, syncBrandInsights } from '@/lib/marketing/socialInsights'
import { RETAIL_ALERTS_KIND, sendRetailAlerts } from '@/lib/services/retail/retailAlerts'
import type { RetailChain } from '@/lib/constants/retailBrands'

const p = <T,>(job: QueueJob, key: string) => job.payload[key] as T

export const QUEUE_HANDLERS: Record<string, QueueHandler> = {
  /** morning stock-alert push for one chain (lib/services/retail/retailAlerts.ts) */
  [RETAIL_ALERTS_KIND]: async (sb, job) => ({ result: await sendRetailAlerts(sb, p<RetailChain>(job, 'chain')) }),

  /** ดึง Search Console 1 เว็บ (ช่วงล่าสุด + backfill ต่อเท่าที่ทัน) */
  'seo.gsc': async (sb, job) => {
    const r = await syncGsc(sb, { siteId: p<string>(job, 'siteId'), budgetMs: 35_000 })
    const bad = r.find((x) => x.status === 'error')
    if (bad) throw new Error(bad.detail)
    return { result: r }
  },

  /** ส่งคำที่ถึงรอบไปเช็คอันดับ — ผลกลับมาเองทาง pingback · ลงงานเก็บผลสำรองไว้ด้วย */
  'seo.rank.post': async (sb, job) => {
    const r = await postDueRanks(sb, { siteId: p<string>(job, 'siteId'), force: p<boolean>(job, 'force') })
    if (r.posted) {
      const { count } = await sb
        .from('queue_jobs')
        .select('id', { count: 'exact', head: true })
        .eq('kind', 'seo.rank.collect')
        .in('status', ['queued', 'running'])
      if (!count) {
        await sb.from('queue_jobs').insert({
          kind: 'seo.rank.collect',
          label: 'เก็บผลอันดับที่ค้าง',
          group_key: job.group_key,
          max_attempts: 5,
          run_after: new Date(Date.now() + 8 * 60_000).toISOString(),
        })
      }
    }
    return { result: r }
  },

  /** สำรอง pingback — ถามผลที่ยังค้าง · ยังมีค้าง = กลับมาใหม่อีก 5 นาที */
  'seo.rank.collect': async (sb) => {
    const r = await collectRanks(sb, Date.now() + 30_000)
    if (r.events.length) await recordSeoEvents(sb, r.events, [])
    const { count } = await sb
      .from('seo_rank_tasks')
      .select('task_id', { count: 'exact', head: true })
      .eq('status', 'pending')
    const result = { done: r.done, waiting: r.waiting, failed: r.failed, events: r.events.length }
    return count ? { result, retryAfterMs: 5 * 60_000 } : { result }
  },

  /** ถาม AI 1 ข้อ */
  'seo.aeo.ask': async (sb, job) => {
    const r = await askOne(sb, p<string>(job, 'promptId'), p<AeoEngine>(job, 'engine'))
    return { result: r }
  },

  'seo.bing': async (sb) => ({ result: await syncBing(sb) }),

  /** AI อ้างเราที่ไหนบ้าง + เทียบคู่แข่ง (DataForSEO LLM Mentions · ~$0.6/เว็บ) — เดือนละครั้ง + ปุ่มกดเอง */
  'seo.llm.mentions': async (sb, job) => ({ result: await fetchLlmMentions(sb, p<string>(job, 'siteId')) }),

  /**
   * สรุปเข้า Discord หลังงานในชุดเดียวกันจบ — ยังมีงานในชุดค้าง = รอ 10 นาที (สูงสุด 3 ชม. แล้วส่งเท่าที่มี)
   * รวม event ของการถาม AI ในชุดนี้ (อันดับแจ้งเองตอนผลกลับมา)
   */
  'seo.digest': async (sb, job) => {
    const group = job.group_key
    const { data: rows } = await sb
      .from('queue_jobs')
      .select('kind, status, result, created_at')
      .eq('group_key', group ?? '')
      .neq('kind', 'seo.digest')
    const pending = (rows ?? []).filter((r) => r.status === 'queued' || r.status === 'running')
    const oldest = Math.min(...(rows ?? []).map((r) => new Date(r.created_at).getTime()), Date.now())
    if (pending.length && Date.now() - oldest < 3 * 3600_000) return { retryAfterMs: 10 * 60_000 }
    const events = (rows ?? [])
      .filter((r) => r.kind === 'seo.aeo.ask' && r.status === 'done')
      .map((r) => (r.result as { event?: AeoEvent | null } | null)?.event)
      .filter((e): e is AeoEvent => !!e)
    await recordSeoEvents(sb, [], events)
    const monday = new Intl.DateTimeFormat('en-US', { timeZone: 'Asia/Bangkok', weekday: 'short' }).format(new Date()) === 'Mon'
    return { result: (await flushSeoAlerts(sb, { weekly: monday })).result }
  },

  /** ส่งแจ้งเตือน SEO ที่เก็บไว้ — ข้อความละเว็บ · ยังมีผลอันดับค้าง = รอ 10 นาที (สูงสุด 3 ชม.) */
  'seo.alerts.flush': async (sb) => flushSeoAlerts(sb, { waitForRanks: true }),

  // ── เสียงประชุม → งาน (lib/voice/pipeline.ts) · เรียกผ่านลูกศรเพราะ pipeline import queue.ts วนกลับมาที่ไฟล์นี้ ──
  'voice.plaud.import': (sb, job) => VOICE_HANDLERS['voice.plaud.import'](sb, job),
  'voice.transcribe.start': (sb, job) => VOICE_HANDLERS['voice.transcribe.start'](sb, job),
  'voice.transcribe.poll': (sb, job) => VOICE_HANDLERS['voice.transcribe.poll'](sb, job),
  'voice.extract.start': (sb, job) => VOICE_HANDLERS['voice.extract.start'](sb, job),
  'voice.extract.poll': (sb, job) => VOICE_HANDLERS['voice.extract.poll'](sb, job),
  'voice.cleanup': (sb, job) => VOICE_HANDLERS['voice.cleanup'](sb, job),

  /** ล้างประวัติคิวเก่ากว่า 30 วัน */
  /** แผนการตลาด: ยอดขาย aoo ของ 1 แบรนด์ในช่วงวัน → marketing_metric_daily */
  [AOO_SALES_KIND]: async (sb, job) => ({
    result: await runAooSalesJob(sb as never, job.payload as { brand: string; from: string; to: string }),
  }),

  /** แผนการตลาด: นับโพสต์ที่ลงแล้วของแบรนด์จาก aoosocial → metric posts */
  [SOCIAL_POSTS_KIND]: async (sb, job) => {
    const x = job.payload as { brand: string; from: string; to: string }
    return { result: await syncBrandPosts(sb as never, x.brand, x.from, x.to) }
  },

  /** แผนการตลาด: ผู้ติดตาม/reach/วิว รายวันจาก aoosocial account_insights_daily */
  [SOCIAL_INSIGHTS_KIND]: async (sb, job) => {
    const x = job.payload as { brand: string; from: string; to: string }
    return { result: await syncBrandInsights(sb as never, x.brand, x.from, x.to) }
  },

  'queue.prune': async (sb) => {
    const { error } = await sb.rpc('queue_prune')
    if (error) throw new Error(error.message)
    // ตำแหน่งคนขับเก่ากว่า 30 วัน (ล้างรายวันพร้อมคิว — ดู migration driver_tracking)
    const { error: e2 } = await sb.rpc('prune_driver_locations', { keep_days: 30 })
    if (e2) throw new Error(e2.message)
  },
}
