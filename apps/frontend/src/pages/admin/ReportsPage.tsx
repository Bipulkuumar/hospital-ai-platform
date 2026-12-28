import { Download, RefreshCw } from 'lucide-react'
import { useMemo, useState } from 'react'
import { dashboardApi } from '../../api/endpoints'
import { DonutChart, HorizontalBarList, VerticalBarChart } from '../../components/charts/SvgCharts'
import { SelectInput } from '../../components/forms/FormField'
import { DataTable, type ColumnDef } from '../../components/tables/DataTable'
import { Badge } from '../../components/ui/Badge'
import { Button } from '../../components/ui/Button'
import { Card, CardHeader } from '../../components/ui/Card'
import { KpiCard } from '../../components/ui/KpiCard'
import { PageHeader } from '../../components/ui/PageHeader'
import { ProgressBar } from '../../components/ui/ProgressBar'
import { ErrorState, LoadingState } from '../../components/ui/States'
import { useAsync } from '../../hooks/useAsync'
import type { DepartmentBedOccupancy, WardBedOccupancy } from '../../types/api'
import { downloadCsv, getOccupancyPressure } from '../../utils/format'

export function ReportsPage({ mode = 'admin' }: { mode?: 'admin' | 'operations' }) {
  const { data, loading, error, reload } = useAsync(async (signal) => {
    const [overview, bedOccupancy, admissionStats, wardOccupancy] = await Promise.all([
      dashboardApi.getOverview(signal),
      dashboardApi.getBedOccupancy(signal),
      dashboardApi.getAdmissionStats(signal),
      dashboardApi.getWardOccupancy(signal),
    ])
    return { overview, bedOccupancy, admissionStats, wardOccupancy }
  }, [])

  const [deptFilter, setDeptFilter] = useState('ALL')

  const filteredDepts = useMemo(() => {
    const list = data?.bedOccupancy.byDepartment ?? []
    return deptFilter === 'ALL' ? list : list.filter((d) => d.departmentId === deptFilter)
  }, [data?.bedOccupancy.byDepartment, deptFilter])

  const filteredWards = useMemo(() => {
    const list = data?.wardOccupancy.byWard ?? []
    return deptFilter === 'ALL' ? list : list.filter((w) => w.departmentId === deptFilter)
  }, [data?.wardOccupancy.byWard, deptFilter])

  const exportDepartments = () => {
    downloadCsv(
      'department-occupancy-report.csv',
      ['Department', 'Total Beds', 'Occupied', 'Available', 'Cleaning', 'Maintenance', 'Blocked', 'Occupancy %'],
      filteredDepts.map((d) => [
        d.departmentName,
        d.totalBeds,
        d.occupiedBeds,
        d.availableBeds,
        d.cleaningBeds,
        d.maintenanceBeds,
        d.blockedBeds,
        d.occupancyPercentage,
      ]),
    )
  }

  const exportWards = () => {
    downloadCsv(
      'ward-occupancy-report.csv',
      ['Department', 'Ward', 'Total Beds', 'Occupied', 'Available', 'Cleaning', 'Maintenance', 'Blocked', 'Occupancy %'],
      filteredWards.map((w) => [
        w.departmentName,
        w.wardName,
        w.totalBeds,
        w.occupiedBeds,
        w.availableBeds,
        w.cleaningBeds,
        w.maintenanceBeds,
        w.blockedBeds,
        w.occupancyPercentage,
      ]),
    )
  }

  const deptColumns: ColumnDef<DepartmentBedOccupancy>[] = [
    { key: 'name', header: 'Department', sortable: true, sortValue: (d) => d.departmentName, render: (d) => <span className="font-semibold text-deep-navy">{d.departmentName}</span> },
    { key: 'total', header: 'Total', sortable: true, sortValue: (d) => d.totalBeds, render: (d) => <span className="tabular-nums font-mono">{d.totalBeds}</span> },
    { key: 'occupied', header: 'Occupied', sortable: true, sortValue: (d) => d.occupiedBeds, render: (d) => <span className="tabular-nums font-mono">{d.occupiedBeds}</span> },
    { key: 'available', header: 'Available', sortable: true, sortValue: (d) => d.availableBeds, render: (d) => <span className="tabular-nums font-mono text-success font-semibold">{d.availableBeds}</span> },
    { key: 'cleaning', header: 'Cleaning', sortable: true, sortValue: (d) => d.cleaningBeds, render: (d) => <span className="tabular-nums font-mono">{d.cleaningBeds}</span> },
    { key: 'outOfService', header: 'Maint/Blocked', sortable: true, sortValue: (d) => d.maintenanceBeds + d.blockedBeds, render: (d) => <span className="tabular-nums font-mono">{d.maintenanceBeds + d.blockedBeds}</span> },
    {
      key: 'pct',
      header: 'Occupancy',
      sortable: true,
      sortValue: (d) => d.occupancyPercentage,
      render: (d) => {
        const pressure = getOccupancyPressure(d.occupancyPercentage)
        return (
          <div className="w-36 flex flex-col gap-1">
            <div className="flex justify-between text-[11px] font-mono tabular-nums">
              <span>{d.occupancyPercentage}%</span>
              <span className={pressure.level === 'high' ? 'text-on-warning-container' : 'text-light-on-surface-variant'}>
                {pressure.label}
              </span>
            </div>
            <ProgressBar value={d.occupancyPercentage} />
          </div>
        )
      },
    },
  ]

  const wardColumns: ColumnDef<WardBedOccupancy>[] = [
    { key: 'dept', header: 'Department', sortable: true, sortValue: (w) => w.departmentName, render: (w) => <Badge tone="neutral">{w.departmentName}</Badge> },
    { key: 'ward', header: 'Ward', sortable: true, sortValue: (w) => w.wardName, render: (w) => <span className="font-semibold text-deep-navy">{w.wardName}</span> },
    { key: 'total', header: 'Total', sortable: true, sortValue: (w) => w.totalBeds, render: (w) => <span className="tabular-nums font-mono">{w.totalBeds}</span> },
    { key: 'occupied', header: 'Occupied', sortable: true, sortValue: (w) => w.occupiedBeds, render: (w) => <span className="tabular-nums font-mono">{w.occupiedBeds}</span> },
    { key: 'available', header: 'Available', sortable: true, sortValue: (w) => w.availableBeds, render: (w) => <span className="tabular-nums font-mono text-success font-semibold">{w.availableBeds}</span> },
    { key: 'cleaning', header: 'Cleaning', sortable: true, sortValue: (w) => w.cleaningBeds, render: (w) => <span className="tabular-nums font-mono">{w.cleaningBeds}</span> },
    {
      key: 'pct',
      header: 'Occupancy %',
      sortable: true,
      sortValue: (w) => w.occupancyPercentage,
      render: (w) => <span className="font-mono text-xs font-semibold text-deep-navy tabular-nums">{w.occupancyPercentage}%</span>,
    },
  ]

  return (
    <>
      <PageHeader
        title={mode === 'operations' ? 'Operational Reports' : 'Reports & Analytics'}
        subtitle="Snapshot analytics derived strictly from live backend bed, ward, department, and admission endpoints."
        actions={
          <>
            {data && (
              <div className="w-48">
                <SelectInput value={deptFilter} onChange={(e) => setDeptFilter(e.target.value)} aria-label="Filter report by department">
                  <option value="ALL">All Departments</option>
                  {data.bedOccupancy.byDepartment.map((d) => (
                    <option key={d.departmentId} value={d.departmentId}>{d.departmentName}</option>
                  ))}
                </SelectInput>
              </div>
            )}
            <Button variant="outline" size="sm" onClick={reload} leftIcon={<RefreshCw className="w-4 h-4" />}>
              Refresh
            </Button>
          </>
        }
      />

      {loading && <LoadingState label="Generating live reports…" />}
      {error && !loading && <ErrorState message={error} onRetry={reload} />}

      {data && !loading && !error && (
        <>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <KpiCard label="Hospital Occupancy" value={`${data.bedOccupancy.occupancyPercentage}%`} subtitle={`${data.bedOccupancy.occupiedBeds}/${data.bedOccupancy.totalBeds} beds occupied`} />
            <KpiCard label="Available Capacity" value={data.bedOccupancy.availableBeds} subtitle={`${data.overview.cleaningBeds} beds currently cleaning`} />
            <KpiCard label="Total Admissions" value={data.admissionStats.totalAdmissions} subtitle={`${data.overview.currentlyAdmittedPatients} currently admitted`} />
            <KpiCard label="Total Wards" value={data.wardOccupancy.totalWards} subtitle={`${data.bedOccupancy.byDepartment.length} departments`} />
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
            <Card padding="lg" className="lg:col-span-6 flex flex-col gap-4">
              <CardHeader title="Admission Type Distribution" subtitle="Breakdown across Emergency, Elective & Transfer" />
              <DonutChart
                centerValue={data.admissionStats.totalAdmissions}
                centerLabel="Admissions"
                segments={[
                  { label: 'Emergency', value: data.admissionStats.byType.EMERGENCY, color: '#BA1A1A' },
                  { label: 'Elective', value: data.admissionStats.byType.ELECTIVE, color: '#2563EB' },
                  { label: 'Transfer', value: data.admissionStats.byType.TRANSFER, color: '#B36205' },
                ]}
              />
            </Card>

            <Card padding="lg" className="lg:col-span-6 flex flex-col gap-4">
              <CardHeader title="Admissions by Lifecycle Status" subtitle="Cumulative counts across all admissions" />
              <VerticalBarChart
                items={[
                  { label: 'Requested', value: data.admissionStats.byStatus.REQUESTED, color: 'bg-warning' },
                  { label: 'Confirmed', value: data.admissionStats.byStatus.CONFIRMED, color: 'bg-info' },
                  { label: 'Admitted', value: data.admissionStats.byStatus.ADMITTED, color: 'bg-teal' },
                  { label: 'Discharged', value: data.admissionStats.byStatus.DISCHARGED, color: 'bg-success' },
                  { label: 'Cancelled', value: data.admissionStats.byStatus.CANCELLED, color: 'bg-light-outline' },
                ]}
              />
            </Card>
          </div>

          <Card padding="lg" className="flex flex-col gap-4">
            <CardHeader
              title="Department Occupancy Comparison"
              subtitle="Percentage of occupied beds per department"
              action={
                <Button variant="outline" size="sm" onClick={exportDepartments} leftIcon={<Download className="w-3.5 h-3.5" />}>
                  Export CSV
                </Button>
              }
            />
            <HorizontalBarList
              maxValue={100}
              items={filteredDepts.map((d) => ({
                label: d.departmentName,
                value: d.occupancyPercentage,
                secondary: `${d.occupancyPercentage}% (${d.occupiedBeds}/${d.totalBeds})`,
                color: d.occupancyPercentage >= 90 ? 'bg-warning' : d.occupancyPercentage >= 80 ? 'bg-deep-navy' : 'bg-teal',
              }))}
            />
          </Card>

          <div className="flex flex-col gap-3">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-base font-semibold text-deep-navy">Department Statistics Table</h3>
            </div>
            <DataTable columns={deptColumns} rows={filteredDepts} getRowKey={(d) => d.departmentId} pageSize={10} />
          </div>

          <div className="flex flex-col gap-3">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-base font-semibold text-deep-navy">Ward Occupancy Breakdown</h3>
              <Button variant="outline" size="sm" onClick={exportWards} leftIcon={<Download className="w-3.5 h-3.5" />}>
                Export Wards CSV
              </Button>
            </div>
            <DataTable columns={wardColumns} rows={filteredWards} getRowKey={(w) => w.wardId} pageSize={12} />
          </div>
        </>
      )}
    </>
  )
}
