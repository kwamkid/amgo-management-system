// proxy.ts (Next 16 เปลี่ยนชื่อจาก middleware.ts — ทำงานเหมือนเดิม)
//
// หน้าที่หลักคือ "ต่ออายุ session ของ Supabase ทุก request"
// ถ้าไม่ทำ token จะหมดอายุแล้วผู้ใช้หลุดออกจากระบบเองระหว่างใช้งาน
//
// ⚠️ ห้ามใส่ logic อื่นแทรกระหว่าง createServerClient กับ getClaims()
//    เพราะ getClaims() คือจุดที่สั่งให้ต่ออายุ ถ้ามีอย่างอื่นมาคั่นแล้ว return
//    ก่อน จะเกิดอาการ "ล็อกอินอยู่ดี ๆ แล้วเด้งออก" ซึ่งตามหาต้นเหตุยากมาก

import { createServerClient } from '@supabase/ssr'
import { NextResponse, type NextRequest } from 'next/server'
import { internalPageRule } from '@/lib/auth/internalPages'

export async function proxy(request: NextRequest) {
  let response = NextResponse.next({ request })

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll()
        },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value))
          response = NextResponse.next({ request })
          cookiesToSet.forEach(({ name, value, options }) =>
            response.cookies.set(name, value, options)
          )
        },
      },
    }
  )

  // getClaims() ต่ออายุ session ให้เหมือน getUser() (อ่าน session → refresh ถ้าหมดอายุ)
  // แต่ตรวจลายเซ็น JWT ในเครื่องด้วยกุญแจ ES256 ไม่ต้องวิ่งไปถาม Auth server
  // ทุกคำขอ — เดิมตรงนี้คือต้นทางส่วนใหญ่ของ ~188,000 ครั้ง (30 ก.ย. 69)
  const { data } = await supabase.auth.getClaims()
  const user = data?.claims?.sub ?? null

  const path = request.nextUrl.pathname

  // หน้า static ส่วนตัวใน public/internal/** — เปิดได้เฉพาะคนในรายชื่อ (lib/auth/internalPages.ts)
  const internal = internalPageRule(path)
  if (internal && !(user && internal.userIds.includes(user))) {
    return NextResponse.redirect(new URL(user ? '/unauthorized' : '/login', request.url))
  }

  // หน้าแรก → ยังไม่ล็อกอินไป login · ล็อกอินแล้วไป dashboard
  if (path === '/') {
    return NextResponse.redirect(new URL(user ? '/dashboard' : '/login', request.url))
  }

  return response
}

export const config = {
  matcher: [
    // ทุกเส้นทาง ยกเว้นไฟล์สแตติกกับรูป — เพื่อให้ session ถูกต่ออายุทั่วทั้งแอป
    // (ไอคอน/service worker/manifest ของ PWA ไม่ต้องผ่าน — เบราว์เซอร์ดึงเองโดยไม่มี session)
    '/((?!_next/static|_next/image|favicon.ico|fonts/|icons/|sw\\.js|manifest\\.webmanifest|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)',
  ],
}
