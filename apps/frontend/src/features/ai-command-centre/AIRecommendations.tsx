import { Sparkles } from 'lucide-react'
import { Badge } from '../../components/ui/Badge'

const RECOMMENDATION_SLOTS = [
  {
    category: 'Capacity Rebalancing',
    summary:
      'Will surface step-down and ward-balancing proposals once live telemetry and forecasting models are integrated.',
  },
  {
    category: 'Turnover Sequencing',
    summary:
      'Will suggest cleaning prioritization for rooms marked CLEANING when upcoming admissions are queued.',
  },
  {
    category: 'Admission Routing',
    summary:
      'Will rank eligible AVAILABLE beds in the admitting department with transparent clinical rule explanations.',
  },
]

export function AIRecommendations() {
  return (
    <section aria-labelledby="recommendations-heading" className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 id="recommendations-heading" className="text-[18px] font-semibold text-deep-navy">
            AI Recommendations
          </h3>
          <p className="text-xs text-light-on-surface-variant">
            Advisory optimization proposals — no recommendation engine connected yet
          </p>
        </div>
        <Badge tone="warning">Demo Layout • No Live Predictions</Badge>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 items-stretch">
        {RECOMMENDATION_SLOTS.map((slot) => (
          <article
            key={slot.category}
            className="bg-light-surface border border-dashed border-light-outline rounded-md p-5 flex flex-col justify-between gap-4 h-full"
          >
            <div className="flex flex-col gap-2.5">
              <div className="flex items-center justify-between gap-2 flex-wrap">
                <Badge tone="neutral">{slot.category}</Badge>
                <span className="font-mono text-xs text-light-on-surface-variant">
                  Confidence: N/A
                </span>
              </div>
              <h4 className="text-[15px] font-semibold text-deep-navy leading-snug">
                No recommendation available
              </h4>
              <p className="text-xs text-light-on-surface-variant leading-relaxed">
                {slot.summary}
              </p>
            </div>
            <div className="pt-3 border-t border-light-outline-variant flex items-center justify-between gap-2 text-xs text-light-on-surface-variant">
              <span className="inline-flex items-center gap-1.5 font-medium text-deep-navy">
                <Sparkles className="w-3.5 h-3.5 text-teal" />
                Expected Impact
              </span>
              <span className="font-mono">Pending AI Service</span>
            </div>
          </article>
        ))}
      </div>
    </section>
  )
}
