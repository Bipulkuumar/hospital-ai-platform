import { RefreshCw } from 'lucide-react'
import { useMemo, useState } from 'react'
import { getErrorMessage } from '../../api/client'
import { bedsApi, departmentsApi, wardsApi } from '../../api/endpoints'
import { SelectInput } from '../../components/forms/FormField'
import { Badge } from '../../components/ui/Badge'
import { Button } from '../../components/ui/Button'
import { Card } from '../../components/ui/Card'
import { FilterPanel } from '../../components/ui/FilterPanel'
import { PageHeader } from '../../components/ui/PageHeader'
import { SearchInput } from '../../components/ui/SearchInput'
import { EmptyState, ErrorState, LoadingState } from '../../components/ui/States'
import { StatusBadge } from '../../components/ui/StatusBadge'
import { useToast } from '../../context/ToastContext'
import { useAsync } from '../../hooks/useAsync'
import { BedStatus, type Bed } from '../../types/api'
import { cn, formatEnumLabel } from '../../utils/format'

const STATUS_TILE_STYLE: Record<BedStatus, string> = {
  AVAILABLE: 'border-success/40 bg-success-container/60',
  OCCUPIED: 'border-deep-navy/30 bg-light-surface-container',
  CLEANING: 'border-warning/40 bg-warning-container/60',
  MAINTENANCE: 'border-light-error/30 bg-light-error-container/60',
  BLOCKED: 'border-light-error/30 bg-light-error-container/40',
}

export function LiveBedsPage() {
  const toast = useToast()
  const { data, loading, error, reload } = useAsync(async (signal) => {
    const [beds, wards, departments] = await Promise.all([
      bedsApi.list(signal),
      wardsApi.list(signal),
      departmentsApi.list(signal),
    ])
    return { beds, wards, departments }
  }, [])

  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('ALL')
  const [deptFilter, setDeptFilter] = useState('ALL')
  const [busyBedId, setBusyBedId] = useState<string | null>(null)

  const deptMap = useMemo(() => {
    const m = new Map<string, string>()
    for (const d of data?.departments ?? []) m.set(d.id, d.name)
    return m
  }, [data?.departments])

  const groupedByWard = useMemo(() => {
    const q = search.trim().toLowerCase()
    const beds = (data?.beds ?? []).filter((b) => {
      if (statusFilter !== 'ALL' && b.status !== statusFilter) return false
      if (!q) return true
      return b.bedNumber.toLowerCase().includes(q) || b.bedType.toLowerCase().includes(q)
    })

    const groups = new Map<string, { wardId: string; wardName: string; departmentName: string; beds: Bed[] }>()
    for (const w of data?.wards ?? []) {
      if (deptFilter !== 'ALL' && w.departmentId !== deptFilter) continue
      const wardBeds = beds.filter((b) => b.wardId === w.id)
      if (wardBeds.length > 0 || (statusFilter === 'ALL' && !q)) {
        groups.set(w.id, {
          wardId: w.id,
          wardName: w.name,
          departmentName: deptMap.get(w.departmentId) ?? '—',
          beds: wardBeds,
        })
      }
    }
    return Array.from(groups.values())
  }, [data?.beds, data?.wards, deptMap, search, statusFilter, deptFilter])

  const summary = useMemo(() => {
    const counts: Record<BedStatus, number> = {
      AVAILABLE: 0,
      OCCUPIED: 0,
      CLEANING: 0,
      MAINTENANCE: 0,
      BLOCKED: 0,
    }
    for (const b of data?.beds ?? []) counts[b.status] += 1
    return counts
  }, [data?.beds])

  const updateStatus = async (bed: Bed, status: BedStatus) => {
    setBusyBedId(bed.id)
    try {
      await bedsApi.update(bed.id, { status })
      toast.success(`Bed ${bed.bedNumber} updated`, `Status set to ${status}.`)
      reload()
    } catch (err) {
      toast.error('Failed to update bed status', getErrorMessage(err))
    } finally {
      setBusyBedId(null)
    }
  }

  return (
    <>
      <PageHeader
        title="Live Bed Overview"
        subtitle="Visual floor grid grouped by ward. Change bed turnover statuses in one click."
        actions={
          <Button variant="outline" size="sm" onClick={reload} leftIcon={<RefreshCw className="w-4 h-4" />}>
            Refresh
          </Button>
        }
      />

      {data && (
        <div className="flex flex-wrap items-center gap-2">
          <button type="button" onClick={() => setStatusFilter('ALL')}>
            <Badge tone={statusFilter === 'ALL' ? 'navy' : 'neutral'}>All: {data.beds.length}</Badge>
          </button>
          <button type="button" onClick={() => setStatusFilter(BedStatus.AVAILABLE)}>
            <Badge tone="success" dot>Available: {summary.AVAILABLE}</Badge>
          </button>
          <button type="button" onClick={() => setStatusFilter(BedStatus.OCCUPIED)}>
            <Badge tone="navy" dot>Occupied: {summary.OCCUPIED}</Badge>
          </button>
          <button type="button" onClick={() => setStatusFilter(BedStatus.CLEANING)}>
            <Badge tone="warning" dot>Cleaning: {summary.CLEANING}</Badge>
          </button>
          <button type="button" onClick={() => setStatusFilter(BedStatus.MAINTENANCE)}>
            <Badge tone="error" dot>Maintenance: {summary.MAINTENANCE}</Badge>
          </button>
          <button type="button" onClick={() => setStatusFilter(BedStatus.BLOCKED)}>
            <Badge tone="error">Blocked: {summary.BLOCKED}</Badge>
          </button>
        </div>
      )}

      <FilterPanel
        hasActiveFilters={search !== '' || statusFilter !== 'ALL' || deptFilter !== 'ALL'}
        onReset={() => {
          setSearch('')
          setStatusFilter('ALL')
          setDeptFilter('ALL')
        }}
      >
        <SearchInput value={search} onChange={setSearch} placeholder="Search bed number or type…" className="w-full sm:w-72" />
        <div className="w-full sm:w-52">
          <SelectInput value={deptFilter} onChange={(e) => setDeptFilter(e.target.value)} aria-label="Filter department">
            <option value="ALL">All Departments</option>
            {(data?.departments ?? []).map((d) => (
              <option key={d.id} value={d.id}>{d.name}</option>
            ))}
          </SelectInput>
        </div>
      </FilterPanel>

      {loading && <LoadingState label="Loading live bed grid…" />}
      {error && !loading && <ErrorState message={error} onRetry={reload} />}

      {!loading && !error && groupedByWard.length === 0 && (
        <EmptyState title="No beds match your filter" description="Adjust filters or add beds in the Admin Portal." />
      )}

      {!loading && !error && (
        <div className="flex flex-col gap-5">
          {groupedByWard.map((group) => (
            <Card key={group.wardId} padding="lg" className="flex flex-col gap-4">
              <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-light-outline-variant">
                <div>
                  <h3 className="text-base font-semibold text-deep-navy">{group.wardName}</h3>
                  <p className="text-xs text-light-on-surface-variant">{group.departmentName}</p>
                </div>
                <Badge tone="neutral">{group.beds.length} Beds</Badge>
              </div>

              {group.beds.length === 0 ? (
                <p className="text-xs text-light-on-surface-variant">No beds configured in this ward.</p>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-3">
                  {group.beds.map((bed) => (
                    <div
                      key={bed.id}
                      className={cn(
                        'rounded-lg border p-3.5 flex flex-col gap-2.5 transition-colors',
                        STATUS_TILE_STYLE[bed.status],
                      )}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <p className="font-mono text-sm font-bold text-deep-navy">{bed.bedNumber}</p>
                          <p className="text-[11px] text-light-on-surface-variant">{bed.bedType}</p>
                        </div>
                        <StatusBadge status={bed.status} dot />
                      </div>

                      <div className="flex items-center gap-1.5 pt-1 border-t border-black/5">
                        <select
                          disabled={busyBedId === bed.id}
                          aria-label={`Set status for ${bed.bedNumber}`}
                          value={bed.status}
                          onChange={(e) => void updateStatus(bed, e.target.value as BedStatus)}
                          className="w-full text-xs rounded border border-light-outline-variant bg-light-surface px-2 py-1 text-deep-navy focus:border-teal focus:outline-none disabled:opacity-60"
                        >
                          {Object.values(BedStatus).map((st) => (
                            <option key={st} value={st}>{formatEnumLabel(st)}</option>
                          ))}
                        </select>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </Card>
          ))}
        </div>
      )}
    </>
  )
}
