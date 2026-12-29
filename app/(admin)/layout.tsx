// app/(admin)/layout.tsx
//
// โครงหน้าหลังบ้าน — เมนูข้างตรึงซ้าย 232px (ย่อเหลือ 68px ได้) + แถบบน 56px
// จอแคบกว่า 1024px ไม่มีเมนูข้าง — ใช้แถบล่างแบบแอป (MobileTabBar) + หน้า /menu แทน (เจ้าของ 29 ธ.ค. 69)

"use client";

import { useAuth } from "@/hooks/useAuth";
import Sidebar from "@/components/layout/Sidebar";
import Navbar from "@/components/layout/Navbar";
import MobileTabBar from "@/components/layout/MobileTabBar";
import InstallBanner from "@/components/push/InstallBanner";
import ForgotCheckoutPrompt from "@/components/checkin/ForgotCheckoutPrompt";
import ProtectedRoute from "@/components/auth/ProtectedRoute";
import { ToastProvider } from "@/components/aoo";
import { Toaster } from "react-hot-toast";
import { GlobalQueue } from "@/components/shared";
import DriverTracker from "@/components/delivery/DriverTracker";

export default function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const { userData, realRole } = useAuth();
  return (
    <ProtectedRoute>
      {/* react-hot-toast ยังอยู่เพราะหน้าเก่าเรียกใช้อยู่หลายจุด
          ของใหม่ใช้ ToastProvider ของ aoo — ค่อยยุบเหลือตัวเดียวทีหลัง */}
      <ToastProvider>
        <div className="flex min-h-screen bg-gray-50">
          {/* เมนูข้าง — เดสก์ท็อป */}
          <div className="sticky top-0 hidden h-screen lg:block">
            {/* ย่อเป็นแถบไอคอนได้ (จำค่าใน localStorage) — <main> เป็น flex-1 จึงกว้างขึ้นเองตอนย่อ */}
            <Sidebar userData={userData} collapsible />
          </div>

          <div className="flex min-w-0 flex-1 flex-col">
            <Navbar
              userData={userData}
              realRole={realRole}
            />

            {/* มือถือที่เปิดจากเบราว์เซอร์ — ชวนติดตั้งเป็นแอป (ซ่อนเองเมื่อเปิดจากแอปแล้ว) */}
            <InstallBanner />

            {/* ลืมเช็คเอาท์ → ถามเวลาเลิกงานจริงทันทีที่เปิดแอป ต้องตอบก่อน */}
            <ForgotCheckoutPrompt />

            {/* ชิดซ้ายเต็มความกว้าง ไม่บีบกลางจอ — หน้าหลังบ้านเป็นตารางหลายคอลัมน์
                ถ้าตรึง max-width ไว้ ตารางจะโดนบีบทั้งที่จอยังเหลือที่ว่างอีกเยอะ */}
            <main className="aoo-main">
              {children}
            </main>

            {/* มือถือ/แท็บเล็ต (<1024px): แถบล่างแบบแอป แทนลิ้นชักเมนูข้าง — เดสก์ท็อปใช้เมนูข้างเหมือนเดิม */}
            <MobileTabBar userData={userData} />
          </div>

          <Toaster
            toastOptions={{
              style: {
                background: "var(--bg-surface)",
                color: "var(--fg-1)",
                border: "1px solid var(--border-2)",
                borderRadius: "var(--r-md)",
                fontSize: 'var(--fs-caption)',
                boxShadow: "var(--shadow-lg)",
              },
            }}
          />
        </div>
        {/* แผงคิวลอยทั้งแอป — ตามไปทุกหน้าจนกว่าจะกดปิด (ดู components/shared/GlobalQueue) */}
        <GlobalQueue />
        {/* แอป Android ประจำรถ: ส่งตำแหน่งคนขับตลอดกะ (เบราว์เซอร์ธรรมดาไม่ทำอะไร) */}
        <DriverTracker />
      </ToastProvider>
    </ProtectedRoute>
  );
}
