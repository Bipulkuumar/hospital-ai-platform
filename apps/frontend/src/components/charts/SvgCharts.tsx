import { cn } from '../../utils/format'

export interface BarSeriesItem {
  label: string
  value: number
  secondary?: string
  color?: string
}

export function HorizontalBarList({
  items,
  maxValue,
  emptyLabel = 'No data available.',
}: {
  items: BarSeriesItem[]
  maxValue?: number
  emptyLabel?: string
}) {
  if (items.length === 0) {
    return <p className="text-xs text-light-on-surface-variant py-6 text-center">{emptyLabel}</p>
  }
  const peak = maxValue ?? Math.max(1, ...items.map((i) => i.value))

  return (
    <div className="flex flex-col gap-3">
      {items.map((item) => {
        const pct = Math.max(0, Math.min(100, (item.value / peak) * 100))
        return (
          <div key={item.label} className="flex flex-col gap-1">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-medium text-deep-navy truncate">{item.label}</span>
              <span className="text-xs font-mono text-light-on-surface-variant tabular-nums shrink-0">
                {item.secondary ?? item.value}
              </span>
            </div>
            <div className="w-full h-2.5 rounded-full bg-soft-blue overflow-hidden">
              <div
                className={cn('h-full rounded-full transition-all duration-300', item.color ?? 'bg-teal')}
                style={{ width: `${pct}%` }}
              />
            </div>
          </div>
        )
      })}
    </div>
  )
}

export interface DonutSegment {
  label: string
  value: number
  color: string
}

export function DonutChart({
  segments,
  centerValue,
  centerLabel,
  size = 156,
}: {
  segments: DonutSegment[]
  centerValue: string | number
  centerLabel?: string
  size?: number
}) {
  const total = segments.reduce((sum, s) => sum + s.value, 0)
  const radius = 58
  const strokeWidth = 18
  const circumference = 2 * Math.PI * radius
  const viewBox = 160
  const center = viewBox / 2

  const arcs = segments.reduce<
    Array<{ seg: DonutSegment; dash: number; offset: number }>
  >((acc, seg) => {
    const prevDash = acc.reduce((sum, item) => sum + item.dash, 0)
    const dash = total > 0 ? (seg.value / total) * circumference : 0
    acc.push({ seg, dash, offset: prevDash })
    return acc
  }, [])

  return (
    <div className="flex flex-col sm:flex-row items-center gap-5">
      <div className="relative shrink-0" style={{ width: size, height: size }}>
        <svg viewBox={`0 0 ${viewBox} ${viewBox}`} className="w-full h-full -rotate-90" role="img" aria-label={centerLabel ?? 'Distribution chart'}>
          <circle
            cx={center}
            cy={center}
            r={radius}
            fill="none"
            stroke="#EAF2FF"
            strokeWidth={strokeWidth}
          />
          {total > 0 &&
            arcs.map(({ seg, dash, offset }) => {
              if (seg.value <= 0) return null
              return (
                <circle
                  key={seg.label}
                  cx={center}
                  cy={center}
                  r={radius}
                  fill="none"
                  stroke={seg.color}
                  strokeWidth={strokeWidth}
                  strokeDasharray={`${dash} ${circumference - dash}`}
                  strokeDashoffset={-offset}
                  strokeLinecap="butt"
                />
              )
            })}
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center text-center pointer-events-none">
          <span className="text-xl font-bold text-deep-navy tabular-nums leading-tight">
            {centerValue}
          </span>
          {centerLabel && (
            <span className="text-[11px] font-medium text-light-on-surface-variant">
              {centerLabel}
            </span>
          )}
        </div>
      </div>

      <ul className="flex flex-col gap-2 w-full min-w-0">
        {segments.map((seg) => {
          const pct = total > 0 ? Math.round((seg.value / total) * 100) : 0
          return (
            <li key={seg.label} className="flex items-center justify-between gap-2 text-xs">
              <span className="flex items-center gap-2 min-w-0">
                <span
                  className="w-2.5 h-2.5 rounded-full shrink-0"
                  style={{ backgroundColor: seg.color }}
                  aria-hidden="true"
                />
                <span className="text-deep-navy font-medium truncate">{seg.label}</span>
              </span>
              <span className="font-mono text-light-on-surface-variant tabular-nums shrink-0">
                {seg.value} ({pct}%)
              </span>
            </li>
          )
        })}
      </ul>
    </div>
  )
}

export function StackedStatusBar({
  segments,
}: {
  segments: Array<{ label: string; value: number; colorClass: string }>
}) {
  const total = segments.reduce((sum, s) => sum + s.value, 0)
  if (total === 0) {
    return <div className="w-full h-3 rounded-full bg-light-surface-container" />
  }
  return (
    <div className="flex flex-col gap-2">
      <div className="w-full h-3 rounded-full bg-light-surface-container overflow-hidden flex">
        {segments.map((seg) => {
          if (seg.value <= 0) return null
          const width = (seg.value / total) * 100
          return (
            <div
              key={seg.label}
              title={`${seg.label}: ${seg.value}`}
              className={cn('h-full transition-all duration-300', seg.colorClass)}
              style={{ width: `${width}%` }}
            />
          )
        })}
      </div>
      <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
        {segments.map((seg) => (
          <span key={seg.label} className="inline-flex items-center gap-1.5 text-[11px] text-light-on-surface-variant tabular-nums">
            <span className={cn('w-2 h-2 rounded-full shrink-0', seg.colorClass)} />
            <span>{seg.label}:</span>
            <span className="font-semibold text-deep-navy">{seg.value}</span>
          </span>
        ))}
      </div>
    </div>
  )
}

export function VerticalBarChart({
  items,
  height = 170,
}: {
  items: BarSeriesItem[]
  height?: number
}) {
  const max = Math.max(1, ...items.map((i) => i.value))
  if (items.length === 0) {
    return <p className="text-xs text-light-on-surface-variant py-6 text-center">No data available.</p>
  }

  return (
    <div className="w-full overflow-x-auto">
      <div
        className="flex items-end justify-around gap-3 pt-4 pb-1 px-2 border-b border-light-outline-variant min-w-[280px]"
        style={{ height }}
      >
        {items.map((item) => {
          const pct = Math.max(item.value > 0 ? 6 : 0, (item.value / max) * 100)
          return (
            <div key={item.label} className="flex flex-col items-center gap-1.5 flex-1 h-full justify-end min-w-[48px]">
              <span className="text-xs font-mono font-semibold text-deep-navy tabular-nums">
                {item.value}
              </span>
              <div className="w-full max-w-[48px] bg-soft-blue rounded-t-md h-full flex items-end overflow-hidden">
                <div
                  className={cn('w-full rounded-t-md transition-all duration-300', item.color ?? 'bg-deep-navy')}
                  style={{ height: `${pct}%` }}
                />
              </div>
            </div>
          )
        })}
      </div>
      <div className="flex justify-around gap-3 px-2 pt-2 min-w-[280px]">
        {items.map((item) => (
          <span
            key={item.label}
            className="text-[11px] font-medium text-light-on-surface-variant text-center flex-1 truncate min-w-[48px]"
            title={item.label}
          >
            {item.label}
          </span>
        ))}
      </div>
    </div>
  )
}
