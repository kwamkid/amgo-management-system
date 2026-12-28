// components/checkin/CheckInButton.tsx

'use client'

import { Skeleton } from '@/components/shared'

import { useState, useEffect } from 'react'
import { useCheckIn } from '@/hooks/useCheckIn'
import SwapDayPrompt from './SwapDayPrompt'
import StockPhotoCard from './StockPhotoCard'
import { useLocations } from '@/hooks/useLocations'
import { useAuth } from '@/hooks/useAuth'
import {
  MapPin,
  AlertCircle,
  Home,
  Camera
} from 'lucide-react'
import { format } from 'date-fns'
import { th } from 'date-fns/locale'
import dynamic from 'next/dynamic'
import TechLoader from '@/components/shared/TechLoader'
import ShiftSelector from './ShiftSelector'
import CameraCapture from './CameraCapture'
import { Shift } from '@/types/location'
import { uploadImage } from '@/lib/supabase/storage'
import { usesLocationShifts } from '@/lib/services/fixedScheduleRules'
import StorageImage from '@/components/shared/StorageImage'
import { Textarea, Alert, Card, CardContent, Button, Pill } from '@/components/aoo'
// Dynamic import CheckInMap
const CheckInMap = dynamic(
  () => import('./CheckInMap'),
  {
    ssr: false,
    loading: () => <Skeleton className="h-52 sm:h-[400px]" rows={7} />
  }
)

export default function CheckInButton() {
  const {
    currentCheckIn,
    isCheckingIn,
    isCheckingOut,
    locationCheckResult,
    currentPosition,
    checkIn,
    checkOut,
    getCurrentLocation,
    swapPromptDate,
    dismissSwapPrompt,
    loading,
    error
  } = useCheckIn()

  const { userData } = useAuth()
  const { locations } = useLocations(true)

  const [showNote, setShowNote] = useState(false)
  const [note, setNote] = useState('')
  const [currentTime, setCurrentTime] = useState(new Date())

  // Shift selector state
  const [showShiftSelector, setShowShiftSelector] = useState(false)
  const [availableShifts, setAvailableShifts] = useState<Shift[]>([])

  // Camera / photo state
  const [showCamera, setShowCamera] = useState(false)
  const [isUploadingPhoto, setIsUploadingPhoto] = useState(false)
  // Pending check-in params stored while camera is open
  const [pendingShift, setPendingShift] = useState<Shift | undefined>(undefined)
  const [pendingIsWFH, setPendingIsWFH] = useState(false)

  // Auto get location on mount
  useEffect(() => {
    if (!loading && !currentPosition) {
      getCurrentLocation()
    }
  }, [loading])

  // Clock
  useEffect(() => {
    const timer = setInterval(() => setCurrentTime(new Date()), 1000)
    return () => clearInterval(timer)
  }, [])

  // อัปโหลดรูปเซลฟี่ขึ้น Supabase Storage
  // คืนเป็น "path" ไม่ใช่ URL — bucket ไม่เปิดสาธารณะ ลิงก์ต้อง sign ตอนแสดงผล
  // และมีอายุจำกัด (ของเดิมคืนลิงก์ที่ใครมีก็เปิดได้ตลอดกาล)
  const uploadPhoto = (blob: Blob): Promise<string> =>
    uploadImage('checkin-photos', userData!.id!, blob)

  // Working time counter
  const getWorkingTime = () => {
    if (!currentCheckIn?.checkinTime) return { hours: 0, minutes: 0, seconds: 0 }
    const checkinTime = currentCheckIn.checkinTime instanceof Date
      ? currentCheckIn.checkinTime
      : new Date(currentCheckIn.checkinTime)
    const totalSeconds = Math.floor((currentTime.getTime() - checkinTime.getTime()) / 1000)
    return {
      hours: Math.floor(totalSeconds / 3600),
      minutes: Math.floor((totalSeconds % 3600) / 60),
      seconds: totalSeconds % 60,
    }
  }

  // Determine shift (if any) and open camera
  const handleCheckInClick = async (isWFH = false) => {
    if (!currentPosition || !locationCheckResult) {
      await getCurrentLocation()
      return
    }

    let shift: Shift | undefined = undefined

    // เลือกกะสาขาเฉพาะ PC หน้าร้าน — คนไม่มีกะ (ออฟฟิศ/คลัง/ผู้จัดการ) ข้ามไปถ่ายรูปเลย
    // ระบบใส่ "เวลาปกติ" ให้เองตอนบันทึก (useCheckIn → fixedScheduleRules)
    const pickLocationShift = usesLocationShifts(userData?.scheduleType)

    if (pickLocationShift && !isWFH && locationCheckResult.canCheckIn && locationCheckResult.locationsInRange.length > 0) {
      const primaryLocation = locationCheckResult.locationsInRange[0]
      const location = locations.find(l => l.id === primaryLocation.id)

      if (location && location.shifts.length > 1) {
        // Multiple shifts: show selector first, camera comes after
        setAvailableShifts(location.shifts)
        setPendingIsWFH(false)
        setShowShiftSelector(true)
        return
      } else if (location && location.shifts.length === 1) {
        shift = location.shifts[0]
      }
    }

    // Open camera with stored pending action
    setPendingShift(shift)
    setPendingIsWFH(isWFH)
    setShowCamera(true)
  }

  // After shift selected → open camera
  const handleShiftSelect = (shift: Shift) => {
    setShowShiftSelector(false)
    setPendingShift(shift)
    setPendingIsWFH(false)
    setShowCamera(true)
  }

  // Camera confirmed → upload → check in
  const handlePhotoCapture = async (blob: Blob) => {
    setIsUploadingPhoto(true)
    try {
      const photoUrl = await uploadPhoto(blob)
      setShowCamera(false)
      await checkIn(pendingShift, pendingIsWFH, photoUrl)
    } catch (e) {
      console.error('Photo upload failed:', e)
      // Still allow check-in without photo if upload fails
      setShowCamera(false)
      await checkIn(pendingShift, pendingIsWFH)
    } finally {
      setIsUploadingPhoto(false)
      setPendingShift(undefined)
      setPendingIsWFH(false)
    }
  }

  const handleCheckOut = async () => {
    await checkOut(note)
    setNote('')
    setShowNote(false)
  }

  if (loading) return <TechLoader />

  const workingTime = getWorkingTime()

  // ─── Already checked in → show checkout UI ───────────────────────────────
  if (currentCheckIn) {
    const checkinTime = currentCheckIn.checkinTime instanceof Date
      ? currentCheckIn.checkinTime
      : new Date(currentCheckIn.checkinTime)

    // ── เช็คอินแล้ว: "งานที่ยังไม่เสร็จ" (รูปหน้าร้าน/สต็อก) ขึ้นก่อน ส่วนเช็คเอาท์ย่อเหลือแถวเดียว
    //    (เจ้าของสั่ง 4 ก.ย. 69) · แผนที่ไม่แสดงในสถานะนี้ — ตัวกันตำแหน่งยังทำงานจากพิกัดอยู่
    const place =
      currentCheckIn.checkinType === 'wfh'
        ? 'Work From Home'
        : currentCheckIn.primaryLocationName || 'นอกสถานที่'
    const shift = currentCheckIn.selectedShiftName
      ? `${currentCheckIn.selectedShiftName} ${currentCheckIn.shiftStartTime}–${currentCheckIn.shiftEndTime}`
      : ''

    return (
      <>
        {/* รูปสต็อก/หน้าร้านประจำวัน — เมนูอยู่หน้าเขาเลยว่าวันนี้ยังไม่ได้ถ่าย โผล่เฉพาะคนที่ถูกตั้งค่า */}
        {userData?.requiresStockPhotos && (
          <div className="mb-3">
            <StockPhotoCard
              locationId={currentCheckIn.primaryLocationId ?? null}
              locationName={currentCheckIn.primaryLocationName ?? ''}
            />
          </div>
        )}

        <Card padding={0}>
          <CardContent className="p-4 sm:p-5">
            <div className="flex items-center justify-between gap-3">
              <div className="flex min-w-0 items-center gap-3">
                {currentCheckIn.checkinPhotoUrl ? (
                  <StorageImage
                    bucket="checkin-photos"
                    path={currentCheckIn.checkinPhotoUrl}
                    alt="รูปตอนเช็คอิน"
                    className="h-11 w-11 shrink-0 rounded-full border-2 border-[var(--sky-300)] object-cover"
                  />
                ) : (
                  <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[var(--sky-50)]">
                    <div className="h-3 w-3 animate-pulse rounded-full bg-[var(--sky-500)]" />
                  </div>
                )}
                <div className="min-w-0">
                  <p className="flex items-center gap-1.5 truncate text-sm font-medium text-gray-900">
                    {currentCheckIn.checkinType === 'wfh' ? (
                      <Home className="h-4 w-4 shrink-0 text-[var(--pink-500)]" />
                    ) : (
                      <MapPin className={`h-4 w-4 shrink-0 ${currentCheckIn.checkinType === 'offsite' ? 'text-[var(--grape-500)]' : 'text-[var(--leaf-500)]'}`} />
                    )}
                    <span className="truncate">
                      เช็คอิน {format(checkinTime, 'HH:mm')} · {place}
                    </span>
                  </p>
                  <p className="truncate text-sm text-gray-500">
                    ทำงานมา {workingTime.hours} ชม. {String(workingTime.minutes).padStart(2, '0')} นาที
                    {shift && ` · ${shift}`}
                  </p>
                </div>
              </div>

              <Button onClick={handleCheckOut} loading={isCheckingOut} className="h-10 shrink-0 px-4 font-medium">
                {isCheckingOut ? 'กำลังออก…' : 'เช็คเอาท์'}
              </Button>
            </div>

            {/* ต้องเช็คเอาท์ที่สาขาเดียวกับที่เช็คอิน */}
            {currentCheckIn.checkinType === 'onsite' && !userData?.allowCheckInOutsideLocation && (() => {
              const checkInLocationName = currentCheckIn.primaryLocationName || 'สถานที่ทำงาน'
              const inRange = locationCheckResult?.locationsInRange.some(
                l => l.id === currentCheckIn.primaryLocationId
              )
              return (
                <Alert
                  compact
                  className="mt-3"
                  tone={inRange ? 'success' : !currentPosition ? 'warning' : 'error'}
                >
                    {!currentPosition
                      ? `กำลังตรวจสอบตำแหน่ง (ต้องเช็คเอาท์ที่ ${checkInLocationName})`
                      : inRange
                      ? `อยู่ที่ ${checkInLocationName} — เช็คเอาท์ได้`
                      : `ต้องเช็คเอาท์ที่ ${checkInLocationName} เท่านั้น`}
                </Alert>
              )
            })()}

            {/* หมายเหตุ — ซ่อนไว้หลังลิงก์ เปิดเมื่อจะพิมพ์ */}
            {showNote ? (
              <div className="mt-3 space-y-2">
                <Textarea
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  placeholder="หมายเหตุ เช่น ทำ OT, งาน Midnight Sale..."
                  rows={2}
                  className="text-sm"
                  autoFocus
                />
                <Button variant="link" size="sm" onClick={() => { setShowNote(false); setNote('') }}>
                  ยกเลิกหมายเหตุ
                </Button>
              </div>
            ) : (
              <Button variant="link" size="sm" className="mt-2" onClick={() => setShowNote(true)}>
                + หมายเหตุตอนเช็คเอาท์
              </Button>
            )}
          </CardContent>
        </Card>

        {/* เช็คอินตรงวันหยุดตัวเอง — ถามวันหยุดชดเชยทันที ปิดไม่ได้
            ต้องอยู่ในกิ่งนี้ (เช็คอินอยู่) — เดิมวางไว้ท้ายไฟล์ซึ่งเป็นกิ่ง "ยังไม่เช็คอิน"
            จึงไม่เคยเด้งจริง (เจอ 4 ก.ย. 69 ตอนวางการ์ดรูปแล้ว tsc บอก never) */}
        {swapPromptDate && (
          <SwapDayPrompt workedDate={swapPromptDate} onDone={dismissSwapPrompt} />
        )}
      </>
    )
  }

  // ─── Not checked in → show check-in UI ───────────────────────────────────
  const isOffsite = locationCheckResult?.canCheckIn && locationCheckResult.locationsInRange.length === 0
  // ปุ่ม WFH เห็นเฉพาะคนที่ HR ติ๊ก "ทำงานที่บ้านได้" ไว้ (แท็บสถานที่เช็คอิน)
  // คนอื่นที่ออกนอกรัศมีได้ เห็นแค่ปุ่มนอกสถานที่ — กันติ๊ก WFH มั่ว
  const showWFHOption = isOffsite && userData?.allowWorkFromHome

  const inRange = locationCheckResult?.locationsInRange ?? []
  const placeName = inRange[0]?.name

  // Brand book v2 (owner 29 Dec 2569): separate cards — date + time on top · map · place + button
  return (
    <>
      <div className="aoo-stack">
        {/* วันที่ + เวลา อยู่บนสุด */}
        <Card>
          <p className="aoo-clock__date">{format(currentTime, 'EEEEที่ d MMMM', { locale: th })} {currentTime.getFullYear() + 543}</p>
          <p className="aoo-clock__time">
            {format(currentTime, 'HH:mm')}
            <span className="aoo-clock__sec">{format(currentTime, 'ss')}</span>
          </p>
        </Card>

        {/* Map */}
        {currentPosition && (
          <Card padding={0} className="aoo-map-card">
            <CheckInMap
              userLat={currentPosition.coords.latitude}
              userLng={currentPosition.coords.longitude}
              locationCheckResult={locationCheckResult}
              zoom={16}
            />
          </Card>
        )}

        <Card>
          <div className="aoo-stack-sm">
            {!currentPosition && !error && (
              <Alert tone="info">กำลังขอตำแหน่ง กรุณาอนุญาตการเข้าถึงตำแหน่ง</Alert>
            )}

            {error && <Alert tone="error">{error}</Alert>}

            {locationCheckResult && !locationCheckResult.canCheckIn && (
              <Alert tone="error">
                <div>
                  {locationCheckResult.reason}
                  {locationCheckResult.nearestLocation && (
                    <span className="block">
                      ใกล้ {locationCheckResult.nearestLocation.name} ({locationCheckResult.nearestLocation.distance} เมตร)
                    </span>
                  )}
                </div>
              </Alert>
            )}

            {/* สถานที่ + สถานะ */}
            {locationCheckResult?.canCheckIn && (
              <div className="aoo-row !py-0">
                <span className="aoo-title-icon" data-tone={placeName ? 'success' : 'grape'}>
                  <MapPin size={20} />
                </span>
                <div className="aoo-row__body">
                  <div className="aoo-row__title">{placeName ?? 'นอกสถานที่'}</div>
                  <div className="aoo-row__meta">
                    {placeName ? `ห่าง ${inRange[0].distance} ม. · อยู่ในรัศมี` : 'อนุญาตให้เช็คอินนอกสถานที่'}
                  </div>
                </div>
                <Pill className="aoo-pill--status" tone="success">ผ่าน</Pill>
              </div>
            )}

            {locationCheckResult?.canCheckIn && (
              <p className="aoo-hint-line">
                <Camera size={14} />
                ระบบจะขอถ่ายรูปยืนยันตัวตนก่อนเช็คอิน
              </p>
            )}

            {/* Check-in Button(s) */}
            {showWFHOption ? (
              <div className="aoo-stack-sm">
                <Button onClick={() => handleCheckInClick(false)}
                  disabled={isCheckingIn || isUploadingPhoto}
                  loading={isCheckingIn}
                  className="aoo-pulse w-full"
                  size="lg">
                  {isCheckingIn ? 'กำลังเช็คอิน...' : 'เช็คอินนอกสถานที่'}
                </Button>
                <Button onClick={() => handleCheckInClick(true)}
                  disabled={isCheckingIn || isUploadingPhoto}
                  loading={isCheckingIn}
                  variant="secondary"
                  className="w-full"
                  size="lg">
                  {isCheckingIn ? 'กำลังเช็คอิน...' : (
                    <span className="flex items-center justify-center gap-2">
                      <Home size={16} />Work From Home (WFH)
                    </span>
                  )}
                </Button>
              </div>
            ) : (
              <Button onClick={() => handleCheckInClick(false)}
                disabled={isCheckingIn || isUploadingPhoto || !locationCheckResult?.canCheckIn}
                loading={isCheckingIn || isUploadingPhoto}
                className={locationCheckResult?.canCheckIn && !isCheckingIn ? 'aoo-pulse w-full' : 'w-full'}
                size="lg">
                {isCheckingIn || isUploadingPhoto ? (
                  isUploadingPhoto ? 'กำลังบันทึกรูป...' : 'กำลังเช็คอิน...'
                ) : !currentPosition ? (
                  'กำลังขอตำแหน่ง...'
                ) : (
                  'เช็คอินเข้างาน'
                )}
              </Button>
            )}
          </div>
        </Card>
      </div>

      {/* Shift Selector */}
      {showShiftSelector && (
        <ShiftSelector
          shifts={availableShifts}
          onSelect={handleShiftSelect}
          onCancel={() => setShowShiftSelector(false)}
          currentTime={currentTime}
        />
      )}

      {/* Camera Capture */}
      {showCamera && (
        <CameraCapture
          onCapture={handlePhotoCapture}
          onCancel={() => {
            setShowCamera(false)
            setPendingShift(undefined)
            setPendingIsWFH(false)
          }}
          uploading={isUploadingPhoto}
        />
      )}
    </>
  )
}
