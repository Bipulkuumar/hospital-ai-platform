import { Building2, ChevronRight, Menu, RefreshCw } from 'lucide-react'
import { Link } from 'react-router-dom'
import { useHospital } from '../../context/HospitalContext'
import { Badge } from '../ui/Badge'
import { SearchInput } from '../ui/SearchInput'

export interface BreadcrumbItem {
  label: string
  to?: string
}

export interface TopbarProps {
  title: string
  breadcrumb: BreadcrumbItem[]
  onOpenSidebar: () => void
  portalTag?: string
  showSearch?: boolean
  onRefresh?: () => void
}

export function Topbar({
  title,
  breadcrumb,
  onOpenSidebar,
  portalTag,
  showSearch = true,
  onRefresh,
}: TopbarProps) {
  const { hospitalName, timeZone, globalSearch, setGlobalSearch, refreshMeta } = useHospital()

  const handleRefresh = () => {
    refreshMeta()
    onRefresh?.()
  }

  return (
    <header className="sticky top-0 z-20 bg-light-surface border-b border-light-outline-variant px-4 lg:px-6 py-2.5 flex flex-wrap items-center justify-between gap-3">
      <div className="flex items-center gap-3 min-w-0">
        <button
          type="button"
          onClick={onOpenSidebar}
          aria-label="Open navigation"
          className="lg:hidden inline-flex items-center justify-center w-9 h-9 rounded-lg border border-light-outline-variant text-light-on-surface hover:bg-light-surface-container-low shrink-0"
        >
          <Menu className="w-5 h-5" />
        </button>
        <div className="flex flex-col min-w-0">
          <nav aria-label="Breadcrumb" className="flex items-center gap-1 text-xs text-light-on-surface-variant overflow-hidden">
            {breadcrumb.map((item, idx) => {
              const isLast = idx === breadcrumb.length - 1
              return (
                <span key={`${item.label}-${idx}`} className="flex items-center gap-1 shrink-0">
                  {idx > 0 && <ChevronRight className="w-3 h-3 opacity-70" />}
                  {item.to && !isLast ? (
                    <Link to={item.to} className="hover:text-deep-navy truncate">
                      {item.label}
                    </Link>
                  ) : (
                    <span className={isLast ? 'font-medium text-light-secondary truncate' : 'truncate'}>
                      {item.label}
                    </span>
                  )}
                </span>
              )
            })}
          </nav>
          <div className="flex items-center gap-2 min-w-0">
            <h1 className="text-[18px] font-semibold text-deep-navy leading-6 truncate">{title}</h1>
            {portalTag && (
              <Badge tone="teal" className="hidden sm:inline-flex">
                {portalTag}
              </Badge>
            )}
          </div>
        </div>
      </div>

      <div className="flex items-center gap-2.5 flex-wrap">
        {showSearch && (
          <SearchInput
            value={globalSearch}
            onChange={setGlobalSearch}
            placeholder="Quick filter…"
            ariaLabel="Global quick filter"
            className="hidden md:flex w-52 xl:w-64"
          />
        )}

        <div
          title={`Configured timezone: ${timeZone}`}
          className="hidden sm:flex items-center gap-2 px-3 py-1.5 rounded-lg border border-light-outline-variant bg-light-surface text-xs font-medium text-deep-navy"
        >
          <Building2 className="w-3.5 h-3.5 text-light-secondary shrink-0" />
          <span className="max-w-[160px] truncate">{hospitalName}</span>
        </div>

        <button
          type="button"
          onClick={handleRefresh}
          aria-label="Refresh hospital metadata"
          title="Refresh"
          className="inline-flex items-center justify-center w-9 h-9 rounded-lg bg-light-surface text-light-on-surface-variant border border-light-outline-variant hover:bg-light-surface-container-low hover:text-deep-navy transition-colors"
        >
          <RefreshCw className="w-4 h-4" />
        </button>
      </div>
    </header>
  )
}
