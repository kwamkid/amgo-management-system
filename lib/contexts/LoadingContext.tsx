// lib/contexts/LoadingContext.tsx
'use client'

import { createContext, useContext, useState, ReactNode } from 'react'
import TechLoader from '@/components/shared/TechLoader'

interface LoadingContextType {
  isLoading: boolean
  showLoading: () => void
  hideLoading: () => void
}

const LoadingContext = createContext<LoadingContextType>({
  isLoading: false,
  showLoading: () => {},
  hideLoading: () => {}
})

export function LoadingProvider({ children }: { children: ReactNode }) {
  const [isLoading, setIsLoading] = useState(false)

  const showLoading = () => setIsLoading(true)
  const hideLoading = () => setIsLoading(false)

  return (
    <LoadingContext.Provider value={{ isLoading, showLoading, hideLoading }}>
      {children}
      {/* blocks the whole screen while an action runs — must stay fixed, so not the in-page kind */}
      {isLoading && <TechLoader variant="screen" />}
    </LoadingContext.Provider>
  )
}

export const useLoading = () => useContext(LoadingContext)