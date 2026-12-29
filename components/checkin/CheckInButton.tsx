// components/checkin/CheckInButton.tsx

'use client'

import OnTimeStreak from './OnTimeStreak'
import { Skeleton } from '@/components/shared'

import { useState, useEffect } from 'react'
import { useCheckIn } from '@/hooks/useCheckIn'
import SwapDayPrompt from './SwapDayPrompt'
import StockPhotoCard from './StockPhotoCard'
import { useLocations } from '@/hooks/useLocations'
import { useAuth } from '@/hooks/useAuth'
import {
  MapPin,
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
import { Textarea, Alert, Card, Button, Pill, SwipeConfirm } from '@/components/aoo'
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

    // ต้องเช็คเอาท์ที่สาขาเดียวกับที่เช็คอิน
    const mustBeAtBranch = currentCheckIn.checkinType === 'onsite' && !userData?.allowCheckInOutsideLocation
    const branchName = currentCheckIn.primaryLocationName || 'สถานที่ทำงาน'
    const atBranch = locationCheckResult?.locationsInRange.some(l => l.id === currentCheckIn.primaryLocationId)
    const placeTone = currentCheckIn.checkinType === 'wfh' ? 'pink' : currentCheckIn.checkinType === 'offsite' ? 'grape' : 'success'

    // Brand book v2 (owner 29 Dec 2569): same cards as check-in — stock photos first (owner 4 Sep),
    // working time card, branch check + note, check-out button fixed at the bottom on phones. No map here.
    return (
      <div className="aoo-stack">
        {/* รูปสต็อก/หน้าร้านประจำวัน — เมนูอยู่หน้าเขาเลยว่าวันนี้ยังไม่ได้ถ่าย โผล่เฉพาะคนที่ถูกตั้งค่า */}
        {userData?.requiresStockPhotos && (
          <StockPhotoCard
            locationId={currentCheckIn.primaryLocationId ?? null}
            locationName={currentCheckIn.primaryLocationName ?? ''}
          />
        )}

        {/* เวลาทำงาน */}
        <Card>
          <div className="aoo-clock">
            <div className="min-w-0">
              <p className="aoo-clock__date">ทำงานมาแล้ว · {format(currentTime, 'EEEEที่ d MMMM', { locale: th })} {currentTime.getFullYear() + 543}</p>
              <p className="aoo-clock__time">
                {workingTime.hours}:{String(workingTime.minutes).padStart(2, '0')}
                <span className="aoo-clock__sec">ชม.</span>
              </p>
            </div>
            {currentCheckIn.checkinPhotoUrl && (
              <StorageImage
                bucket="checkin-photos"
                path={currentCheckIn.checkinPhotoUrl}
                alt="รูปตอนเช็คอิน"
                className="aoo-clock__photo"
              />
            )}
          </div>
          <div className="aoo-row aoo-clock__place">
            <span className="aoo-title-icon" data-tone={placeTone}>
              {currentCheckIn.checkinType === 'wfh' ? <Home size={20} /> : <MapPin size={20} />}
            </span>
            <div className="aoo-row__body">
              <div className="aoo-row__title">เช็คอิน {format(checkinTime, 'HH:mm')} · {place}</div>
              {shift && <div className="aoo-row__meta">{shift}</div>}
            </div>
            {mustBeAtBranch && (
              <Pill className="aoo-pill--status" tone={atBranch ? 'success' : !currentPosition ? 'warning' : 'danger'}>
                {atBranch ? 'อยู่ที่สาขา' : !currentPosition ? 'กำลังหาตำแหน่ง' : 'นอกสาขา'}
              </Pill>
            )}
          </div>
          {mustBeAtBranch && currentPosition && !atBranch && (
            <Alert compact tone="error" className="mt-3">ต้องเช็คเอาท์ที่ {branchName} เท่านั้น</Alert>
          )}
        </Card>

        {/* หมายเหตุ — ซ่อนไว้หลังลิงก์ เปิดเมื่อจะพิมพ์ */}
        {showNote ? (
          <Card>
            <div className="aoo-stack-sm">
              <Textarea
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="หมายเหตุ เช่น ทำ OT, งาน Midnight Sale..."
                rows={2}
                autoFocus
              />
              <Button variant="ghost" size="sm" onClick={() => { setShowNote(false); setNote('') }}>
                ยกเลิกหมายเหตุ
              </Button>
            </div>
          </Card>
        ) : (
          <button type="button" className="aoo-help-link" onClick={() => setShowNote(true)}>
            + หมายเหตุตอนเช็คเอาท์
          </button>
        )}

        {/* ปุ่มหลัก — มือถือติดล่างจอ */}
        <div className="aoo-sticky-action aoo-sticky-action--tab">
          {/* มือถือ: ปัดเพื่อเช็คเอาท์ กันกดพลาด · จอใหญ่: ปุ่มปกติ */}
          <SwipeConfirm label="ปัดเพื่อเช็คเอาท์" onConfirm={handleCheckOut} loading={isCheckingOut} className="aoo-phone-only" />
          <Button
            onClick={handleCheckOut}
            loading={isCheckingOut}
            size="lg"
            className="aoo-wide-only w-full"
          >
            {isCheckingOut ? 'กำลังเช็คเอาท์…' : 'เช็คเอาท์'}
          </Button>
        </div>

        {/* เช็คอินตรงวันหยุดตัวเอง — ถามวันหยุดชดเชยทันที ปิดไม่ได้
            ต้องอยู่ในกิ่งนี้ (เช็คอินอยู่) — เดิมวางไว้ท้ายไฟล์ซึ่งเป็นกิ่ง "ยังไม่เช็คอิน"
            จึงไม่เคยเด้งจริง (เจอ 4 ก.ย. 69 ตอนวางการ์ดรูปแล้ว tsc บอก never) */}
        {swapPromptDate && (
          <SwapDayPrompt workedDate={swapPromptDate} onDone={dismissSwapPrompt} />
        )}
      </div>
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
          <OnTimeStreak userId={userData?.id} />
        </Card>

        {/* Map */}
        {currentPosition && (
          <Card padding={0} className="aoo-map-card">
            <CheckInMap
              userLat={currentPosition.coords.latitude}
              userLng={currentPosition.coords.longitude}
              locationCheckResult={locationCheckResult}
              zoom={17}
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

          </div>
        </Card>

        {/* ปุ่มหลัก — มือถือติดล่างจอ (brand book v2) · จอใหญ่อยู่ใต้การ์ดตามปกติ */}
        <div className="aoo-sticky-action aoo-sticky-action--tab">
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
