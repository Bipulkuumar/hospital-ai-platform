import type { ReactNode } from 'react'
import { cn } from '../../utils/format'
import { Badge, type BadgeTone } from './Badge'

export interface KpiCardProps {
  label: string
  value: string | number
  subtitle?: string
  badge?: string
  badgeTone?: BadgeTone
  tone?: 'surface' | 'soft'
  icon?: ReactNode
  className?: string
}

export function KpiCard({
  label,
  value,
  subtitle,
  badge,
  badgeTone = 'neutral',
  tone = 'surface',
  icon,
  className,
}: KpiCardProps) {
  return (
    <article
      className={cn(
        'rounded-md border border-light-outline-variant p-4 shadow-sm flex flex-col justify-between gap-2.5 h-full',
        tone === 'soft' ? 'bg-soft-blue' : 'bg-light-surface',
        className,
      )}
    >
      <header className="flex items-start justify-between gap-2">
        <span
          className={cn(
            'text-xs font-medium leading-4',
            tone === 'soft' ? 'text-deep-navy' : 'text-light-on-surface-variant',
          )}
        >
          {label}
        </span>
        {badge ? (
          <Badge tone={badgeTone}>{badge}</Badge>
        ) : (
          icon && (
            <span className="w-7 h-7 rounded-lg bg-soft-blue text-deep-navy flex items-center justify-center shrink-0">
              {icon}
            </span>
          )
        )}
      </header>
      <div>
        <p className="text-2xl font-bold text-deep-navy tabular-nums leading-8 tracking-tight">
          {value}
        </p>
        {subtitle && (
          <p className="text-xs text-light-on-surface-variant mt-0.5 tabular-nums">{subtitle}</p>
        )}
      </div>
    </article>
  )
}
