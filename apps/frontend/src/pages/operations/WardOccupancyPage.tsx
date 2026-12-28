import { RefreshCw } from 'lucide-react'
import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { dashboardApi } from '../../api/endpoints'
import { StackedStatusBar } from '../../components/charts/SvgCharts'
import { SelectInput } from '../../components/forms/FormField'
import { Badge } from '../../components/ui/Badge'
import { Button } from '../../components/ui/Button'
import { Card } from '../../components/ui/Card'
import { FilterPanel } from '../../components/ui/FilterPanel'
import { PageHeader } from '../../components/ui/PageHeader'
import { ProgressBar } from '../../components/ui/ProgressBar'
import { SearchInput } from '../../components/ui/SearchInput'
import { EmptyState, ErrorState, LoadingState } from '../../components/ui/States'
import { useAsync } from '../../hooks/useAsync'
import { getOccupancyPressure } from '../../utils/format'

export function WardOccupancyPage() {
  const { data, loading, error, reload } = useAsync(
    (signal) => dashboardApi.getWardOccupancy(signal),
    [],
  )

  const [search, setSearch] = useState('')
  const [deptFilter, setDeptFilter] = useState('ALL')
  const [sortBy, setSortBy] = useState<'occupancy' | 'name' | 'available'>('occupancy')

  const departments = useMemo(() => {
    const map = new Map<string, string>()
    for (const w of data?.byWard ?? []) map.set(w.departmentId, w.departmentName)
    return Array.from(map.entries()).map(([id, name]) => ({ id, name }))
  }, [data?.byWard])

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase()
    const list = (data?.byWard ?? []).filter((w) => {
      if (deptFilter !== 'ALL' && w.departmentId !== deptFilter) return false
      if (!q) return true
      return (
        w.wardName.toLowerCase().includes(q) ||
        w.departmentName.toLowerCase().includes(q)
      )
    })
    return [...list].sort((a, b) => {
      if (sortBy === 'occupancy') return b.occupancyPercentage - a.occupancyPercentage
      if (sortBy === 'available') return b.availableBeds - a.availableBeds
      return a.wardName.localeCompare(b.wardName)
    })
  }, [data?.byWard, search, deptFilter, sortBy])

  return (
    <>
      <PageHeader
        title="Ward Occupancy"
        subtitle="Live ward-level congestion monitor from GET /dashboard/ward-occupancy."
        badges={data ? <Badge tone="info">{data.totalWards} Wards</Badge> : undefined}
        actions={
          <Button variant="outline" size="sm" onClick={reload} leftIcon={<RefreshCw className="w-4 h-4" />}>
            Refresh
          </Button>
        }
      />

      <FilterPanel
        hasActiveFilters={search !== '' || deptFilter !== 'ALL'}
        onReset={() => {
          setSearch('')
          setDeptFilter('ALL')
        }}
      >
        <SearchInput value={search} onChange={setSearch} placeholder="Search ward or department…" className="w-full sm:w-64" />
        <div className="w-full sm:w-48">
          <SelectInput value={deptFilter} onChange={(e) => setDeptFilter(e.target.value)} aria-label="Filter department">
            <option value="ALL">All Departments</option>
            {departments.map((d) => (
              <option key={d.id} value={d.id}>{d.name}</option>
            ))}
          </SelectInput>
        </div>
        <div className="w-full sm:w-44">
          <SelectInput value={sortBy} onChange={(e) => setSortBy(e.target.value as typeof sortBy)} aria-label="Sort wards">
            <option value="occupancy">Sort: Highest Pressure</option>
            <option value="available">Sort: Most Available</option>
            <option value="name">Sort: Ward Name</option>
          </SelectInput>
        </div>
      </FilterPanel>

      {loading && <LoadingState label="Loading ward occupancy…" />}
      {error && !loading && <ErrorState message={error} onRetry={reload} />}

      {!loading && !error && filtered.length === 0 && (
        <EmptyState title="No wards found" description="Create wards in the Admin Portal or clear filters." />
      )}

      {!loading && !error && (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {filtered.map((w) => {
            const pressure = getOccupancyPressure(w.occupancyPercentage)
            return (
              <Card key={w.wardId} padding="lg" className="flex flex-col justify-between gap-4">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <h3 className="text-base font-semibold text-deep-navy truncate">{w.wardName}</h3>
                    <p className="text-xs text-light-on-surface-variant">{w.departmentName}</p>
                  </div>
                  <Badge tone={w.totalBeds === 0 ? 'neutral' : pressure.level === 'high' ? 'warning' : pressure.level === 'moderate' ? 'navy' : 'teal'}>
                    {w.totalBeds === 0 ? 'Empty' : `${w.occupancyPercentage}% • ${pressure.label}`}
                  </Badge>
                </div>

                <ProgressBar value={w.occupancyPercentage} />

                <StackedStatusBar
                  segments={[
                    { label: 'Free', value: w.availableBeds, colorClass: 'bg-success' },
                    { label: 'Occ', value: w.occupiedBeds, colorClass: 'bg-deep-navy' },
                    { label: 'Clean', value: w.cleaningBeds, colorClass: 'bg-warning' },
                    { label: 'Maint', value: w.maintenanceBeds, colorClass: 'bg-light-error' },
                    { label: 'Block', value: w.blockedBeds, colorClass: 'bg-light-outline' },
                  ]}
                />

                <div className="pt-3 border-t border-light-outline-variant flex items-center justify-between text-xs">
                  <span className="font-mono text-light-on-surface-variant tabular-nums">{w.totalBeds} total beds</span>
                  <Link to="/operations/beds" className="font-semibold text-light-secondary hover:underline">
                    View Beds →
                  </Link>
                </div>
              </Card>
            )
          })}
        </div>
      )}
    </>
  )
}
