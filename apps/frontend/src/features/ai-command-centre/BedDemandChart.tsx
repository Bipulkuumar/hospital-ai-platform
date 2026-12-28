import { Badge } from '../../components/ui/Badge'

export interface BedDemandChartProps {
  currentOccupancy: number
  thresholdPercent?: number
}

/**
 * Matches the Stitch 12-hour forecast SVG layout while explicitly keeping the
 * forecast series unconnected because neither historical hourly snapshots nor
 * an ML forecasting endpoint exist in the backend / AI service yet.
 */
export function BedDemandChart({
  currentOccupancy,
  thresholdPercent = 88,
}: BedDemandChartProps) {
  const clampY = (pct: number) => {
    const min = 0
    const max = 100
    const clamped = Math.max(min, Math.min(max, pct))
    return 168 - (clamped / 100) * 140
  }

  const thresholdY = clampY(thresholdPercent)
  const currentY = clampY(currentOccupancy)

  return (
    <article className="bg-light-surface border border-light-outline-variant rounded-md p-6 shadow-sm flex flex-col justify-between gap-4 h-full">
      <header className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <div className="flex items-center gap-2 flex-wrap">
            <h4 className="text-[15px] font-semibold text-deep-navy">
              12-Hour Bed Demand vs. Capacity Forecast
            </h4>
            <Badge tone="warning">AI Service Not Connected</Badge>
          </div>
          <p className="text-xs text-light-on-surface-variant mt-0.5">
            Live current occupancy plotted against {thresholdPercent}% operational threshold. Hourly
            history and ML forecast curves are awaiting backend time-series &amp; AI endpoints.
          </p>
        </div>
        <div className="flex items-center gap-4 text-[11px] font-medium">
          <span className="flex items-center gap-1.5 text-deep-navy">
            <span className="w-2.5 h-2.5 rounded-full bg-deep-navy" />
            Current Live
          </span>
          <span className="flex items-center gap-1.5 text-light-secondary">
            <span className="w-2.5 h-2.5 rounded-full bg-teal/40 border border-dashed border-teal" />
            Forecast (Pending)
          </span>
        </div>
      </header>

      <div className="w-full overflow-x-auto">
        <svg
          viewBox="0 0 640 210"
          className="w-full h-52 min-w-[460px]"
          role="img"
          aria-label={`Current occupancy is ${currentOccupancy} percent against an ${thresholdPercent} percent threshold. Forecast data is not connected.`}
        >
          {/* Gridlines */}
          {[0, 25, 50, 75, 100].map((val) => {
            const y = clampY(val)
            return (
              <g key={val}>
                <line
                  x1="48"
                  y1={y}
                  x2="620"
                  y2={y}
                  stroke={val === 0 ? '#CBD5E1' : '#E2E8F0'}
                  strokeWidth="1"
                />
                <text x="10" y={y + 4} fill="#475569" fontSize="11" fontFamily="Inter, sans-serif">
                  {val}%
                </text>
              </g>
            )
          })}

          {/* Threshold line */}
          <line
            x1="48"
            y1={thresholdY}
            x2="620"
            y2={thresholdY}
            stroke="#B36205"
            strokeWidth="1.5"
            strokeDasharray="4 4"
          />
          <text
            x="520"
            y={Math.max(16, thresholdY - 6)}
            fill="#92400E"
            fontSize="11"
            fontWeight="600"
            fontFamily="Inter, sans-serif"
          >
            {thresholdPercent}% Threshold
          </text>

          {/* Divider at Now */}
          <line
            x1="270"
            y1="20"
            x2="270"
            y2="168"
            stroke="#94A3B8"
            strokeWidth="1"
            strokeDasharray="3 3"
          />
          <text
            x="270"
            y="14"
            textAnchor="middle"
            fill="#14243A"
            fontSize="11"
            fontWeight="600"
            fontFamily="Inter, sans-serif"
          >
            Now
          </text>

          {/* Placeholder zone label for missing historical series */}
          <text
            x="159"
            y="102"
            textAnchor="middle"
            fill="#94A3B8"
            fontSize="11"
            fontFamily="Inter, sans-serif"
          >
            No hourly history API
          </text>

          {/* Unconnected forecast zone */}
          <rect
            x="284"
            y="34"
            width="324"
            height="122"
            rx="8"
            fill="#EAF2FF"
            opacity="0.55"
            stroke="#94A3B8"
            strokeDasharray="4 4"
          />
          <text
            x="446"
            y="92"
            textAnchor="middle"
            fill="#14243A"
            fontSize="12"
            fontWeight="600"
            fontFamily="Inter, sans-serif"
          >
            AI Forecast Not Connected
          </text>
          <text
            x="446"
            y="110"
            textAnchor="middle"
            fill="#475569"
            fontSize="11"
            fontFamily="Inter, sans-serif"
          >
            Awaiting FastAPI prediction endpoint
          </text>

          {/* Live current occupancy point */}
          <circle
            cx="270"
            cy={currentY}
            r="6"
            fill="#14243A"
            stroke="#FFFFFF"
            strokeWidth="2"
          />
          <rect x="218" y={Math.max(20, currentY - 28)} width="50" height="20" rx="4" fill="#14243A" />
          <text
            x="243"
            y={Math.max(34, currentY - 14)}
            textAnchor="middle"
            fill="#FFFFFF"
            fontSize="10"
            fontWeight="600"
            fontFamily="JetBrains Mono, monospace"
          >
            {currentOccupancy.toFixed(1)}%
          </text>

          {/* X-axis labels */}
          {['-6h', '-4h', '-2h', 'Now', '+3h', '+6h', '+9h', '+12h'].map((label, idx) => {
            const xs = [64, 132, 200, 270, 355, 440, 525, 610]
            return (
              <text
                key={label}
                x={xs[idx]}
                y="194"
                textAnchor="middle"
                fill={label === 'Now' ? '#14243A' : '#475569'}
                fontWeight={label === 'Now' ? '600' : '400'}
                fontSize="11"
                fontFamily="Inter, sans-serif"
              >
                {label}
              </text>
            )
          })}
        </svg>
      </div>
    </article>
  )
}
