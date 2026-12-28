import { AlertCircle, CheckCircle2, Info, X } from 'lucide-react'
import { createContext, useCallback, useContext, useState, type ReactNode } from 'react'
import { cn } from '../utils/format'

export type ToastVariant = 'success' | 'error' | 'info'

interface ToastItem {
  id: number
  variant: ToastVariant
  title: string
  description?: string
}

interface ToastContextValue {
  showToast: (variant: ToastVariant, title: string, description?: string) => void
  success: (title: string, description?: string) => void
  error: (title: string, description?: string) => void
  info: (title: string, description?: string) => void
}

const ToastContext = createContext<ToastContextValue | null>(null)

let nextToastId = 1

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<ToastItem[]>([])

  const dismiss = useCallback((id: number) => {
    setToasts((prev) => prev.filter((item) => item.id !== id))
  }, [])

  const showToast = useCallback(
    (variant: ToastVariant, title: string, description?: string) => {
      const id = nextToastId++
      setToasts((prev) => [...prev, { id, variant, title, description }])
      window.setTimeout(() => dismiss(id), variant === 'error' ? 6000 : 4000)
    },
    [dismiss],
  )

  const success = useCallback(
    (title: string, description?: string) => showToast('success', title, description),
    [showToast],
  )
  const error = useCallback(
    (title: string, description?: string) => showToast('error', title, description),
    [showToast],
  )
  const info = useCallback(
    (title: string, description?: string) => showToast('info', title, description),
    [showToast],
  )

  return (
    <ToastContext.Provider value={{ showToast, success, error, info }}>
      {children}
      <div
        aria-live="polite"
        aria-label="Notifications"
        className="fixed bottom-4 right-4 z-[60] flex flex-col gap-2 max-w-sm w-[calc(100vw-2rem)] pointer-events-none"
      >
        {toasts.map((toast) => (
          <div
            key={toast.id}
            role={toast.variant === 'error' ? 'alert' : 'status'}
            className={cn(
              'pointer-events-auto flex items-start gap-3 rounded-md border p-3.5 shadow-md transition-all',
              toast.variant === 'success' &&
                'bg-success-container border-success/30 text-on-success-container',
              toast.variant === 'error' &&
                'bg-light-error-container border-light-error/30 text-light-on-error-container',
              toast.variant === 'info' &&
                'bg-info-container border-info/30 text-on-info-container',
            )}
          >
            {toast.variant === 'success' && <CheckCircle2 className="w-5 h-5 shrink-0 mt-0.5" />}
            {toast.variant === 'error' && <AlertCircle className="w-5 h-5 shrink-0 mt-0.5" />}
            {toast.variant === 'info' && <Info className="w-5 h-5 shrink-0 mt-0.5" />}
            <div className="min-w-0 flex-1">
              <p className="text-sm font-semibold leading-snug">{toast.title}</p>
              {toast.description && (
                <p className="text-xs opacity-90 mt-0.5 break-words">{toast.description}</p>
              )}
            </div>
            <button
              type="button"
              onClick={() => dismiss(toast.id)}
              aria-label="Dismiss notification"
              className="p-0.5 rounded hover:bg-black/5 shrink-0"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  )
}

// eslint-disable-next-line react-refresh/only-export-components
export function useToast(): ToastContextValue {
  const ctx = useContext(ToastContext)
  if (!ctx) {
    throw new Error('useToast must be used inside ToastProvider')
  }
  return ctx
}
