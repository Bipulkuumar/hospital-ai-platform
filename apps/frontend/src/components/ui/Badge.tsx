import type { HTMLAttributes, ReactNode } from 'react'
import { cn } from '../../utils/format'

export type BadgeTone =
  | 'neutral'
  | 'navy'
  | 'teal'
  | 'info'
  | 'success'
  | 'warning'
  | 'error'

const toneClasses: Record<BadgeTone, string> = {
  neutral: 'bg-light-surface-container text-deep-navy border-light-outline-variant/60',
  navy: 'bg-deep-navy text-white border-deep-navy',
  teal: 'bg-light-secondary-container text-light-on-secondary-container border-teal/20',
  info: 'bg-info-container text-on-info-container border-info/20',
  success: 'bg-success-container text-on-success-container border-success/20',
  warning: 'bg-warning-container text-on-warning-container border-warning/20',
  error: 'bg-light-error-container text-light-on-error-container border-light-error/20',
}

const dotColors: Record<BadgeTone, string> = {
  neutral: 'bg-light-outline',
  navy: 'bg-white',
  teal: 'bg-teal',
  info: 'bg-info',
  success: 'bg-success',
  warning: 'bg-warning',
  error: 'bg-light-error',
}

export interface BadgeProps extends HTMLAttributes<HTMLSpanElement> {
  tone?: BadgeTone
  dot?: boolean
  pulse?: boolean
  children: ReactNode
}

export function Badge({ tone = 'neutral', dot = false, pulse = false, className, children, ...rest }: BadgeProps) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold leading-4 border whitespace-nowrap',
        toneClasses[tone],
        className,
      )}
      {...rest}
    >
      {dot && (
        <span
          aria-hidden="true"
          className={cn('w-1.5 h-1.5 rounded-full shrink-0', dotColors[tone], pulse && 'agent-pulse')}
        />
      )}
      {children}
    </span>
  )
}
