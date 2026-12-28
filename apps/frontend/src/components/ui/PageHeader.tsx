import type { ReactNode } from 'react'

export interface PageHeaderProps {
  title: string
  subtitle?: string
  actions?: ReactNode
  badges?: ReactNode
}

export function PageHeader({ title, subtitle, actions, badges }: PageHeaderProps) {
  return (
    <section className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
      <div className="flex flex-col gap-1 min-w-0">
        <div className="flex items-center gap-2.5 flex-wrap">
          <h2 className="text-2xl font-bold text-deep-navy leading-8 tracking-tight text-balance">
            {title}
          </h2>
          {badges}
        </div>
        {subtitle && (
          <p className="text-sm text-light-on-surface-variant text-pretty">{subtitle}</p>
        )}
      </div>
      {actions && <div className="flex items-center gap-2 flex-wrap shrink-0">{actions}</div>}
    </section>
  )
}
