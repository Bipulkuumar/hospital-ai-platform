import { ArrowLeftRight, X } from 'lucide-react'
import type { ReactNode } from 'react'
import { Link, NavLink } from 'react-router-dom'
import { cn } from '../../utils/format'

export interface SidebarNavItem {
  label: string
  to: string
  icon: ReactNode
  badge?: string | number | null
  badgeTone?: 'warning' | 'teal' | 'info' | 'neutral'
  end?: boolean
}

export interface SidebarProps {
  portalLabel: string
  brandTitle?: string
  items: SidebarNavItem[]
  switchPortal: { label: string; to: string; description: string }
  isOpen: boolean
  onClose: () => void
  accent?: 'admin' | 'operations'
}

export function Sidebar({
  portalLabel,
  brandTitle = 'Hospital AI',
  items,
  switchPortal,
  isOpen,
  onClose,
  accent = 'admin',
}: SidebarProps) {
  const isOps = accent === 'operations'

  return (
    <>
      {isOpen && (
        <div
          className="fixed inset-0 bg-deep-navy/40 z-30 lg:hidden"
          onClick={onClose}
          aria-hidden="true"
        />
      )}

      <aside
        className={cn(
          'fixed inset-y-0 left-0 z-40 w-64 flex flex-col justify-between min-h-screen transform transition-transform duration-200 ease-out lg:translate-x-0 lg:sticky lg:top-0 lg:h-screen lg:shrink-0',
          isOps
            ? 'bg-deep-navy text-white border-r border-white/10'
            : 'bg-light-surface text-light-on-surface border-r border-light-outline-variant',
          isOpen ? 'translate-x-0' : '-translate-x-full',
        )}
      >
        <div className="flex flex-col gap-5 p-4 overflow-y-auto min-h-0 flex-1">
          {/* Brand mark */}
          <div className="flex items-center justify-between px-2 pt-1">
            <Link
              to="/"
              onClick={onClose}
              className="flex items-center gap-2.5 rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal"
            >
              <div
                className={cn(
                  'w-9 h-9 rounded-lg flex items-center justify-center shrink-0',
                  isOps ? 'bg-teal' : 'bg-deep-navy',
                )}
              >
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                  <path
                    d="M12 3V21M3 12H21"
                    stroke={isOps ? '#FFFFFF' : '#0D9488'}
                    strokeWidth="2.5"
                    strokeLinecap="round"
                  />
                  <circle cx="12" cy="12" r="3" fill={isOps ? '#14243A' : '#FFFFFF'} />
                </svg>
              </div>
              <div className="flex flex-col min-w-0">
                <span
                  className={cn(
                    'text-[15px] font-semibold leading-tight truncate',
                    isOps ? 'text-white' : 'text-deep-navy',
                  )}
                >
                  {brandTitle}
                </span>
                <span
                  className={cn(
                    'text-[11px] font-medium leading-tight',
                    isOps ? 'text-teal-200' : 'text-light-on-surface-variant',
                  )}
                >
                  {portalLabel}
                </span>
              </div>
            </Link>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close navigation"
              className={cn(
                'lg:hidden p-1.5 rounded-lg',
                isOps
                  ? 'text-white/70 hover:bg-white/10 hover:text-white'
                  : 'text-light-on-surface-variant hover:bg-light-surface-container-low',
              )}
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Primary Navigation */}
          <nav aria-label={`${portalLabel} navigation`} className="flex flex-col gap-1">
            {items.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                onClick={onClose}
                className={({ isActive }) =>
                  cn(
                    'flex items-center justify-between gap-2 px-3 py-2.5 rounded-lg text-sm transition-colors duration-150',
                    isOps
                      ? isActive
                        ? 'bg-teal text-white font-medium'
                        : 'text-white/75 hover:bg-white/10 hover:text-white'
                      : isActive
                        ? 'bg-soft-blue text-deep-navy font-medium'
                        : 'text-light-on-surface-variant hover:bg-light-surface-container-low hover:text-deep-navy',
                  )
                }
              >
                {({ isActive }) => (
                  <>
                    <span className="flex items-center gap-2.5 min-w-0">
                      <span
                        className={cn(
                          'shrink-0',
                          isOps
                            ? isActive
                              ? 'text-white'
                              : 'text-white/70'
                            : isActive
                              ? 'text-light-secondary'
                              : 'text-light-on-surface-variant',
                        )}
                      >
                        {item.icon}
                      </span>
                      <span className="truncate">{item.label}</span>
                    </span>
                    {item.badge !== undefined && item.badge !== null && item.badge !== 0 && (
                      <span
                        className={cn(
                          'inline-flex items-center justify-center px-2 py-0.5 rounded-full text-[11px] font-semibold tabular-nums shrink-0',
                          item.badgeTone === 'warning' &&
                            (isOps
                              ? 'bg-warning text-white'
                              : 'bg-warning-container text-on-warning-container'),
                          item.badgeTone === 'teal' &&
                            (isOps
                              ? 'bg-white/20 text-white'
                              : 'bg-light-secondary-container text-light-on-secondary-container'),
                          (!item.badgeTone || item.badgeTone === 'neutral') &&
                            (isOps
                              ? 'bg-white/15 text-white'
                              : 'bg-light-surface-container text-deep-navy'),
                          item.badgeTone === 'info' && 'bg-info-container text-on-info-container',
                        )}
                      >
                        {item.badge}
                      </span>
                    )}
                  </>
                )}
              </NavLink>
            ))}
          </nav>
        </div>

        {/* Footer portal switcher & auth notice */}
        <div
          className={cn(
            'p-4 border-t flex flex-col gap-3 shrink-0',
            isOps ? 'border-white/10' : 'border-light-outline-variant',
          )}
        >
          <Link
            to={switchPortal.to}
            onClick={onClose}
            className={cn(
              'flex items-center gap-2.5 px-3 py-2.5 rounded-lg border text-xs font-medium transition-colors',
              isOps
                ? 'border-white/15 bg-white/5 text-white hover:bg-white/10'
                : 'border-light-outline-variant bg-light-surface-container-low text-deep-navy hover:bg-soft-blue',
            )}
          >
            <ArrowLeftRight className={cn('w-4 h-4 shrink-0', isOps ? 'text-teal-300' : 'text-light-secondary')} />
            <div className="min-w-0 flex-1">
              <p className="font-semibold truncate">{switchPortal.label}</p>
              <p className={cn('text-[11px] truncate', isOps ? 'text-white/65' : 'text-light-on-surface-variant')}>
                {switchPortal.description}
              </p>
            </div>
          </Link>

          <div className="flex items-center gap-2.5 px-2">
            <div
              className={cn(
                'w-8 h-8 rounded-full flex items-center justify-center text-xs font-semibold shrink-0',
                isOps ? 'bg-white/15 text-white' : 'bg-deep-navy text-white',
              )}
              aria-hidden="true"
            >
              NA
            </div>
            <div className="min-w-0 flex-1">
              <p className={cn('text-xs font-semibold truncate', isOps ? 'text-white' : 'text-deep-navy')}>
                Auth Not Enabled
              </p>
              <p className={cn('text-[11px] truncate', isOps ? 'text-white/65' : 'text-light-on-surface-variant')}>
                Unauthenticated preview
              </p>
            </div>
          </div>
        </div>
      </aside>
    </>
  )
}
