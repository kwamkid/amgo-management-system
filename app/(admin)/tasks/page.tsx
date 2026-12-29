'use client'

// งานของทีม — บอร์ดแบบ TaskSuke · ทุกคนเห็นทุกงาน (เจ้าของสั่ง 28 ต.ค. 69) กรองตามคน/แบรนด์/คำค้นได้
// แก้ได้: แอดมินทุกอย่าง · คนสร้างแก้งานตัวเอง · ผู้รับผิดชอบแก้สถานะ/โน้ต/รูป (กันซ้ำที่ RLS + trigger)
// แบรนด์ = ชื่อโฟลเดอร์ใน AGD (hape · abcthebaby …) พิมพ์แบรนด์ใหม่ได้ในช่องเลือก
// เพิ่มงาน = ปุ่ม → modal เดียวกับหน้าแก้ไข (เจ้าของขอ 28 ต.ค. 69 แทนแถวพิมพ์ด่วน)

import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { differenceInCalendarDays, format, parseISO } from 'date-fns'
import Link from 'next/link'
import { AlarmClock, AlertTriangle, AudioLines, FileText, History, ListChecks, ListTodo, Search } from 'lucide-react'
import { useAuth } from '@/hooks/useAuth'
import { useNewAction } from '@/lib/ui/useNewAction'
import { useToast } from '@/hooks/useToast'
import {
  Button,
  DatePicker,
  DateRangePicker,
  Field,
  Input,
  Modal,
  SelectMenu,
  StatusTabs,
  StepSelect,
  RichText,
  RichTextEditor,
  type DateRangeValue,
  type SelectOption,
} from '@/components/aoo'
import { FilterBar, FilterSelect, PageHeader, Segmented, TechLoader } from '@/components/shared'
import { brandSelectOptions } from '@/components/shared/BrandBadge'
import AssigneeStrip, { type AssigneeScope } from '@/components/tasks/AssigneeStrip'
import AssigneePicker from '@/components/tasks/AssigneePicker'
import TaskBoard from '@/components/tasks/TaskBoard'
import TaskList, { type TaskStage } from '@/components/tasks/TaskList'
import TaskSheet from '@/components/tasks/TaskSheet'
import TaskQuickAdd, { type TaskDraft } from '@/components/tasks/TaskQuickAdd'
import TaskImages from '@/components/tasks/TaskImages'
import TaskTimeline from '@/components/tasks/TaskTimeline'
import { STATUS_ICON, STATUS_TONE } from '@/components/tasks/taskUi'
import {
  createTask,
  deleteTask,
  getTaskDueStatus,
  getTaskPeople,
  getTasks,
  normalizeBrand,
  setTaskAssignees,
  TASK_COLUMNS,
  updateTask,
  type Task,
  type TaskPerson,
  type TaskStatus,
} from '@/lib/services/taskService'
import { statusLineText } from '@/lib/tasks/updates'
import { isRichTextEmpty, richTextToPlain, sanitizeRichText } from '@/lib/utils/richText'


/** ปุ่มกรองด่วนตามวันครบกำหนด (งานที่ยังไม่เสร็จ) · "ใกล้" = วันนี้ถึงอีก 3 วัน */
type DueFilter = 'any' | 'soon' | 'overdue'
const SOON_DAYS = 3

function dueIn(t: Task): number | null {
  return t.dueDate && t.status !== 'done' ? differenceInCalendarDays(parseISO(t.dueDate), new Date()) : null
}
const isOverdue = (t: Task) => (dueIn(t) ?? 0) < 0
const isSoon = (t: Task) => {
  const d = dueIn(t)
  return d !== null && d >= 0 && d <= SOON_DAYS
}

export default function TasksPage() {
  const { userData } = useAuth()
  const { showToast } = useToast()
  const me = userData?.id
  const isAdmin = userData?.role === 'admin'

  const [tasks, setTasks] = useState<Task[] | null>(null)
  const [people, setPeople] = useState<TaskPerson[]>([])
  const [q, setQ] = useState('')
  // ดูงานของใคร: 'all' · 'mine' (รับผิดชอบเอง รวมงานที่สร้างแต่ยังไม่มีคนรับ) · user id — จำไว้ในเครื่อง
  const [scope, setScope] = useState<AssigneeScope>(() => {
    try {
      return localStorage.getItem('tasks.tab') ?? 'mine'
    } catch {
      return 'mine'
    }
  })
  const [brand, setBrand] = useState<string | null>(null)
  const [range, setRange] = useState<DateRangeValue>(null)
  const [dueFilter, setDueFilter] = useState<DueFilter>('any')
  /** null = ปิด · 'new' = สร้างงาน · Task = แก้งาน */
  const [modal, setModal] = useState<Task | 'new' | null>(null)
  /** มือถือ: แตะงานในรายการ = หน้าอ่าน (แก้ไขค่อยเปิด modal) */
  const [sheet, setSheet] = useState<Task | null>(null)
  /** มือถือ: ดูงานขั้นไหน (บอร์ดบนคอมเห็นทุกคอลัมน์อยู่แล้ว) */
  const [stage, setStage] = useState<TaskStage>('open')
  /** มือถือ: "เพิ่มงาน" = ฟอร์มสั้น (ชื่อ + วัน + คน) · draft = ค่าที่กรอกไว้ก่อนกด "เพิ่มรายละเอียด" */
  const [quickAdd, setQuickAdd] = useState(false)
  const [draft, setDraft] = useState<TaskDraft | null>(null)
  const openNew = () => {
    setDraft(null)
    if (window.matchMedia('(min-width: 1024px)').matches) setModal('new')
    else setQuickAdd(true)
  }
  useNewAction(openNew)
  const [extraBrands, setExtraBrands] = useState<string[]>([])

  const load = useCallback(async () => {
    try {
      const ppl = await getTaskPeople()
      setPeople(ppl)
      setTasks(await getTasks(ppl))
    } catch (e) {
      showToast((e as Error).message, 'error')
    }
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (me) load()
  }, [me, load])

  // ลิงก์จากแจ้งเตือน /tasks?task=<id> → เปิดงานนั้นเลย (ครั้งเดียวตอนโหลดเสร็จ)
  const [deepLinked, setDeepLinked] = useState(false)
  useEffect(() => {
    if (!tasks || deepLinked) return
    setDeepLinked(true)
    const id = new URLSearchParams(window.location.search).get('task')
    const hit = id && tasks.find((t) => t.id === id)
    // มือถือเปิดหน้าอ่าน · คอมเปิดหน้าต่างแก้เหมือนเดิม
    if (hit) (window.matchMedia('(min-width: 1024px)').matches ? setModal : setSheet)(hit)
  }, [tasks, deepLinked])

  // แบรนด์บริษัทก่อน (เลือกได้แม้ยังไม่มีงาน) แล้วต่อด้วยแบรนด์ที่พิมพ์เพิ่มเอง
  const brandOptions: SelectOption[] = useMemo(
    () => brandSelectOptions([...extraBrands, ...(tasks ?? []).map((t) => t.brand)]),
    [tasks, extraBrands]
  )

  const isMine = useCallback(
    (t: Task) => (t.assignees.length ? t.assignees.some((a) => a.userId === me) : t.createdBy === me),
    [me]
  )

  const pickScope = (v: AssigneeScope) => {
    setScope(v)
    try {
      localStorage.setItem('tasks.tab', v)
    } catch {}
  }

  // ขอบเขต (คน + แบรนด์ + คำค้น + ช่วงวัน) — ปุ่มใกล้/เลยกำหนดนับจากชุดนี้
  const scoped = useMemo(() => {
    const needle = q.trim().toLowerCase()
    return (tasks ?? []).filter(
      (t) =>
        (scope === 'all' || (scope === 'mine' ? isMine(t) : t.assignees.some((a) => a.userId === scope))) &&
        (!range || (!!t.dueDate && t.dueDate >= range.since && t.dueDate <= range.until)) &&
        (!brand || t.brand === brand) &&
        (!needle || `${t.title} ${richTextToPlain(t.notes)} ${t.sourceRef ?? ''}`.toLowerCase().includes(needle))
    )
  }, [tasks, scope, isMine, brand, q, range])

  const visible = useMemo(
    () => (dueFilter === 'soon' ? scoped.filter(isSoon) : dueFilter === 'overdue' ? scoped.filter(isOverdue) : scoped),
    [scoped, dueFilter]
  )

  const canEdit = (t: Task) => isAdmin || t.createdBy === me || t.assignees.some((a) => a.userId === me)

  const createBrand = (label: string) => {
    const b = normalizeBrand(label)
    if (b) setExtraBrands((prev) => [...prev, b])
    return b
  }

  const move = (id: string, status: TaskStatus, sortOrder: number) => {
    const task = tasks?.find((t) => t.id === id)
    // RLS ไม่ error ตอนแก้แถวที่ไม่มีสิทธิ์ (แค่ได้ 0 แถว) — ต้องเช็คเอง ไม่งั้นการ์ดย้ายหลอก ๆ
    if (!task || !canEdit(task)) {
      showToast('ย้ายได้เฉพาะงานที่ตัวเองสร้างหรือรับผิดชอบ', 'error')
      setTasks((prev) => (prev ? [...prev] : prev))
      return
    }
    setTasks((prev) =>
      prev?.map((t) =>
        t.id === id
          ? { ...t, status, sortOrder, doneAt: status === 'done' ? t.doneAt ?? new Date().toISOString() : null }
          : t
      ) ?? prev
    )
    updateTask(id, { status, sortOrder }).catch((e) => {
      showToast(e.message, 'error')
      load()
    })
  }

  // มือถือ: แตะวงกลมในรายการ = เปลี่ยนสถานะทันที (ไม่ต้องเปิดหน้าต่าง)
  const setStatus = (task: Task, status: TaskStatus) => {
    if (!canEdit(task)) return
    setTasks((prev) =>
      prev?.map((t) =>
        t.id === task.id
          ? { ...t, status, doneAt: status === 'done' ? t.doneAt ?? new Date().toISOString() : null }
          : t
      ) ?? prev
    )
    updateTask(task.id, { status }).catch((e) => {
      showToast(e.message, 'error')
      load()
    })
  }

  if (!userData || !tasks || !me) return <TechLoader />

  const todayKey = format(new Date(), 'yyyy-MM-dd')
  const topOfTodo = Math.min(0, ...tasks.filter((x) => x.status === 'todo').map((x) => x.sortOrder)) - 1

  return (
    // มือถือ: ทั้งหน้าพอดีจอ บอร์ดเลื่อนในกรอบของตัวเอง — เดิมเลื่อนนอกบอร์ดแล้วทั้งจอเลื่อน ดูเป็นเว็บไม่ใช่แอป
    // (เจ้าของทัก 28 ต.ค. 69) · 100dvh − navbar 3.5rem − main pt 1.25rem − ขอบล่าง 0.75rem · -mb กิน pb-10 ของ main
    <div className="space-y-4 max-lg:-mb-7 max-lg:flex max-lg:h-[calc(100dvh-5.5rem)] max-lg:flex-col">
      <PageHeader
        title="งานของทีม"
        description="กดค้างที่การ์ดแล้วลากเพื่อย้ายสถานะหรือเรียงลำดับ · แตะการ์ดเพื่อดูรายละเอียด"
        icon={ListChecks}
        actions={
          <div className="flex items-center gap-2">
            {isAdmin && (
              <Link href="/tasks/voice">
                <Button variant="secondary" icon={AudioLines}>
                  จากเสียงประชุม
                </Button>
              </Link>
            )}
            <Button icon="Plus" onClick={openNew}>
              เพิ่มงาน
            </Button>
          </div>
        }
      />

      <FilterBar
        sticky={false}
        activeCount={[q.trim(), brand, range, dueFilter !== 'any'].filter(Boolean).length}
        lead={
          <AssigneeStrip
            tasks={tasks}
            people={people}
            me={me}
            isMine={isMine}
            value={scope}
            onChange={pickScope}
            today={todayKey}
          />
        }
      >
        <div className="sm:w-64">
          <Input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="ค้นหางาน"
            prefix={<Search size={15} className="text-gray-400" />}
          />
        </div>
        <FilterSelect label="แบรนด์" value={brand} options={brandOptions} onChange={setBrand} />
        <DateRangePicker value={range} onChange={setRange} placeholder="ครบกำหนดช่วงไหน" clearable aria-label="ช่วงวันครบกำหนด" />
        <Segmented
          value={dueFilter}
          onChange={(v) => setDueFilter(v as DueFilter)}
          options={[
            { value: 'any', label: 'ทั้งหมด', icon: ListTodo },
            { value: 'soon', label: `ใกล้ครบกำหนด (${scoped.filter(isSoon).length})`, icon: AlarmClock },
            { value: 'overdue', label: `เลยกำหนด (${scoped.filter(isOverdue).length})`, icon: AlertTriangle },
          ]}
        />
      </FilterBar>

      <div className="max-lg:hidden">
        <TaskBoard tasks={visible} onMove={move} onOpen={setModal} />
      </div>
      {/* มือถือ: รายการตามความด่วน เลื่อนในกรอบตัวเอง (หน้าทั้งหน้าพอดีจอเหมือนเดิม) */}
      <div className="lg:hidden">
        <StatusTabs
          compact
          fill
          ariaLabel="ดูงานขั้นไหน"
          // ไม่เลือก = งานที่ยังค้าง (ต้องทำ + กำลังทำ) · กดแท็บเดิมซ้ำ = กลับไปดูงานค้างทั้งหมด
          activeKey={stage === 'open' ? null : stage}
          onSelect={(k) => setStage(stage === k ? 'open' : (k as TaskStage))}
          tabs={[
            // พอดีจอ 360px · เสร็จแล้วไม่โชว์จำนวน (หลักร้อย ไม่มีประโยชน์)
            { key: 'todo', label: 'ต้องทำ', count: visible.filter((t) => t.status === 'todo').length, tone: STATUS_TONE.todo },
            { key: 'doing', label: 'กำลังทำ', count: visible.filter((t) => t.status === 'doing').length, tone: STATUS_TONE.doing },
            { key: 'done', label: 'เสร็จแล้ว', tone: STATUS_TONE.done },
          ]}
        />
      </div>
      <div className="min-h-0 flex-1 overflow-y-auto pb-3 lg:hidden">
        <TaskList tasks={visible} me={me} canEdit={canEdit} onOpen={setSheet} onSetStatus={setStatus} stage={stage} />
      </div>

      {quickAdd && (
        <TaskQuickAdd
          userId={me}
          people={people}
          brand={brand}
          sortOrder={topOfTodo}
          onMore={(d) => {
            setQuickAdd(false)
            setDraft(d)
            setModal('new')
          }}
          onClose={(created) => {
            setQuickAdd(false)
            if (created) load()
          }}
        />
      )}

      {sheet && (
        <TaskSheet
          key={sheet.id}
          task={sheet}
          userId={me}
          people={people}
          canEdit={canEdit(sheet)}
          onSetStatus={setStatus}
          onEdit={() => {
            setSheet(null)
            setModal(tasks.find((t) => t.id === sheet.id) ?? sheet)
          }}
          onClose={(changed) => {
            setSheet(null)
            if (changed) load()
          }}
        />
      )}

      {modal && (
        <TaskModal
          // สร้างใหม่: ติดแบรนด์ที่กำลังกรองอยู่มาให้ (น่าจะหมายถึงแบรนด์นั้น)
          task={modal === 'new' ? null : modal}
          draft={modal === 'new' ? draft : null}
          defaultBrand={brand}
          sortOrder={topOfTodo}
          userId={me}
          people={people}
          brandOptions={brandOptions}
          onCreateBrand={createBrand}
          isAdmin={isAdmin}
          canEditDetails={modal === 'new' || isAdmin || modal.createdBy === me}
          canEdit={modal === 'new' || canEdit(modal)}
          onClose={(changed) => {
            setModal(null)
            if (changed) load()
          }}
        />
      )}
    </div>
  )
}

function TaskModal({
  task,
  draft,
  defaultBrand,
  sortOrder,
  userId,
  people,
  brandOptions,
  onCreateBrand,
  isAdmin,
  canEditDetails,
  canEdit,
  onClose,
}: {
  /** null = สร้างงานใหม่ */
  task: Task | null
  /** ค่าที่กรอกไว้ในฟอร์มสั้นบนมือถือ */
  draft: TaskDraft | null
  defaultBrand: string | null
  /** ลำดับของงานใหม่ — บนสุดของคอลัมน์ต้องทำ */
  sortOrder: number
  userId: string
  people: TaskPerson[]
  brandOptions: SelectOption[]
  onCreateBrand: (label: string) => string | null
  isAdmin: boolean
  /** ชื่อ/แบรนด์/วันที่ — แอดมินกับคนสร้าง */
  canEditDetails: boolean
  /** สถานะ/โน้ต/รูป — รวมผู้รับผิดชอบ */
  canEdit: boolean
  onClose: (changed: boolean) => void
}) {
  const { showToast } = useToast()
  const [title, setTitle] = useState(task?.title ?? draft?.title ?? '')
  const [notes, setNotes] = useState(task?.notes ?? '')
  const [brand, setBrand] = useState<string | null>(task ? task.brand : defaultBrand)
  const [due, setDue] = useState(task?.dueDate ?? draft?.dueDate ?? '')
  const [status, setStatus] = useState<TaskStatus>(task?.status ?? 'todo')
  const [dueReason, setDueReason] = useState('')
  // วันครบกำหนดใน DB ตอนนี้ — ไทม์ไลน์เปลี่ยนได้ระหว่างเปิดหน้าต่างนี้
  const [savedDue, setSavedDue] = useState(task?.dueDate ?? null)
  const dueMoved = !!task && (due || null) !== savedDue
  const [assignees, setAssignees] = useState<string[]>(task ? task.assignees.map((a) => a.userId) : draft?.assigneeIds ?? [userId])
  const [busy, setBusy] = useState(false)
  const [changed, setChanged] = useState(false)
  // เปิดงานส่วนใหญ่เพื่อดูว่าต้องทำอะไร → แท็บรายละเอียดก่อน · ไทม์ไลน์แยกแท็บ หน้าต่างไม่ยาวเกิน
  const [tab, setTab] = useState<'detail' | 'progress'>('detail')
  // ฟอร์มในแท็บความคืบหน้าส่งปุ่มบันทึกมาไว้ท้ายหน้าต่าง (portal) — ปุ่มอยู่ที่เดียวกันทั้งสองแท็บ
  const [composing, setComposing] = useState(false)
  const [footerSlot, setFooterSlot] = useState<HTMLDivElement | null>(null)
  // หัวหน้าต่างยืดตามชื่องานยาว ๆ — field-sizing ยังไม่ครบทุกเบราว์เซอร์ (Safari เก่า) จึงตั้งความสูงเอง
  const titleRef = useRef<HTMLTextAreaElement>(null)
  useLayoutEffect(() => {
    const el = titleRef.current
    if (!el) return
    el.style.height = 'auto'
    el.style.height = `${el.scrollHeight}px`
  }, [title])

  const syncFromTimeline = async () => {
    setChanged(true)
    if (!task) return
    try {
      const fresh = await getTaskDueStatus(task.id)
      setSavedDue(fresh.dueDate)
      setDue(fresh.dueDate ?? '')
      setStatus(fresh.status)
    } catch {}
  }

  const run = async (fn: () => Promise<void>) => {
    setBusy(true)
    try {
      await fn()
      onClose(true)
    } catch (e) {
      showToast((e as Error).message, 'error')
      setBusy(false)
    }
  }

  const cleanNotes = isRichTextEmpty(notes) ? '' : sanitizeRichText(notes)

  const save = () =>
    run(async () => {
      if (!task) {
        await createTask(
          // ทุกคนมอบงานที่ตัวเองสร้างให้ใครก็ได้ (เจ้าของ 18 พ.ย. 69)
          { title: title.trim(), notes: cleanNotes, dueDate: due || null, brand, sortOrder, assigneeIds: assignees },
          userId
        )
        return
      }
      await updateTask(task.id, {
        notes: cleanNotes,
        status,
        // ผู้รับผิดชอบเลื่อนวันได้ (มีประวัติ) · ชื่อ/แบรนด์ เฉพาะแอดมินกับคนสร้าง
        ...(dueMoved && { dueDate: due || null, dueReason }),
        ...(canEditDetails && { title: title.trim() || task.title, brand }),
      })
      if (canEditDetails) await setTaskAssignees(task.id, task.assignees.map((a) => a.userId), assignees)
    })

  return (
    <Modal
      open
      onClose={() => onClose(changed)}
      // งานที่มีอยู่: ชื่องานเป็นหัวหน้าต่าง แก้ได้ตรงนั้นเลย (เจ้าของ 28 ต.ค. 69)
      title={
        task ? (
          <textarea
            ref={titleRef}
            className="aoo-title-input"
            rows={1}
            value={title}
            onChange={(e) => setTitle(e.target.value.replace(/\n/g, ' '))}
            disabled={!canEditDetails}
            aria-label="ชื่องาน"
            placeholder="ชื่องาน"
          />
        ) : (
          'เพิ่มงาน'
        )
      }
      description={task?.sourceRef ?? undefined}
      maxWidth={560}
      footer={
        tab === 'progress' ? (
          composing ? <div ref={setFooterSlot} className="contents" /> : undefined
        ) : canEdit ? (
          <>
            {task && canEditDetails && (
              <Button
                variant="danger"
                icon="Trash2"
                className="mr-auto"
                disabled={busy}
                onClick={() => run(() => deleteTask(task.id))}
              >
                ลบ
              </Button>
            )}
            <Button onClick={save} loading={busy} disabled={!title.trim()}>
              {task ? 'บันทึก' : 'เพิ่มงาน'}
            </Button>
          </>
        ) : undefined
      }
    >
      {task && (
        <Segmented
          className="aoo-task-modal__tabs"
          value={tab}
          onChange={(v) => setTab(v as 'detail' | 'progress')}
          options={[
            { value: 'detail', label: 'รายละเอียด', icon: FileText },
            { value: 'progress', label: 'ความคืบหน้า', icon: History },
          ]}
        />
      )}

      {tab === 'progress' && task ? (
        <TaskTimeline
          taskId={task.id}
          userId={userId}
          isAdmin={isAdmin}
          canEdit={canEdit}
          people={people}
          dueDate={savedDue}
          onChanged={syncFromTimeline}
          footerSlot={footerSlot}
          onComposingChange={setComposing}
        />
      ) : (
        <div className="space-y-3">
          {!task && (
            <Field label="ชื่องาน" required>
              <Input value={title} onChange={(e) => setTitle(e.target.value)} autoFocus placeholder="ทำอะไร" />
            </Field>
          )}
          <Field label="รายละเอียดงาน" asDiv>
            {canEdit ? (
              <RichTextEditor
                value={notes}
                onChange={setNotes}
                minHeight={72}
                placeholder="ต้องทำอะไร · ข้อมูลที่ต้องรู้ — ความคืบหน้าบันทึกในแท็บความคืบหน้า"
              />
            ) : isRichTextEmpty(notes) ? (
              <p className="text-sm text-gray-500">ไม่มีรายละเอียด</p>
            ) : (
              <RichText html={notes} />
            )}
          </Field>
          {task && (
            <Field label="สถานะ" asDiv>
              <StepSelect
                aria-label="สถานะ"
                value={status}
                onChange={(v) => setStatus(v as TaskStatus)}
                disabled={!canEdit}
                options={TASK_COLUMNS.map((c) => ({
                  value: c.status,
                  label: c.label,
                  icon: STATUS_ICON[c.status],
                  tone: STATUS_TONE[c.status],
                }))}
              />
            </Field>
          )}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <Field label="แบรนด์" asDiv>
              <SelectMenu
                size="md"
                value={brand}
                options={brandOptions}
                onChange={setBrand}
                onCreate={(label) => setBrand(onCreateBrand(label))}
                placeholder="ไม่ระบุ"
                clearable="ไม่ระบุแบรนด์"
                disabled={!canEditDetails}
              />
            </Field>
            <Field label="ครบกำหนด" asDiv>
              <DatePicker value={due} onChange={setDue} disabled={!canEdit} placeholder="ไม่มีกำหนด" />
            </Field>
          </div>
          {dueMoved && task?.dueDate && (
            <Field label="เหตุผลที่เลื่อน" help="เก็บเป็นประวัติในแท็บความคืบหน้า ทุกคนเห็น">
              <Input
                value={dueReason}
                onChange={(e) => setDueReason(e.target.value)}
                placeholder="เช่น ติดต่อแล้ว รอเขานัดวันเข้าไปคุย"
              />
            </Field>
          )}
          <Field label="ผู้รับผิดชอบ" asDiv>
            <AssigneePicker people={people} value={assignees} onChange={setAssignees} editable={canEditDetails} />
          </Field>
          {task && (
            <Field label="รูป" asDiv>
              <TaskImages taskId={task.id} userId={userId} readOnly={!canEdit} onChanged={() => setChanged(true)} />
            </Field>
          )}
        </div>
      )}
    </Modal>
  )
}
