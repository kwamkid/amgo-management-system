// components/leave/LeaveBalance.tsx

'use client';

import React from 'react';
import { 
  Calendar, 
  TrendingUp
} from 'lucide-react';
import { LeaveQuotaYear } from '@/types/leave';
import { Alert, Pill, Card, CardContent, CardHeader, CardTitle } from '@/components/aoo'
import LeaveQuotaRings from './LeaveQuotaRings'
interface LeaveBalanceProps {
  quota: LeaveQuotaYear | null;
  loading?: boolean;
}

export default function LeaveBalance({ quota, loading }: LeaveBalanceProps) {
  if (loading) {
    return (
      <Card padding={0}>
        <CardHeader>
          <div className="animate-pulse rounded-lg bg-gray-100 h-6 w-32" />
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="animate-pulse rounded-lg bg-gray-100 h-20 w-full" />
          <div className="animate-pulse rounded-lg bg-gray-100 h-20 w-full" />
          <div className="animate-pulse rounded-lg bg-gray-100 h-20 w-full" />
        </CardContent>
      </Card>
    );
  }

  if (!quota) {
  return (
    <Card padding={0}>
      <CardHeader>
        <CardTitle icon={Calendar} tone="accent">
          สิทธิ์การลา
        </CardTitle>
      </CardHeader>
      <CardContent>
        <Alert tone="warning">
          ยังไม่ได้รับการกำหนดโควต้าการลา กรุณาติดต่อฝ่ายบุคคล
        </Alert>
      </CardContent>
    </Card>
  );
}

  // สีตามประเภทลา (ตรงกับ StatusBadge kind="leaveType")

  return (
    <Card padding={0}>
      <CardHeader className="pb-4">
        <div className="flex items-center justify-between">
          <CardTitle icon={Calendar} tone="accent">
            สิทธิ์การลาประจำปี {quota.year}
          </CardTitle>
          <Pill tone="neutral">
            อัพเดท: {quota.updatedAt ? new Date(quota.updatedAt).toLocaleDateString('th-TH') : '-'}
          </Pill>
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        <div>
          <LeaveQuotaRings quota={quota} />
        </div>

        {/* Summary */}
        <div className="pt-4 border-t border-gray-200">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <TrendingUp className="w-4 h-4 text-gray-400" />
              <span className="text-sm text-gray-600">วันลาคงเหลือทั้งหมด</span>
            </div>
            <span className="text-lg font-bold text-gray-900">
              {quota.sick.remaining + quota.personal.remaining + quota.vacation.remaining} วัน
            </span>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}