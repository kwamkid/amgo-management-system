import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // รหัสเวอร์ชันที่ฝังลงโค้ดฝั่งเบราว์เซอร์ตอน build — UpdateWatcher เทียบกับ /api/version
  // ว่ามี deploy ใหม่หรือยัง (Vercel ใส่ VERCEL_GIT_COMMIT_SHA ให้ทุก build)
  env: {
    NEXT_PUBLIC_BUILD_ID: process.env.VERCEL_GIT_COMMIT_SHA ?? 'dev',
  },

  // ssh2 (ใช้สั่ง WP-CLI บนโฮสต์ลูกค้า) มี native binding ที่ bundler ยัดเข้า
  // ESM chunk ไม่ได้ — ต้องปล่อยให้ require ตอนรันแทน
  // harfbuzzjs (จัดวางตัวอักษรไทยบนฉลาก สคบ.) โหลดไฟล์ .wasm ข้าง ๆ ตัวเองด้วย fs — ต้อง require จาก node_modules
  serverExternalPackages: ['ssh2', 'harfbuzzjs'],

  // ไฟล์ฟอนต์ Sarabun ถูกอ่านด้วย fs ตอนรัน (เอาไปฝังในไฟล์ Word) ไม่ได้
  // import เป็นโมดูล — ตัวไล่หาไฟล์ของ Next จึงมองไม่เห็นและไม่ส่งขึ้น Vercel
  // ผลคือบนเครื่องทำงานปกติ แต่บน production ฝังฟอนต์ไม่ได้แบบเงียบ ๆ
  outputFileTracingIncludes: {
    '/api/documents/[id]/docx': ['./lib/documents/fonts/**'],
    // ฉลาก สคบ. — ฟอนต์ Noto Sans Thai/Latin + wasm ของ harfbuzzjs อ่านด้วย fs ตอนรัน
    '/api/labels/*': ['./lib/labels/fonts/**', './node_modules/harfbuzzjs/dist/**'],
  },

  // ── โดเมนเดียว = คุกกี้ใบเดียว (เจ้าของยืนยัน 22 ส.ค.) ──────────────
  // คุกกี้ session แยกตามโดเมน และ LINE callback ส่งกลับมาที่
  // NEXT_PUBLIC_APP_URL เสมอ · คนที่เปิดจากลิงก์เก่า (amgo-management.vercel.app)
  // จึงล็อกอินแล้วคุกกี้ไปตกที่ app.amgovenger.com — กลับมาเปิดลิงก์เดิมก็เจอ
  // หน้าล็อกอินอีก ดูเหมือน "session หมดอายุ" ทั้งที่ล็อกอินสำเร็จไปแล้ว
  //
  // ใช้ 307 (permanent: false) ไม่ใช่ 308 — เบราว์เซอร์ไม่แคชถาวร ถ้าวันหนึ่ง
  // ต้องเปิดโดเมนนั้นตรง ๆ อีกก็แค่ถอดกฎนี้ออก ไม่ต้องไล่ล้างแคชของทุกเครื่อง
  //
  // preview deployment ใช้โฮสต์คนละชื่อ (amgo-management-git-...) จึงไม่โดน
  async redirects() {
    // Public brand pages live at /<brand>/<who>/<page> (owner 2026-12-01).
    // Old links already sent to customers/staff keep working through these.
    const PAGE_MOVES: [string, string][] = [
      ['/pricelists', '/materials'], // menu renamed สื่อการขาย (14 Dec 2569)
      ['/pricelist/b2s-toys.html', '/hape/b2s/pricelist-toys.html'],
      ['/pricelist/b2s-toys.xlsx', '/hape/b2s/pricelist-toys.xlsx'],
      ['/pricelist/b2s-stationery.html', '/hape/b2s/pricelist-stationery.html'],
      ['/pricelist/b2s-stationery.xlsx', '/hape/b2s/pricelist-stationery.xlsx'],
      ['/pricelist/toys-hape-jadore-flower-monaco.html', '/hape/all/pricelist.html'],
      ['/pricelist/toys-hape-jadore-flower-monaco.xlsx', '/hape/all/pricelist.xlsx'],
      ['/pricelist/mall-central-toys.html', '/hape/all/pricelist.html'],
      ['/hape/new-items-c5/:file*', '/hape/team/new-items-c5/:file*'],
      ['/jadore/pricelist-c1/:file*', '/hape/team/new-items-c5'],
      ['/internal/hape/central-forecast.html', '/internal/hape/jadore-pocketmoney-forecast.html'],
      // J'adore plan pages became an app page (/p/…, 9 Dec 2569)
      ['/hape/central/jadore-plan.html', '/p/hape/central/jadore-plan'],
      ['/hape/b2s/jadore-plan.html', '/p/hape/b2s/jadore-plan'],
    ]
    return [
      ...PAGE_MOVES.map(([source, destination]) => ({ source, destination, permanent: false })),
      {
        source: '/:path*',
        has: [{ type: 'host', value: 'amgo-management.vercel.app' }],
        destination: 'https://app.amgovenger.com/:path*',
        permanent: false,
      },
    ]
  },

  // Amgo 3D public pages (spec §7): only /3d/embed/<token> may sit in another site's iframe;
  // the public share page and everything else under /3d stays un-framable (clickjacking).
  async headers() {
    return [
      {
        source: '/3d/embed/:token',
        headers: [
          { key: 'Content-Security-Policy', value: 'frame-ancestors *' },
          { key: 'X-Robots-Tag', value: 'noindex' },
        ],
      },
      ...['/3d', '/3d/:path((?!embed/).*)'].map((source) => ({
        source,
        headers: [
          { key: 'Content-Security-Policy', value: "frame-ancestors 'self'" },
          { key: 'X-Robots-Tag', value: 'noindex' },
        ],
      })),
    ]
  },

  images: {
    remotePatterns: [
      {
        protocol: 'https',
        hostname: '**',
      },
    ],
  },
};

export default nextConfig;