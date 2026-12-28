import { getOccupancyPressure } from '../../utils/format'
import { ProgressBar } from '../../components/ui/ProgressBar'
import type { DepartmentBedOccupancy } from '../../types/api'
import { EmptyState } from '../../components/ui/States'

export interface DepartmentCapacityPanelProps {
  departments: DepartmentBedOccupancy[]
  highThreshold?: number
  moderateThreshold?: number
}

export function DepartmentCapacityPanel({
  departments,
  highThreshold = 90,
  moderateThreshold = 80,
}: DepartmentCapacityPanelProps) {
  const sorted = [...departments].sort((a, b) => b.occupancyPercentage - a.occupancyPercentage)
  const highCount = sorted.filter((d) => d.occupancyPercentage >= highThreshold).length

  return (
    <article className="bg-light-surface border border-light-outline-variant rounded-md p-6 shadow-sm flex flex-col gap-4 h-full">
      <header className="flex items-start justify-between gap-3">
        <div>
          <h4 className="text-[15px] font-semibold text-deep-navy">Department Capacity Pressure</h4>
          <p className="text-xs text-light-on-surface-variant">
            Threshold-based occupancy status from live bed records (non-AI)
          </p>
        </div>
        <span className="text-xs font-mono font-semibold text-on-warning-container tabular-nums shrink-0">
          {highCount} High
        </span>
      </header>

      {sorted.length === 0 ? (
        <EmptyState
          title="No department data"
          description="Create departments, wards, and beds to view live capacity pressure."
          className="py-8"
        />
      ) : (
        <div className="flex flex-col gap-3.5">
          {sorted.map((dept) => {
            const pressure = getOccupancyPressure(
              dept.occupancyPercentage,
              highThreshold,
              moderateThreshold,
            )
            const textColor =
              pressure.level === 'high'
                ? 'text-on-warning-container'
                : pressure.level === 'moderate'
                  ? 'text-deep-navy'
                  : 'text-light-secondary'
            return (
              <div key={dept.departmentId} className="flex flex-col gap-1">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-medium text-deep-navy truncate">
                    {dept.departmentName}{' '}
                    <span className="text-light-on-surface-variant font-normal">
                      ({dept.occupiedBeds}/{dept.totalBeds})
                    </span>
                  </span>
                  <span className={`font-mono text-xs tabular-nums shrink-0 ${textColor}`}>
                    {dept.occupancyPercentage}% • {pressure.label}
                  </span>
                </div>
                <ProgressBar
                  value={dept.occupancyPercentage}
                  highThreshold={highThreshold}
                  moderateThreshold={moderateThreshold}
                />
              </div>
            )
          })}
        </div>
      )}
    </article>
  )
}
