'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Calendar, CheckCircle, Info, Lightbulb } from 'lucide-react';
import LeaveRequestForm from '@/components/leave/LeaveRequestForm';
import LeaveQuotaRings from '@/components/leave/LeaveQuotaRings';
import { useLeave } from '@/hooks/useLeave';
import { useAuth } from '@/hooks/useAuth';
import { PageHeader, StatusBadge } from '@/components/shared'

import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/aoo'
export default function LeaveRequestPage() {
  const router = useRouter();
  const { userData } = useAuth();
  const { quota, loading } = useLeave();
  const [showForm, setShowForm] = useState(true);

  const handleSuccess = () => {
    // แสดงข้อความสำเร็จ
    setShowForm(false);
    
    // ไปหน้าประวัติหลังจาก 2 วินาที
    setTimeout(() => {
      router.push('/leaves/history');
    }, 2000);
  };


  return (
    <div className="space-y-6">
      <PageHeader
        title="ขอลา"
        description="กรอกแบบฟอร์มเพื่อขอลา"
        icon={Calendar}
        backHref="/leaves"
      />

      {/* วันลาคงเหลือ — วงแหวน 3 ช่องในการ์ดเดียว */}
      {quota && (
        <Card padding={0}>
          <LeaveQuotaRings quota={quota} />
        </Card>
      )}

      {/* Main Content - Form ขึ้นก่อน */}
      <div className="grid gap-6 lg:grid-cols-12">
        {/* Main Form - อยู่ซ้าย */}
        <div className="lg:col-span-8">
          {showForm ? (
            <Card padding={0}>
              <CardHeader>
                <CardTitle>แบบฟอร์มขอลา</CardTitle>
                <CardDescription>
                  กรุณากรอกข้อมูลให้ครบถ้วน คำขอของคุณจะถูกส่งไปยังผู้จัดการเพื่ออนุมัติ
                </CardDescription>
              </CardHeader>
              <CardContent>
                <LeaveRequestForm onSuccess={handleSuccess} />
              </CardContent>
            </Card>
          ) : (
            <Card padding={0}>
              <CardContent className="py-16 text-center">
                <div className="inline-flex items-center justify-center w-20 h-20 bg-green-100 rounded-full mb-4">
                  <CheckCircle className="w-10 h-10 text-green-600" />
                </div>
                <h3 className="text-xl font-semibold mb-2">ส่งคำขอสำเร็จ!</h3>
                <p className="text-gray-600">
                  คำขอลาของคุณถูกส่งเรียบร้อยแล้ว
                </p>
                <p className="text-sm text-gray-500 mt-2">
                  กำลังนำคุณไปยังหน้าประวัติการลา...
                </p>
              </CardContent>
            </Card>
          )}
        </div>

        {/* Sidebar Info - อยู่ขวา */}
        <div className="lg:col-span-4 space-y-4">
          {/* Quick Info */}
          <Card padding={0}>
            <CardHeader>
              <CardTitle icon={Info} tone="warning">
                ข้อควรทราบ
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3 text-sm">
              <div className="space-y-2">
                <div><StatusBadge status="sick" kind="leaveType" /></div>
                <ul className="space-y-1 text-gray-700 ml-4">
                  <li>• สามารถลาย้อนหลังได้</li>
                  <li>
                    • ตั้งแต่ 3 วันทำงานขึ้นไป ต้องแนบใบรับรองแพทย์{' '}
                    <a
                      href="https://www.mol.go.th/forums/topic/ลาป่วยกรณีต้องใช้ใบรับรองแพทย์"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="underline"
                    >
                      (พ.ร.บ.คุ้มครองแรงงาน ม.32)
                    </a>
                  </li>
                  <li>• ไม่คิดค่าปรับหากลาด่วน</li>
                </ul>
              </div>
              
              <div className="space-y-2 pt-2 border-t border-gray-100">
                <div><StatusBadge status="personal" kind="leaveType" /></div>
                <ul className="space-y-1 text-gray-700 ml-4">
                  <li>• ต้องแจ้งล่วงหน้า 3 วัน</li>
                  <li>• ลาด่วนคิดโควต้า 2 เท่า</li>
                  <li>• ไม่สามารถลาย้อนหลังได้</li>
                </ul>
              </div>
              
              <div className="space-y-2 pt-2 border-t border-gray-100">
                <div><StatusBadge status="vacation" kind="leaveType" /></div>
                <ul className="space-y-1 text-gray-700 ml-4">
                  <li>• ต้องแจ้งล่วงหน้า 7 วัน</li>
                  <li>• ลาด่วนคิดโควต้า 2 เท่า</li>
                  <li>• สามารถสะสมได้</li>
                </ul>
              </div>
            </CardContent>
          </Card>

          {/* Additional Tips */}
          <Card padding={0}>
            <CardHeader>
              <CardTitle icon={Lightbulb} tone="warning">เคล็ดลับ</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2 text-sm text-gray-600">
              <p>• วางแผนการลาล่วงหน้าเพื่อไม่ต้องเสียโควต้าเพิ่ม</p>
              <p>• ตรวจสอบวันหยุดนักขัตฤกษ์ก่อนลา</p>
              <p>• แนบเอกสารให้ครบถ้วนเพื่อความรวดเร็ว</p>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}