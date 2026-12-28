import type { HTMLAttributes, ReactNode } from 'react'
import { cn } from '../../utils/format'

export interface CardProps extends HTMLAttributes<HTMLDivElement> {
  tone?: 'surface' | 'soft' | 'navy'
  padding?: 'none' | 'sm' | 'md' | 'lg'
  children: ReactNode
}

const toneClasses = {
  surface: 'bg-light-surface border border-light-outline-variant text-light-on-surface shadow-sm',
  soft: 'bg-soft-blue border border-light-outline-variant text-deep-navy shadow-sm',
  navy: 'bg-deep-navy border border-deep-navy text-white shadow-sm',
}

const paddingClasses = {
  none: '',
  sm: 'p-4',
  md: 'p-5',
  lg: 'p-6',
}

export function Card({ tone = 'surface', padding = 'md', className, children, ...rest }: CardProps) {
  return (
    <div className={cn('rounded-md', toneClasses[tone], paddingClasses[padding], className)} {...rest}>
      {children}
    </div>
  )
}

export interface CardHeaderProps {
  title: string
  subtitle?: string
  action?: ReactNode
  className?: string
}

export function CardHeader({ title, subtitle, action, className }: CardHeaderProps) {
  return (
    <div className={cn('flex flex-wrap items-start justify-between gap-3', className)}>
      <div className="min-w-0">
        <h3 className="text-[15px] font-semibold text-deep-navy leading-snug">{title}</h3>
        {subtitle && <p className="text-xs text-light-on-surface-variant mt-0.5">{subtitle}</p>}
      </div>
      {action && <div className="flex items-center gap-2 shrink-0">{action}</div>}
    </div>
  )
}
