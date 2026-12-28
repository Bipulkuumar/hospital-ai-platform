import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react'
import { dashboardApi, hospitalSettingsApi } from '../api/endpoints'
import type { HospitalSettings } from '../types/api'

interface HospitalContextValue {
  settings: HospitalSettings | null
  hospitalName: string
  timeZone: string
  pendingCount: number | null
  refreshMeta: () => void
  setSettings: (next: HospitalSettings) => void
  globalSearch: string
  setGlobalSearch: (value: string) => void
}

const HospitalContext = createContext<HospitalContextValue | null>(null)

export function HospitalProvider({ children }: { children: ReactNode }) {
  const [settings, setSettingsState] = useState<HospitalSettings | null>(null)
  const [pendingCount, setPendingCount] = useState<number | null>(null)
  const [globalSearch, setGlobalSearch] = useState('')
  const [tick, setTick] = useState(0)

  const refreshMeta = useCallback(() => {
    setTick((t) => t + 1)
  }, [])

  useEffect(() => {
    const controller = new AbortController()
    hospitalSettingsApi
      .get(controller.signal)
      .then((data) => setSettingsState(data))
      .catch(() => {
        // Non-fatal shell metadata fetch; individual pages display full API errors
      })

    dashboardApi
      .getPendingAdmissions({ limit: 1, offset: 0 }, controller.signal)
      .then((data) => setPendingCount(data.total))
      .catch(() => {
        setPendingCount(null)
      })

    return () => controller.abort()
  }, [tick])

  const value: HospitalContextValue = {
    settings,
    hospitalName: settings?.hospitalName ?? 'Hospital AI',
    timeZone: settings?.timeZone ?? 'UTC',
    pendingCount,
    refreshMeta,
    setSettings: setSettingsState,
    globalSearch,
    setGlobalSearch,
  }

  return <HospitalContext.Provider value={value}>{children}</HospitalContext.Provider>
}

// eslint-disable-next-line react-refresh/only-export-components
export function useHospital(): HospitalContextValue {
  const ctx = useContext(HospitalContext)
  if (!ctx) {
    throw new Error('useHospital must be used inside HospitalProvider')
  }
  return ctx
}
