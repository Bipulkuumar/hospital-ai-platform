import { cn } from '../../utils/format'

export interface ProgressBarProps {
  value: number
  tone?: 'auto' | 'teal' | 'navy' | 'warning' | 'error'
  highThreshold?: number
  moderateThreshold?: number
  className?: string
}

export function ProgressBar({
  value,
  tone = 'auto',
  highThreshold = 90,
  moderateThreshold = 80,
  className,
}: ProgressBarProps) {
  const clamped = Math.max(0, Math.min(100, value))
  let barClass = 'bg-teal'
  if (tone === 'navy') barClass = 'bg-deep-navy'
  else if (tone === 'warning') barClass = 'bg-warning'
  else if (tone === 'error') barClass = 'bg-light-error'
  else if (tone === 'auto') {
    if (clamped >= highThreshold) barClass = 'bg-warning'
    else if (clamped >= moderateThreshold) barClass = 'bg-deep-navy'
    else barClass = 'bg-teal'
  }

  return (
    <div className={cn('w-full h-2 rounded-full bg-soft-blue overflow-hidden', className)}>
      <div
        className={cn('h-full rounded-full transition-all duration-300', barClass)}
        style={{ width: `${clamped}%` }}
      />
    </div>
  )
}
