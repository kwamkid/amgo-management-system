'use client'

// /retail/* — one shell for every sidebar item of สต็อกที่ห้าง (owner 26 Dec 2569), so the filters and loaded data
// stay while switching views. The child pages are empty markers: RetailShell reads the view from the URL.

import { Suspense, type ReactNode } from 'react'
import { TechLoader } from '@/components/shared'
import RetailShell from './RetailShell'

export default function RetailLayout({ children }: { children: ReactNode }) {
  return (
    <>
      <Suspense fallback={<TechLoader />}>
        <RetailShell />
      </Suspense>
      {children}
    </>
  )
}
