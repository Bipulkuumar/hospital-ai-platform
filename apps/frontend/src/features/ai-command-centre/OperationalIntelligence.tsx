import { Badge } from '../../components/ui/Badge'
import { KpiCard } from '../../components/ui/KpiCard'
import type { BedOccupancyStats, DashboardOverview } from '../../types/api'
import { BedDemandChart } from './BedDemandChart'
import { DepartmentCapacityPanel } from './DepartmentCapacityPanel'

export interface OperationalIntelligenceProps {
  overview: DashboardOverview
  bedOccupancy: BedOccupancyStats
}

export function OperationalIntelligence({
  overview,
  bedOccupancy,
}: OperationalIntelligenceProps) {
  return (
    <section aria-labelledby="op-intel-heading" className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 id="op-intel-heading" className="text-[18px] font-semibold text-deep-navy">
            Operational Intelligence
          </h3>
          <p className="text-xs text-light-on-surface-variant">
            Confirmed hospital records paired side-by-side with future AI forecast slots
          </p>
        </div>
        <div className="flex items-center gap-2 flex-wrap">
          <Badge tone="neutral" dot>
            Confirmed Record
          </Badge>
          <Badge tone="warning" dot>
            AI Forecast (Pending)
          </Badge>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 items-stretch">
        <KpiCard
          label="Current Bed Occupancy"
          value={`${bedOccupancy.occupancyPercentage}%`}
          subtitle={`${bedOccupancy.occupiedBeds} of ${bedOccupancy.totalBeds} beds occupied`}
          badge="Confirmed"
          badgeTone="neutral"
        />
        <KpiCard
          label="Predicted Bed Demand"
          value="—"
          subtitle="Requires AI forecasting endpoint"
          badge="Not Connected"
          badgeTone="warning"
          tone="soft"
        />
        <KpiCard
          label="Expected Discharges"
          value="—"
          subtitle={`Historical discharged: ${overview.dischargedAdmissions}`}
          badge="Not Connected"
          badgeTone="warning"
          tone="soft"
        />
        <KpiCard
          label="Awaiting Allocation"
          value={overview.admissionsAwaitingBed}
          subtitle={`${overview.requestedAdmissions} more awaiting confirmation`}
          badge="Confirmed"
          badgeTone="warning"
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
        <div className="lg:col-span-7">
          <BedDemandChart currentOccupancy={bedOccupancy.occupancyPercentage} thresholdPercent={88} />
        </div>
        <div className="lg:col-span-5">
          <DepartmentCapacityPanel departments={bedOccupancy.byDepartment} />
        </div>
      </div>
    </section>
  )
}
