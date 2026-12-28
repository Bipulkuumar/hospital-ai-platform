import { AlertTriangle, Inbox, Loader2, RefreshCw } from 'lucide-react'
import type { ReactNode } from 'react'
import { cn } from '../../utils/format'
import { Button } from './Button'

export function LoadingState({
  label = 'Loading data…',
  className,
}: {
  label?: string
  className?: string
}) {
  return (
    <div
      role="status"
      aria-live="polite"
      className={cn(
        'flex flex-col items-center justify-center gap-3 py-12 px-6 text-center rounded-md border border-dashed border-light-outline-variant bg-light-surface',
        className,
      )}
    >
      <Loader2 className="w-6 h-6 text-teal animate-spin" />
      <p className="text-sm text-light-on-surface-variant">{label}</p>
    </div>
  )
}

export function ErrorState({
  title = 'Unable to load data',
  message,
  onRetry,
  className,
}: {
  title?: string
  message: string
  onRetry?: () => void
  className?: string
}) {
  return (
    <div
      role="alert"
      className={cn(
        'flex flex-col items-center justify-center gap-3 py-10 px-6 text-center rounded-md border border-light-error/25 bg-light-error-container/60',
        className,
      )}
    >
      <div className="w-10 h-10 rounded-full bg-light-error-container text-light-error flex items-center justify-center">
        <AlertTriangle className="w-5 h-5" />
      </div>
      <div className="max-w-md">
        <h3 className="text-sm font-semibold text-light-on-error-container">{title}</h3>
        <p className="text-xs text-light-on-error-container/90 mt-1 break-words">{message}</p>
      </div>
      {onRetry && (
        <Button
          variant="outline"
          size="sm"
          onClick={onRetry}
          leftIcon={<RefreshCw className="w-3.5 h-3.5" />}
        >
          Retry
        </Button>
      )}
    </div>
  )
}

export function EmptyState({
  icon,
  title,
  description,
  action,
  className,
}: {
  icon?: ReactNode
  title: string
  description?: string
  action?: ReactNode
  className?: string
}) {
  return (
    <div
      className={cn(
        'flex flex-col items-center justify-center gap-3 py-12 px-6 text-center rounded-md border border-dashed border-light-outline-variant bg-light-surface',
        className,
      )}
    >
      <div className="w-10 h-10 rounded-full bg-soft-blue text-deep-navy flex items-center justify-center">
        {icon ?? <Inbox className="w-5 h-5" />}
      </div>
      <div className="max-w-md">
        <h3 className="text-sm font-semibold text-deep-navy">{title}</h3>
        {description && <p className="text-xs text-light-on-surface-variant mt-1">{description}</p>}
      </div>
      {action && <div className="mt-1">{action}</div>}
    </div>
  )
}
