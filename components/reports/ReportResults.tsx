// components/reports/ReportResults.tsx - Updated with pagination

'use client'

import { Skeleton, DataTable } from '@/components/shared'
import { useEffect, useState } from 'react'
import { Clock, ChevronLeft, ChevronRight, ClipboardList, Inbox } from 'lucide-react'
import { format } from 'date-fns'
import { HelpTooltip, Textarea, Input, Checkbox, Pill, Card, CardContent, CardHeader, CardTitle, Button, SelectMenu, TabBar, TabItem, EmptyState, Alert, Modal, Field } from '@/components/aoo'
import { createClient } from '@/lib/supabase/client'
import { th } from 'date-fns/locale'
import { AttendanceReportData, AttendanceReportFilters, AttendanceReportResponse } from '@/lib/services/reportService'
import { backfillWorkDay, editCheckinTimes, getCheckinsForDay, type CheckinTimeRow } from '@/lib/services/checkinService'
import UserScheduleDialog from '@/components/users/UserScheduleDialog'
import PersonalReport from './PersonalReport'
import { useAuth } from '@/hooks/useAuth'
import { useToast } from '@/hooks/useToast'
interface ReportResultsProps {
  reportData: AttendanceReportData[]
  /** แถวเต็มช่วงหลังกรองคน/สาขา (รวมวันขาด ทุกหน้า) — แท็บตารางวันใช้ ไม่ต้อง query เอง */
  fullData: AttendanceReportData[]
  summaryData: any[]
  loading: boolean
  filters: AttendanceReportFilters | null
  pagination?: AttendanceReportResponse['pagination']
  onPageChange?: (page: number) => void
  pageSize?: number
  onPageSizeChange?: (size: number) => void
  /** เรียกหลัง HR เติมวันทำงานสำเร็จ — ให้หน้าแม่ดึงรายงานใหม่ */
  onDataChanged?: () => void
}

export default function ReportResults({
  reportData,
  fullData,
  summaryData,
  loading,
  filters,
  pagination,
  onPageChange,
  pageSize = 50,
  onPageSizeChange,
  onDataChanged,
}: ReportResultsProps) {
  // ตารางวันขึ้นก่อน — เจ้าของบอกดูง่ายที่สุด เห็นทั้งเดือนในตาเดียว
  const [activeTab, setActiveTab] = useState('calendar')
  const [loadingPage, setLoadingPage] = useState(false)
  const { userData } = useAuth()
  // เติมวันได้เฉพาะ HR/แอดมิน — RLS ฝั่งฐานข้อมูลกันซ้ำอีกชั้น
  const canBackfill = userData?.role === 'hr' || userData?.role === 'admin'
  const [backfillFor, setBackfillFor] = useState<AttendanceReportData | null>(null)
  const [editFor, setEditFor] = useState<AttendanceReportData | null>(null)
  // กดชื่อพนักงาน → รายงานรายคนทั้งช่วง ลงรายวัน (เจ้าของสั่ง 18 ส.ค. 69)
  // ของเดิมกดชื่อแล้วเปิดแก้ตารางเลย — ย้ายไปเป็นปุ่มในรายงานรายคนแทน
  // เพราะดูของใครอยู่แล้วค่อยกดแก้ตารางเขา ต่อเนื่องกว่า
  const [scheduleFor, setScheduleFor] = useState<{ userId: string; name: string } | null>(null)
  const [personFor, setPersonFor] = useState<{ userId: string; name: string } | null>(null)
  const openPerson = (userId: string, name: string) => setPersonFor({ userId, name })
  
  // Handle page change with loading state
  const handlePageChange = async (page: number) => {
    if (!onPageChange || loadingPage) return
    
    // เพิ่ม delay เล็กน้อยเพื่อให้เห็น loading state
    setLoadingPage(true)
    
    // Scroll to top
    window.scrollTo({ top: 0, behavior: 'smooth' })
    
    try {
      await onPageChange(page)
    } finally {
      // เพิ่ม delay เล็กน้อยเพื่อให้ UX ดีขึ้น
      setTimeout(() => {
        setLoadingPage(false)
      }, 300)
    }
  }
  
  // Empty State
  if (!loading && reportData.length === 0) {
    return (
      <Card>
        <EmptyState icon={<Clock size={40} />} title="เลือกช่วงเวลาด้านบน — ระบบดึงข้อมูลให้อัตโนมัติ" />
      </Card>
    )
  }
  
  // Loading State
  if (loading) {
    return null
  }
  
  return (
    <Card padding={0}>
      <CardHeader className="pb-3">
        <div className="flex justify-between items-center gap-2">
          <CardTitle icon={ClipboardList} tone="grape">
            ผลลัพธ์รายงาน
            {pagination && (
              <span className="text-sm font-normal text-gray-500 ml-2">
                ({reportData.length} / {pagination.totalRecords} รายการ)
              </span>
            )}
          </CardTitle>
          {filters && (
            <Pill tone="neutral">
              {format(filters.startDate, 'dd MMM', { locale: th })} –{' '}
              {format(filters.endDate, 'dd MMM yyyy', { locale: th })}
            </Pill>
          )}
        </div>
      </CardHeader>
      <CardContent>
        <>
          <TabBar className="grid w-full grid-cols-3">
            <TabItem active={activeTab === 'calendar'} onClick={() => setActiveTab('calendar')} label="ตารางวัน" />
            <TabItem active={activeTab === 'daily'} onClick={() => setActiveTab('daily')} label="รายวัน" />
            <TabItem active={activeTab === 'summary'} onClick={() => setActiveTab('summary')} label="สรุปรายคน" />
          </TabBar>

          {/* Day slot — ช่องวันของทุกคนเรียงตรงกัน เห็นทั้งเดือนในตาเดียว */}
          {activeTab === 'calendar' && (<div className="mt-4">
            {activeTab === 'calendar' && (
              <DaySlotGrid
                filters={filters}
                rows={fullData}
                summaryData={summaryData}
                onNameClick={openPerson}
              />
            )}
          </div>)}


          {/* Daily Report */}
          {activeTab === 'daily' && (<div className="mt-4">
            {loadingPage ? (
              <div className="space-y-2">
                <Skeleton rows={10} />
              </div>
            ) : (
              <>
                <DailyReportTable
                  data={reportData}
                  canBackfill={canBackfill}
                  onBackfill={setBackfillFor}
                  onEditTime={setEditFor}
                />
                <PaginationControls
                  pagination={pagination}
                  onPageChange={handlePageChange}
                  loading={loadingPage}
                  pageSize={pageSize}
                  onPageSizeChange={onPageSizeChange}
                />
              </>
            )}
          </div>)}
          
          {/* Summary Report */}
          {activeTab === 'summary' && (<div className="mt-4">
            <SummaryReportTable data={summaryData} onNameClick={openPerson} />
          </div>)}
        </>
      </CardContent>

      {backfillFor && (
        <BackfillDayDialog
          record={backfillFor}
          onClose={() => setBackfillFor(null)}
          onSaved={() => {
            setBackfillFor(null)
            onDataChanged?.()
          }}
        />
      )}

      {editFor && (
        <EditTimeDialog
          record={editFor}
          onClose={() => setEditFor(null)}
          onSaved={() => {
            setEditFor(null)
            onDataChanged?.()
          }}
        />
      )}

      {personFor && (
        <PersonalReport
          userName={personFor.name}
          rows={fullData.filter((r) => r.userId === personFor.userId)}
          summary={(summaryData || []).find((x: any) => x.userId === personFor.userId)}
          onClose={() => setPersonFor(null)}
          onEditSchedule={
            canBackfill
              ? () => {
                  setScheduleFor(personFor)
                  setPersonFor(null)
                }
              : undefined
          }
        />
      )}

      {scheduleFor && (
        <UserScheduleDialog
          userId={scheduleFor.userId}
          name={scheduleFor.name}
          onClose={() => {
            setScheduleFor(null)
            // ตารางเวรเปลี่ยน = มา/ขาดเปลี่ยน — หน้าแม่บังคับดึงก้อนใหม่ (force)
            onDataChanged?.()
          }}
        />
      )}
    </Card>
  )
}

/**
 * HR เติมวันทำงานย้อนหลัง — ใช้กับวันที่ขึ้น "ขาด" แต่พิสูจน์ได้ว่ามาทำงานจริง
 * บังคับกรอกเหตุผล และรายงานจะติดหมายเหตุ "HR เติมวันทำงานย้อนหลัง" เสมอ
 */
function BackfillDayDialog({
  record,
  onClose,
  onSaved,
}: {
  record: AttendanceReportData
  onClose: () => void
  onSaved: () => void
}) {
  const { showToast } = useToast()
  const [inTime, setInTime] = useState('09:00')
  const [outTime, setOutTime] = useState('18:00')
  const [reason, setReason] = useState('')
  const [saving, setSaving] = useState(false)

  const save = async () => {
    try {
      setSaving(true)
      await backfillWorkDay({
        userId: record.userId,
        userName: record.userName,
        workDate: record.date,
        inTime,
        outTime,
        reason,
      })
      showToast('เติมวันทำงานแล้ว', 'success')
      onSaved()
    } catch (e) {
      showToast((e as Error).message, 'error')
    } finally {
      setSaving(false)
    }
  }

  return (
    <Modal
      open
      onClose={onClose}
      maxWidth={384}
      title="เติมวันทำงานย้อนหลัง"
      description={`${record.userName} · ${format(new Date(record.date), 'dd MMM yyyy', { locale: th })}`}
      footer={
        <>
          <Button variant="soft" size="sm" onClick={onClose} disabled={saving}>
            ยกเลิก
          </Button>
          <Button size="sm" onClick={save} loading={saving} disabled={!reason.trim()}>
            {saving ? 'กำลังบันทึก...' : 'เติมวันนี้ให้'}
          </Button>
        </>
      }
    >
      <div className="space-y-4">
        <div className="grid grid-cols-2 gap-3">
          <Field label="เวลาเข้า">
            <Input type="time" value={inTime} onChange={(e) => setInTime(e.target.value)} />
          </Field>
          <Field label="เวลาออก">
            <Input type="time" value={outTime} onChange={(e) => setOutTime(e.target.value)} />
          </Field>
        </div>

        <Field label="เหตุผล / หลักฐาน (บังคับ)">
          <Textarea
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            placeholder="เช่น มีรูปถ่ายหน้างาน · หัวหน้ายืนยันว่ามาทำงาน แต่ลืมเช็คอิน"
            rows={2}
          />
        </Field>
      </div>
    </Modal>
  )
}

/**
 * HR corrects in/out time of a day that already has check-ins (owner, 26 Dec 2569)
 * — e.g. staff pressed check-out at the wrong time. Reason is required;
 * every change is logged to checkin_edits.
 */
function EditTimeDialog({
  record,
  onClose,
  onSaved,
}: {
  record: AttendanceReportData
  onClose: () => void
  onSaved: () => void
}) {
  const { showToast } = useToast()
  const { userData } = useAuth()
  const [rows, setRows] = useState<CheckinTimeRow[] | null>(null)
  const [pickedId, setPickedId] = useState<string | null>(null)
  const [inTime, setInTime] = useState('')
  const [outTime, setOutTime] = useState('')
  const [nextDay, setNextDay] = useState(false)
  const [approveOt, setApproveOt] = useState(false)
  const [reason, setReason] = useState('')
  const [saving, setSaving] = useState(false)

  const pick = (r: CheckinTimeRow) => {
    setPickedId(r.id)
    setInTime(format(r.checkinTime, 'HH:mm'))
    setOutTime(r.checkoutTime ? format(r.checkoutTime, 'HH:mm') : '')
    setNextDay(!!r.checkoutTime && format(r.checkoutTime, 'yyyy-MM-dd') !== format(r.checkinTime, 'yyyy-MM-dd'))
    setApproveOt(r.overtimeApproved)
  }

  useEffect(() => {
    getCheckinsForDay(record.userId, record.date)
      .then((list) => {
        setRows(list)
        if (list[0]) pick(list[0])
      })
      .catch((e) => showToast((e as Error).message, 'error'))
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [record.userId, record.date])

  const picked = rows?.find((r) => r.id === pickedId) ?? null

  const save = async () => {
    if (!picked || !userData?.id) return
    try {
      setSaving(true)
      const day = format(picked.checkinTime, 'yyyy-MM-dd')
      const checkin = new Date(`${day}T${inTime}:00+07:00`)
      const checkout = new Date(`${day}T${outTime}:00+07:00`)
      if (nextDay) checkout.setDate(checkout.getDate() + 1)
      await editCheckinTimes({
        checkinId: picked.id,
        checkinTime: checkin,
        checkoutTime: checkout,
        approveOvertime: approveOt,
        editedBy: userData.id,
        editedByName: userData.displayName || userData.fullName,
        reason,
      })
      showToast('แก้เวลาแล้ว คิดชั่วโมงใหม่ให้แล้ว', 'success')
      onSaved()
    } catch (e) {
      showToast((e as Error).message, 'error')
    } finally {
      setSaving(false)
    }
  }

  return (
    <Modal
      open
      onClose={onClose}
      maxWidth={420}
      title="แก้เวลาเข้า-ออกงาน"
      description={`${record.userName} · ${format(new Date(record.date), 'dd MMM yyyy', { locale: th })}`}
      footer={
        <>
          <Button variant="soft" size="sm" onClick={onClose} disabled={saving}>
            ยกเลิก
          </Button>
          <Button size="sm" onClick={save} loading={saving} disabled={!picked || !inTime || !outTime || !reason.trim()}>
            {saving ? 'กำลังบันทึก...' : 'บันทึกเวลาใหม่'}
          </Button>
        </>
      }
    >
      {rows === null ? (
        <Skeleton rows={3} />
      ) : rows.length === 0 ? (
        <EmptyState size="sm" icon={<Inbox size={28} />} title="ไม่พบเช็คอินของวันนี้" />
      ) : (
        <div className="space-y-4">
          {/* Several shifts in one day — pick which one to fix */}
          {rows.length > 1 && (
            <Field label="เลือกกะที่จะแก้" asDiv>
              <div className="aoo-chips">
                {rows.map((r) => (
                  <button
                    key={r.id}
                    type="button"
                    className="aoo-chip"
                    aria-pressed={r.id === pickedId}
                    onClick={() => pick(r)}
                  >
                    {format(r.checkinTime, 'HH:mm')}–{r.checkoutTime ? format(r.checkoutTime, 'HH:mm') : '…'}
                  </button>
                ))}
              </div>
            </Field>
          )}

          {picked && (
            <p className="text-xs text-gray-500">
              เดิม: เข้า {format(picked.checkinTime, 'HH:mm')} · ออก{' '}
              {picked.checkoutTime ? format(picked.checkoutTime, 'dd/MM HH:mm') : 'ยังไม่เช็คเอาท์'}
              {picked.locationName ? ` · ${picked.locationName}` : ''}
            </p>
          )}

          <div className="grid grid-cols-2 gap-3">
            <Field label="เวลาเข้า">
              <Input type="time" value={inTime} onChange={(e) => setInTime(e.target.value)} />
            </Field>
            <Field label="เวลาออก">
              <Input type="time" value={outTime} onChange={(e) => setOutTime(e.target.value)} />
            </Field>
          </div>

          <label className="flex items-center gap-2 text-sm">
            <Checkbox checked={nextDay} onChange={setNextDay} />
            ออกงานวันถัดไป (กะข้ามคืน)
          </label>
          <label className="flex items-center gap-2 text-sm">
            <Checkbox checked={approveOt} onChange={setApproveOt} />
            นับเวลาที่เกินเวลาปิดเป็นโอที
          </label>

          <Field label="เหตุผล (บังคับ)">
            <Textarea
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder="เช่น กดเช็คเอาท์ผิดเวลา · ออกงานจริง 18:00 หัวหน้ายืนยัน"
              rows={2}
            />
          </Field>
        </div>
      )}
    </Modal>
  )
}

// Pagination Controls Component
function PaginationControls({
  pagination,
  onPageChange,
  loading = false,
  pageSize,
  onPageSizeChange,
}: {
  pagination?: AttendanceReportResponse['pagination']
  onPageChange?: (page: number) => void
  loading?: boolean
  pageSize?: number
  onPageSizeChange?: (size: number) => void
}) {
  const getPageNumbers = (currentPage: number, totalPages: number) => {
    const pages: (number | string)[] = []
    const max = 7
    const half = Math.floor(max / 2)
    let start = Math.max(1, currentPage - half)
    let end = Math.min(totalPages, currentPage + half)
    if (currentPage <= half) end = Math.min(totalPages, max)
    if (currentPage + half >= totalPages) start = Math.max(1, totalPages - max + 1)
    if (start > 1) { pages.push(1); if (start > 2) pages.push('...') }
    for (let i = start; i <= end; i++) pages.push(i)
    if (end < totalPages) { if (end < totalPages - 1) pages.push('...'); pages.push(totalPages) }
    return pages
  }

  const showPages = pagination && pagination.totalPages > 1

  return (
    <div className="flex items-center justify-between mt-4 pt-3 border-t border-gray-100 px-1">
      {/* Left: rows per page */}
      <div className="flex items-center gap-2">
        <span className="text-xs text-gray-500">แสดง</span>
        <div className="w-20">
          <SelectMenu
            size="sm"
            value={String(pageSize ?? 50)}
            options={[20, 50, 100, 200].map((n) => ({ value: String(n), label: String(n) }))}
            onChange={(v) => v && onPageSizeChange?.(Number(v))}
          />
        </div>
        <span className="text-xs text-gray-500">รายการ/หน้า</span>
        {pagination && (
          <span className="text-xs text-gray-400 ml-2">
            หน้า {pagination.currentPage} / {pagination.totalPages}
          </span>
        )}
      </div>

      {/* Right: page navigation */}
      {showPages && (
        <div className="flex items-center gap-1">
          <Button variant="soft" size="sm" onClick={() => onPageChange?.(pagination!.currentPage - 1)}
 disabled={!pagination!.hasPrev || loading}
 className="h-7 w-7 p-0">
            <ChevronLeft className="h-3.5 w-3.5" />
          </Button>

          {getPageNumbers(pagination!.currentPage, pagination!.totalPages).map((page, i) => (
            <div key={i}>
              {page === '...' ? (
                <span className="px-1.5 text-xs text-gray-400">...</span>
              ) : (
                <Button variant={page === pagination!.currentPage ? 'primary' : 'secondary'} size="sm" onClick={() => onPageChange?.(page as number)}
 disabled={loading}
 className="h-7 min-w-[28px] px-1.5">
                  {page}
                </Button>
              )}
            </div>
          ))}

          <Button variant="soft" size="sm" onClick={() => onPageChange?.(pagination!.currentPage + 1)}
 disabled={!pagination!.hasNext || loading}
 className="h-7 w-7 p-0">
            <ChevronRight className="h-3.5 w-3.5" />
          </Button>
        </div>
      )}
    </div>
  )
}

// Daily Report Table Component
function DailyReportTable({
  data,
  canBackfill,
  onBackfill,
  onEditTime,
}: {
  data: AttendanceReportData[]
  canBackfill: boolean
  onBackfill: (r: AttendanceReportData) => void
  onEditTime: (r: AttendanceReportData) => void
}) {
  if (data.length === 0) {
    return (
      <EmptyState size="sm" icon={<Inbox size={28} />} title="ไม่มีข้อมูลตามเงื่อนไขที่เลือก" />
    )
  }
  
  return (
    <div className="overflow-x-auto">
      <DataTable
        columns={[
          { key: 'date', header: 'วันที่', mobilePrimary: true, cell: (record) => format(new Date(record.date), 'dd/MM/yyyy'), sortValue: (record) => record.date },
          { key: 'name', header: 'ชื่อพนักงาน', cell: (record) => record.userName, sortValue: (record) => record.userName },
          { key: 'in', header: 'เวลาเข้า', cell: (record) => <Pill tone={record.firstCheckIn === '-' ? 'neutral' : 'success'}>{record.firstCheckIn}</Pill> },
          { key: 'out', header: 'เวลาออก', cell: (record) => <Pill tone={record.lastCheckOut === '-' ? 'neutral' : 'sky'}>{record.lastCheckOut}</Pill> },
          { key: 'hours', header: 'รวม (ชม.)', cell: (record) => (record.totalHours > 0 ? <span className="font-medium">{record.totalHours}</span> : '-'), sortValue: (record) => record.totalHours },
          { key: 'location', header: 'สถานที่', hideOnMobile: true, cell: (record) => record.locationName || 'เช็คอินนอกสถานที่' },
          { key: 'status', header: 'สถานะ', cell: (record) => <AttendanceStatusBadge status={record.status} isLate={record.isLate} lateMinutes={record.lateMinutes} /> },
          { key: 'note', header: 'หมายเหตุ', hideOnMobile: true, cell: (record) => <span className="text-sm text-gray-600">{record.note || '-'}</span> },
          ...(canBackfill
            ? [{
                key: 'backfill', header: '', align: 'right' as const, mobileFooterAction: true,
                cell: (record: (typeof data)[number]) =>
                  record.status === 'absent' ? (
                    <Button variant="soft" size="sm" onClick={() => onBackfill(record)}>เติมวัน</Button>
                  ) : record.firstCheckIn !== '-' ? (
                    <Button variant="soft" size="sm" icon="Pencil" onClick={() => onEditTime(record)}>แก้เวลา</Button>
                  ) : null,
              }]
            : []),
        ]}
        rows={data}
        rowKey={(record, index) => `${record.date}-${record.userId}-${index}`}
        emptyTitle="ไม่มีข้อมูล"
      />
    </div>
  )
}

// Summary Report Table Component
function SummaryReportTable({
  data,
  onNameClick,
}: {
  data: any[]
  onNameClick?: (userId: string, name: string) => void
}) {
  if (!data || data.length === 0) {
    return (
      <EmptyState size="sm" icon={<Inbox size={28} />} title="ไม่มีข้อมูลสรุป" />
    )
  }
  
  // คนมีปัญหา (ขาดงาน) ขึ้นก่อนเสมอ — ขาดมากอยู่บนสุด ที่เหลือไล่ตามชื่อ
  const sorted = [...data].sort(
    (a, b) => (b.absentDays - a.absentDays) || a.userName.localeCompare(b.userName, 'th')
  )
  const problemCount = sorted.filter((s) => s.absentDays > 0).length

  return (
    <div className="overflow-x-auto">
      {problemCount > 0 && (
        <Alert tone="error" className="mb-3">
          มีพนักงานขาดงาน (ไม่เช็คอินในวันทำงาน) {problemCount} คนในช่วงนี้ — แสดงไว้บนสุดแล้ว
          ถ้าพิสูจน์ได้ว่ามาทำงานจริง กดเติมวันได้ในแท็บรายวัน
        </Alert>
      )}
      <DataTable
        columns={[
          {
            key: 'name', header: 'ชื่อพนักงาน', mobilePrimary: true, sortValue: (summary) => summary.userName,
            cell: (summary) =>
              onNameClick && summary.userId ? (
                <Button variant="link" size="sm" onClick={() => onNameClick(summary.userId, summary.userName)} title="กดเพื่อดูรายงานรายคน">
                  {summary.userName}
                </Button>
              ) : (
                <span className="font-medium">{summary.userName}</span>
              ),
          },
          { key: 'expected', header: 'ควรมา', align: 'center', cell: (summary) => <span className="text-gray-600">{summary.expectedDays ?? summary.presentDays + summary.absentDays}</span> },
          { key: 'present', header: 'มาจริง', align: 'center', sortValue: (summary) => summary.presentDays, cell: (summary) => <Pill tone="success">{summary.presentDays}</Pill> },
          { key: 'absent', header: 'วันขาด', align: 'center', sortValue: (summary) => summary.absentDays, cell: (summary) => <Pill tone={summary.absentDays > 0 ? 'danger' : 'neutral'}>{summary.absentDays}</Pill> },
          { key: 'late', header: 'วันสาย', align: 'center', sortValue: (summary) => summary.lateDays, cell: (summary) => <Pill tone={summary.lateDays > 0 ? 'danger' : 'neutral'}>{summary.lateDays}</Pill> },
          { key: 'hours', header: 'รวมชั่วโมง', align: 'center', sortValue: (summary) => summary.totalHours, cell: (summary) => <span className="font-medium">{summary.totalHours.toFixed(2)}</span> },
          { key: 'avg', header: 'เฉลี่ย/วัน', align: 'center', hideOnMobile: true, cell: (summary) => (summary.averageHoursPerDay || 0).toFixed(2) },
        ]}
        rows={sorted}
        rowKey={(summary, index) => String(summary.userId || index)}
        rowClassName={(summary) => (summary.absentDays > 0 ? 'bg-red-50/60' : undefined)}
        emptyTitle="ไม่มีข้อมูล"
      />
    </div>
  )
}

// Status Badge Component
function AttendanceStatusBadge({ 
  status, 
  isLate, 
  lateMinutes 
}: { 
  status: string
  isLate: boolean
  lateMinutes: number
}) {
  if (status === 'absent') {
    return <Pill tone="danger">ขาด</Pill>
  }
  
  if (status === 'holiday') {
    return <Pill tone="neutral">วันหยุด</Pill>
  }
  
  if (status === 'late' || isLate) {
    return (
      <Pill tone="danger">
        สาย {lateMinutes > 0 ? `${lateMinutes} นาที` : ''}
      </Pill>
    )
  }
  
  return <Pill tone="success">ปกติ</Pill>
}

/* ------------------------------------------------------------------ *
 *  Day slot — แต่ละคนหนึ่งแถว ช่องวันที่เรียงตรงกันทุกคน
 *  เขียว=มา · ชมพู=WFH · ม่วง=นอกสถานที่ · แดงอ่อน=มาสาย · แดง=ขาด · เหลือง=ลา · เทา=วันหยุด
 * ------------------------------------------------------------------ */
type DaySlotSummary = { present: number; absent: number; leave: number; total: number }

function DaySlotGrid({
  filters,
  rows,
  summaryData,
  onNameClick,
}: {
  filters: AttendanceReportFilters | null
  /** แถวเต็มช่วงหลังกรองคน/สาขา (รวมวันขาด) — มาจาก cache เดียวกับแท็บอื่น ไม่ query เอง */
  rows: AttendanceReportData[]
  summaryData: any[]
  onNameClick?: (userId: string, name: string) => void
}) {
  // เลขใช้ของแท็บสรุป — คิดกะหมุนเวียน/เลื่อนวันหยุดให้แล้ว
  const sumByUser = new Map<string, DaySlotSummary>(
    (summaryData || []).map((x: any) => [
      x.userId,
      {
        present: x.presentDays,
        absent: x.absentDays,
        leave: x.leaveDays ?? 0,
        total: x.totalDays,
      },
    ])
  )

  if (!filters) return null

  // แสดงคอลัมน์เต็มช่วงที่เลือก (ทั้งเดือน 30-31 วัน · ก.พ. = สิ้นเดือนจริง) —
  // ตารางกว้างคงที่ ไม่ขยับทุกวัน วันอนาคตเว้นช่องว่างไว้ (เจ้าของขอ 14 ส.ค. 69)
  // ข้อมูลวันอนาคตไม่ถูกดึงอยู่แล้ว (fetch ตัด p_to ที่วันนี้) — ว่างที่ระดับช่องพอ
  // เทียบเป็นวันล้วน ไม่ใช่ Date ตรง ๆ — เวลาที่ติดมากับ filters ทำให้วันสุดท้ายหลุด
  const today = format(new Date(), 'yyyy-MM-dd')
  const endStr = format(filters.endDate, 'yyyy-MM-dd')
  const days: string[] = []
  for (let d = new Date(filters.startDate); format(d, 'yyyy-MM-dd') <= endStr; d.setDate(d.getDate() + 1)) {
    days.push(format(d, 'yyyy-MM-dd'))
  }

  type Cell = { status: string; late: boolean; note: string; hours: number; ctype?: string; loc?: string; inAt?: string; outAt?: string; lateMin?: number }
  const byUser = new Map<
    string,
    { userId: string; name: string; cells: Map<string, Cell>; sum: DaySlotSummary }
  >()
  for (const r of rows) {
    let u = byUser.get(r.userId)
    if (!u) {
      u = {
        userId: r.userId,
        name: r.userName,
        cells: new Map(),
        sum: sumByUser.get(r.userId) ?? { present: 0, absent: 0, leave: 0, total: 0 },
      }
      byUser.set(r.userId, u)
    }
    u.cells.set(r.date, {
      status: r.status,
      late: r.isLate,
      note: r.note || '',
      hours: r.totalHours,
      ctype: r.checkinType,
      loc: r.locationName,
      inAt: r.firstCheckIn,
      outAt: r.lastCheckOut,
      lateMin: r.lateMinutes,
    })
  }

  // คนขาดมากอยู่บนสุด — เหมือนแท็บสรุป
  const people = [...byUser.values()].sort(
    (a, b) => b.sum.absent - a.sum.absent || a.name.localeCompare(b.name, 'th')
  )

  // จุดนอกสถานที่กดเปิดแผนที่ได้ — พิกัดไม่ได้ติดมากับรายงาน จึงไปดึงจากเช็คอินตอนกด
  // (เปิดแท็บก่อน await — ไม่งั้น popup blocker กันการเปิดหลัง async)
  const openCheckinMap = async (userId: string, date: string) => {
    const win = window.open('about:blank', '_blank')
    const { data } = await createClient()
      .from('checkins')
      .select('checkin_lat, checkin_lng')
      .eq('user_id', userId)
      .eq('work_date', date)
      .order('checkin_time')
      .limit(1)
      .maybeSingle()
    if (data && win) win.location.href = `https://maps.google.com/?q=${data.checkin_lat},${data.checkin_lng}`
    else win?.close()
  }

  // สีของ "มา" แยกตามที่เช็คอิน — เจ้าของขอให้เห็นจากสีเลยว่าเข้าสาขาหรือนอกสถานที่
  // สีตามสถานะมาตรฐาน (โทเคนใน globals.css): สาขา = leaf · WFH = pink · นอกสถานที่ = grape
  const presenceClass = (c: Cell): string =>
    c.ctype === 'offsite'
      ? 'bg-[var(--grape-500)]'
      : c.ctype === 'wfh'
        ? 'bg-[var(--pink-500)]'
        : 'bg-[var(--leaf-500)]'

  const cellClass = (c?: Cell): string => {
    if (!c) return 'bg-gray-50'
    // สาย/ขาด = แดงทั้งคู่ตามสถานะมาตรฐาน — สายใช้แดงอ่อนให้ยังแยกออกจากขาด
    if (c.status === 'absent') return 'bg-[var(--ruby-500)]'
    if (c.status === 'late') return 'bg-[var(--ruby-300)]'
    if (c.status === 'normal') return presenceClass(c)
    // holiday รวม ลา/วันหยุดตามตาราง/ไม่ต้องเช็คอิน — แยกด้วยหมายเหตุ
    if (c.hours > 0) return `${presenceClass(c)} ring-1 ring-[var(--leaf-700)]` // มาทำงานวันหยุด
    if (c.note.includes('ลา')) return 'bg-[var(--sun-500)]'
    // หยุดชดเชยจากใบสลับวันหยุด — ต่างจากวันหยุดประจำเฉย ๆ ต้องดูออกจากตาราง
    if (c.note.includes('หยุดชดเชย')) return 'bg-gray-200 ring-1 ring-[var(--grape-500)]'
    return 'bg-gray-200'
  }

  // ช่วงยาวกว่า 1 เดือน: คงขนาดจุดไว้แล้วเลื่อนแนวนอนแทน (ชื่อตรึงซ้าย มา/ขาดตรึงขวา)
  // — บีบ 90+ จุดลงจอเดียวจะดูไม่ออก ส่วนภาพรวมแบบย่อมีหน้า Performance อยู่แล้ว
  const scrollMode = days.length > 31
  const monthSegs: { label: string; count: number }[] = []
  if (scrollMode) {
    for (const d of days) {
      const label = format(new Date(d), 'MMM yyyy', { locale: th })
      const last = monthSegs[monthSegs.length - 1]
      if (last && last.label === label) last.count++
      else monthSegs.push({ label, count: 1 })
    }
  }
  const monthStart = (d: string) => scrollMode && d.slice(8) === '01'

  const dayHead = (d: string) => (
    <th
      key={d}
      className={`border-b border-gray-100 bg-gray-50 px-0.5 py-1 text-center font-normal text-gray-400 ${
        scrollMode ? 'min-w-6' : ''
      } ${monthStart(d) ? 'border-l-2 border-l-gray-200' : ''}`}
    >
      <span className="block text-xs leading-tight">
        {['อา', 'จ', 'อ', 'พ', 'พฤ', 'ศ', 'ส'][new Date(d).getDay()]}
      </span>
      <span className="block leading-tight">{Number(d.slice(8))}</span>
    </th>
  )

  const legend = [
    ['bg-[var(--leaf-500)]', 'มาทำงาน (สาขา)'],
    ['bg-[var(--grape-500)]', 'นอกสถานที่'],
    ['bg-[var(--pink-500)]', 'WFH'],
    ['bg-[var(--ruby-300)]', 'มาสาย'],
    ['bg-[var(--ruby-500)]', 'ขาด'],
    ['bg-[var(--sun-500)]', 'ลา'],
    ['bg-gray-200', 'วันหยุด/ไม่ต้องเช็คอิน'],
    ['bg-gray-200 ring-1 ring-[var(--grape-500)]', 'หยุดชดเชย (สลับวันหยุด)'],
  ] as const

  return (
    <div>
      <div className="mb-3 flex flex-wrap items-center gap-3 text-xs text-gray-600">
        {legend.map(([cls, label]) => (
          <span key={label} className="flex items-center gap-1.5">
            <span className={`inline-block h-3 w-3 rounded-sm ${cls}`} />
            {label}
          </span>
        ))}
      </div>

      <div className="overflow-x-auto rounded-lg border border-gray-100">
        <table className={`${scrollMode ? '' : 'w-full table-fixed'} border-collapse text-xs`}>
          <thead>
            <tr>
              <th
                rowSpan={scrollMode ? 2 : 1}
                className="sticky left-0 z-10 w-44 min-w-44 border-b border-gray-100 bg-gray-50 px-3 py-1.5 text-left font-medium text-gray-600"
              >
                พนักงาน
              </th>
              {scrollMode
                ? monthSegs.map((seg) => (
                    <th
                      key={seg.label}
                      colSpan={seg.count}
                      className="border-b border-l-2 border-gray-100 border-l-gray-200 bg-gray-50 px-2 py-1 text-left text-xs font-medium text-gray-500"
                    >
                      {seg.label}
                    </th>
                  ))
                : days.map(dayHead)}
              <th
                rowSpan={scrollMode ? 2 : 1}
                className={`w-28 min-w-28 border-b border-gray-100 bg-gray-50 px-2 py-1.5 text-center font-medium text-gray-600 ${
                  scrollMode ? 'sticky right-0 z-10 border-l border-l-gray-100' : ''
                }`}
              >
                มา/ขาด
              </th>
            </tr>
            {scrollMode && <tr>{days.map(dayHead)}</tr>}
          </thead>
          <tbody>
            {people.map((p) => (
              <tr key={p.userId} className="border-b border-gray-50 last:border-0">
                <td className="sticky left-0 z-10 max-w-44 truncate bg-white px-3 py-1 text-gray-800">
                  {onNameClick ? (
                    <button
                      type="button"
                      onClick={() => onNameClick(p.userId, p.name)}
                      className="max-w-full truncate text-left hover:text-[var(--grape-700)] hover:underline"
                      title="กดเพื่อดูรายงานรายคน"
                    >
                      {p.name}
                    </button>
                  ) : (
                    p.name
                  )}
                </td>
                {days.map((d) => {
                  const c = p.cells.get(d)
                  // วันอนาคต = ช่องว่างเปล่า ไม่มีจุด ไม่มี tooltip
                  if (d > today) {
                    return (
                      <td
                        key={d}
                        className={`px-0.5 py-1 text-center ${
                          monthStart(d) ? 'border-l-2 border-l-gray-100' : ''
                        }`}
                      />
                    )
                  }
                  return (
                    <td
                      key={d}
                      className={`px-0.5 py-1 text-center ${
                        monthStart(d) ? 'border-l-2 border-l-gray-100' : ''
                      }`}
                    >
                      <HelpTooltip
                        variant="tooltip"
                        delay={100}
                        content={(() => {
                          const dateStr = format(new Date(d), 'dd MMM', { locale: th })
                          if (!c) return dateStr
                          if (c.status === 'absent') return `${dateStr} · ขาด`
                          const present = c.status === 'normal' || c.status === 'late' || c.hours > 0
                          if (!present) return `${dateStr} · ${c.note || 'วันหยุด'}`
                          const where =
                            c.ctype === 'offsite'
                              ? 'นอกสถานที่'
                              : c.ctype === 'wfh'
                                ? 'ทำงานที่บ้าน'
                                : c.loc || 'สาขา'
                          const lateTxt =
                            c.status === 'late'
                              ? `มาสาย${c.lateMin ? ` ${c.lateMin} นาที` : ''}`
                              : 'มาทำงาน'
                          // 2 บรรทัด: สถานะ · เวลา — อ่านแยกกันง่ายกว่ายัดบรรทัดเดียว
                          return (
                            <span className="block text-left leading-5">
                              <span className="block">
                                {dateStr} · {lateTxt} · {where}
                              </span>
                              {c.inAt && (
                                <span className="block opacity-75">
                                  เข้า {c.inAt}
                                  {c.outAt ? ` – ออก ${c.outAt}` : ' (ยังไม่เช็คเอาท์)'}
                                </span>
                              )}
                              {c.ctype === 'offsite' && (
                                <span className="block opacity-75">กดจุดเพื่อเปิดแผนที่</span>
                              )}
                            </span>
                          )
                        })()}
                        triggerStyle={{ borderBottom: 'none', cursor: 'default', display: 'inline-flex' }}
                      >
                        <span
                          onClick={
                            c?.ctype === 'offsite' ? () => openCheckinMap(p.userId, d) : undefined
                          }
                          title={c?.ctype === 'offsite' ? 'เปิดแผนที่จุดเช็คอิน' : undefined}
                          className={`inline-block h-4 w-4 rounded-sm ${cellClass(c)} ${
                            c?.ctype === 'offsite'
                              ? 'cursor-pointer hover:ring-2 hover:ring-[var(--grape-300)]'
                              : ''
                          }`}
                        />
                      </HelpTooltip>
                    </td>
                  )
                })}
                {(() => {
                  // คู่เลขต้องบวกกันได้เท่าวันที่แสดงของคนนั้น (30/31 ถ้าดูทั้งเดือน)
                  // "ไม่มา" รวมทุกอย่างที่ไม่ได้มา — แตกให้ดูข้างล่างว่าเป็นขาดจริง/ลา/หยุดกี่วัน
                  const missed = Math.max(0, p.sum.total - p.sum.present)
                  const off = Math.max(0, missed - p.sum.absent - p.sum.leave)
                  const breakdown = [
                    p.sum.absent > 0 && `ขาด ${p.sum.absent}`,
                    p.sum.leave > 0 && `ลา ${p.sum.leave}`,
                    off > 0 && `หยุด ${off}`,
                  ]
                    .filter(Boolean)
                    .join(' · ')
                  return (
                    <td
                      className={`whitespace-nowrap px-2 py-1 text-center ${
                        scrollMode ? 'sticky right-0 z-10 border-l border-l-gray-100 bg-white' : ''
                      }`}
                    >
                      <span className="font-semibold text-[var(--leaf-700)]">{p.sum.present}</span>
                      <span className="text-gray-300">/</span>
                      <span
                        className={
                          p.sum.absent > 0 ? 'font-semibold text-[var(--ruby-700)]' : 'text-gray-400'
                        }
                      >
                        {missed}
                      </span>
                      {breakdown && (
                        <span className="block text-xs leading-tight text-gray-400">
                          {breakdown}
                        </span>
                      )}
                    </td>
                  )
                })()}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}
