import { GitBranch, BedDouble, CalendarCheck2, SlidersHorizontal, ArrowLeftRight } from 'lucide-react'
import { Badge } from '../../components/ui/Badge'

const PLANNED_AGENTS = [
  {
    name: 'Patient Flow Agent',
    role: 'Will model ER surge and triage arrival rates once connected to the AI service.',
    icon: GitBranch,
    iconBg: 'bg-soft-blue text-deep-navy',
  },
  {
    name: 'Bed Allocation Agent',
    role: 'Will propose ward-bed matches for confirmed admissions awaiting allocation.',
    icon: BedDouble,
    iconBg: 'bg-warning-container text-on-warning-container',
  },
  {
    name: 'Discharge Prediction Agent',
    role: 'Will evaluate step-down and discharge readiness windows.',
    icon: CalendarCheck2,
    iconBg: 'bg-light-secondary-container text-light-secondary',
  },
  {
    name: 'Resource Optimization Agent',
    role: 'Will assist with shift capacity planning and cross-ward balancing.',
    icon: SlidersHorizontal,
    iconBg: 'bg-soft-blue text-deep-navy',
  },
  {
    name: 'Coordination Agent',
    role: 'Will coordinate bed cleaning turnover alerts and transport schedules.',
    icon: ArrowLeftRight,
    iconBg: 'bg-light-secondary-container text-light-secondary',
  },
]

export function AgentActivity() {
  return (
    <section aria-labelledby="agents-heading" className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 id="agents-heading" className="text-[18px] font-semibold text-deep-navy">
            Multi-Agent Activity
          </h3>
          <p className="text-xs text-light-on-surface-variant">
            Planned specialized agents — no autonomous agent runtime is connected yet
          </p>
        </div>
        <span className="font-mono text-xs text-on-warning-container tabular-nums">
          0 / 5 Agents Connected
        </span>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4 items-stretch">
        {PLANNED_AGENTS.map((agent) => {
          const Icon = agent.icon
          return (
            <article
              key={agent.name}
              className="bg-light-surface border border-light-outline-variant rounded-md p-4 shadow-sm flex flex-col justify-between gap-3 h-full"
            >
              <header className="flex items-start justify-between gap-2">
                <div className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${agent.iconBg}`}>
                  <Icon className="w-4 h-4" />
                </div>
                <Badge tone="neutral" dot>
                  Offline
                </Badge>
              </header>
              <div className="flex flex-col gap-1">
                <h4 className="text-[15px] font-semibold text-deep-navy leading-snug">
                  {agent.name}
                </h4>
                <p className="text-xs text-light-on-surface-variant leading-relaxed">
                  {agent.role}
                </p>
              </div>
              <footer className="pt-2 border-t border-light-outline-variant flex items-center justify-between text-[11px]">
                <span className="text-light-on-surface-variant font-medium">Status</span>
                <span className="font-mono text-deep-navy">Planned</span>
              </footer>
            </article>
          )
        })}
      </div>
    </section>
  )
}
