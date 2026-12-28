import { Cpu, Network, ServerOff, TrendingUp } from 'lucide-react'
import { Badge } from '../../components/ui/Badge'

interface ServiceTile {
  title: string
  statusLabel: string
  headline: string
  detail: string
  icon: typeof Cpu
}

const AI_SERVICES: ServiceTile[] = [
  {
    title: 'Overall AI Service',
    statusLabel: 'Not Connected',
    headline: 'Health Stub Only',
    detail: 'FastAPI service exposes GET / and GET /health only',
    icon: ServerOff,
  },
  {
    title: 'Bed Allocation Engine',
    statusLabel: 'Not Connected',
    headline: 'No Model Endpoint',
    detail: 'Manual atomic bed allocation is live via NestJS API',
    icon: Cpu,
  },
  {
    title: 'Patient Flow Prediction',
    statusLabel: 'Not Connected',
    headline: 'No Forecast Endpoint',
    detail: '12-hour demand & discharge predictions pending ML service',
    icon: TrendingUp,
  },
  {
    title: 'HL7 / FHIR Telemetry',
    statusLabel: 'Not Connected',
    headline: 'No Integration',
    detail: 'Using PostgreSQL hospital REST API directly',
    icon: Network,
  },
]

export function AIStatusPanel() {
  return (
    <section
      aria-labelledby="ai-system-status-heading"
      className="bg-deep-navy text-white rounded-md p-6 shadow-sm flex flex-col gap-4"
    >
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/15 pb-4">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-lg bg-teal text-white flex items-center justify-center shrink-0">
            <Cpu className="w-5 h-5" />
          </div>
          <div>
            <h3 id="ai-system-status-heading" className="text-[15px] font-semibold text-white">
              AI System Status
            </h3>
            <p className="text-xs text-white/75">
              Optimization engines and external AI service connection state
            </p>
          </div>
        </div>
        <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/10 text-white font-mono text-xs tabular-nums">
          <span className="w-2 h-2 rounded-full bg-warning" aria-hidden="true" />
          AI Service Not Connected
        </span>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {AI_SERVICES.map((svc) => {
          const Icon = svc.icon
          return (
            <div
              key={svc.title}
              className="bg-white/5 border border-white/15 rounded-lg p-4 flex flex-col gap-1.5"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-medium text-white/80 flex items-center gap-1.5 truncate">
                  <Icon className="w-3.5 h-3.5 text-teal-300 shrink-0" />
                  <span className="truncate">{svc.title}</span>
                </span>
                <Badge tone="warning" className="bg-warning/20 text-amber-200 border-amber-300/30 text-[10px] px-2">
                  {svc.statusLabel}
                </Badge>
              </div>
              <p className="text-lg font-semibold text-white tabular-nums leading-snug">
                {svc.headline}
              </p>
              <span className="text-xs text-white/70">{svc.detail}</span>
            </div>
          )
        })}
      </div>
    </section>
  )
}
