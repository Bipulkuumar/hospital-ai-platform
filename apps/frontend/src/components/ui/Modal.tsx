import { X } from 'lucide-react'
import { useEffect, type ReactNode } from 'react'
import { cn } from '../../utils/format'

export interface ModalProps {
  open: boolean
  onClose: () => void
  title: string
  subtitle?: string
  variant?: 'modal' | 'drawer'
  size?: 'sm' | 'md' | 'lg' | 'xl'
  footer?: ReactNode
  children: ReactNode
}

const modalSizeClasses = {
  sm: 'max-w-md',
  md: 'max-w-lg',
  lg: 'max-w-2xl',
  xl: 'max-w-4xl',
}

const drawerSizeClasses = {
  sm: 'max-w-sm',
  md: 'max-w-md',
  lg: 'max-w-xl',
  xl: 'max-w-2xl',
}

export function Modal({
  open,
  onClose,
  title,
  subtitle,
  variant = 'modal',
  size = 'md',
  footer,
  children,
}: ModalProps) {
  useEffect(() => {
    if (!open) return
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    const prevOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    window.addEventListener('keydown', handleKey)
    return () => {
      document.body.style.overflow = prevOverflow
      window.removeEventListener('keydown', handleKey)
    }
  }, [open, onClose])

  if (!open) return null

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center" role="dialog" aria-modal="true" aria-label={title}>
      <div
        className="fixed inset-0 bg-deep-navy/45 transition-opacity"
        onClick={onClose}
        aria-hidden="true"
      />
      {variant === 'drawer' ? (
        <div
          className={cn(
            'fixed inset-y-0 right-0 z-10 w-full bg-light-surface border-l border-light-outline-variant shadow-xl flex flex-col',
            drawerSizeClasses[size],
          )}
        >
          <div className="px-6 py-4 border-b border-light-outline-variant flex items-start justify-between gap-4 shrink-0">
            <div className="min-w-0">
              <h2 className="text-lg font-semibold text-deep-navy leading-snug">{title}</h2>
              {subtitle && <p className="text-xs text-light-on-surface-variant mt-0.5">{subtitle}</p>}
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close panel"
              className="p-1.5 rounded-lg text-light-on-surface-variant hover:bg-light-surface-container-low hover:text-deep-navy"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
          <div className="flex-1 overflow-y-auto p-6">{children}</div>
          {footer && (
            <div className="px-6 py-4 border-t border-light-outline-variant bg-light-surface-container-low flex items-center justify-end gap-2 shrink-0">
              {footer}
            </div>
          )}
        </div>
      ) : (
        <div
          className={cn(
            'relative z-10 w-[calc(100vw-2rem)] max-h-[calc(100vh-2rem)] bg-light-surface border border-light-outline-variant rounded-md shadow-xl flex flex-col',
            modalSizeClasses[size],
          )}
        >
          <div className="px-6 py-4 border-b border-light-outline-variant flex items-start justify-between gap-4 shrink-0">
            <div className="min-w-0">
              <h2 className="text-lg font-semibold text-deep-navy leading-snug">{title}</h2>
              {subtitle && <p className="text-xs text-light-on-surface-variant mt-0.5">{subtitle}</p>}
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close dialog"
              className="p-1.5 rounded-lg text-light-on-surface-variant hover:bg-light-surface-container-low hover:text-deep-navy"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
          <div className="flex-1 overflow-y-auto p-6">{children}</div>
          {footer && (
            <div className="px-6 py-4 border-t border-light-outline-variant bg-light-surface-container-low flex items-center justify-end gap-2 shrink-0 rounded-b-md">
              {footer}
            </div>
          )}
        </div>
      )}
    </div>
  )
}
