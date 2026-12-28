import { Eye, Pencil, Plus, RefreshCw, Trash2 } from 'lucide-react'
import { useMemo, useState, type FormEvent } from 'react'
import { getErrorMessage } from '../../api/client'
import { dashboardApi, departmentsApi, wardsApi } from '../../api/endpoints'
import { FormField, TextAreaInput, TextInput } from '../../components/forms/FormField'
import { DataTable, type ColumnDef } from '../../components/tables/DataTable'
import { Badge } from '../../components/ui/Badge'
import { Button } from '../../components/ui/Button'
import { ConfirmDialog } from '../../components/ui/ConfirmDialog'
import { Modal } from '../../components/ui/Modal'
import { PageHeader } from '../../components/ui/PageHeader'
import { ProgressBar } from '../../components/ui/ProgressBar'
import { SearchInput } from '../../components/ui/SearchInput'
import { useHospital } from '../../context/HospitalContext'
import { useToast } from '../../context/ToastContext'
import { useAsync } from '../../hooks/useAsync'
import type { Department, DepartmentBedOccupancy } from '../../types/api'
import { formatDate } from '../../utils/format'

export function DepartmentsPage() {
  const { timeZone, refreshMeta } = useHospital()
  const toast = useToast()

  const { data, loading, error, reload } = useAsync(async (signal) => {
    const [departments, wards, bedOccupancy] = await Promise.all([
      departmentsApi.list(signal),
      wardsApi.list(signal),
      dashboardApi.getBedOccupancy(signal),
    ])
    return { departments, wards, bedOccupancy }
  }, [])

  const [search, setSearch] = useState('')
  const [formOpen, setFormOpen] = useState(false)
  const [editing, setEditing] = useState<Department | null>(null)
  const [name, setName] = useState('')
  const [description, setDescription] = useState('')
  const [formError, setFormError] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)

  const [detailDept, setDetailDept] = useState<Department | null>(null)
  const [deleting, setDeleting] = useState<Department | null>(null)
  const [deleteBusy, setDeleteBusy] = useState(false)

  const occMap = useMemo(() => {
    const map = new Map<string, DepartmentBedOccupancy>()
    for (const d of data?.bedOccupancy.byDepartment ?? []) {
      map.set(d.departmentId, d)
    }
    return map
  }, [data?.bedOccupancy.byDepartment])

  const wardCounts = useMemo(() => {
    const map = new Map<string, number>()
    for (const w of data?.wards ?? []) {
      map.set(w.departmentId, (map.get(w.departmentId) ?? 0) + 1)
    }
    return map
  }, [data?.wards])

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase()
    return (data?.departments ?? []).filter(
      (d) =>
        !q ||
        d.name.toLowerCase().includes(q) ||
        (d.description ?? '').toLowerCase().includes(q),
    )
  }, [data?.departments, search])

  const openCreate = () => {
    setEditing(null)
    setName('')
    setDescription('')
    setFormError(null)
    setFormOpen(true)
  }

  const openEdit = (dept: Department) => {
    setEditing(dept)
    setName(dept.name)
    setDescription(dept.description ?? '')
    setFormError(null)
    setFormOpen(true)
  }

  const handleSave = async (e: FormEvent) => {
    e.preventDefault()
    const trimmedName = name.trim()
    const trimmedDesc = description.trim()
    if (trimmedName.length < 2 || trimmedName.length > 100) {
      setFormError('Department name must be between 2 and 100 characters.')
      return
    }
    if (trimmedDesc.length > 500) {
      setFormError('Description must be at most 500 characters.')
      return
    }
    setSaving(true)
    setFormError(null)
    try {
      if (editing) {
        await departmentsApi.update(editing.id, {
          name: trimmedName,
          description: trimmedDesc ? trimmedDesc : null,
        })
        toast.success('Department updated', `"${trimmedName}" saved.`)
      } else {
        await departmentsApi.create({
          name: trimmedName,
          description: trimmedDesc || undefined,
        })
        toast.success('Department created', `"${trimmedName}" added.`)
      }
      setFormOpen(false)
      reload()
      refreshMeta()
    } catch (err) {
      setFormError(getErrorMessage(err))
    } finally {
      setSaving(false)
    }
  }

  const handleDelete = async () => {
    if (!deleting) return
    setDeleteBusy(true)
    try {
      await departmentsApi.remove(deleting.id)
      toast.success('Department deleted', `"${deleting.name}" removed.`)
      setDeleting(null)
      reload()
      refreshMeta()
    } catch (err) {
      toast.error('Cannot delete department', getErrorMessage(err))
      setDeleting(null)
    } finally {
      setDeleteBusy(false)
    }
  }

  const columns: ColumnDef<Department>[] = [
    {
      key: 'name',
      header: 'Department',
      sortable: true,
      sortValue: (d) => d.name,
      render: (d) => (
        <div>
          <p className="font-semibold text-deep-navy">{d.name}</p>
          <p className="text-xs text-light-on-surface-variant line-clamp-1">{d.description ?? 'No description'}</p>
        </div>
      ),
    },
    {
      key: 'wards',
      header: 'Wards',
      sortable: true,
      sortValue: (d) => wardCounts.get(d.id) ?? 0,
      render: (d) => <Badge tone="neutral">{wardCounts.get(d.id) ?? 0}</Badge>,
    },
    {
      key: 'occupancy',
      header: 'Bed Occupancy',
      sortable: true,
      sortValue: (d) => occMap.get(d.id)?.occupancyPercentage ?? 0,
      render: (d) => {
        const occ = occMap.get(d.id)
        if (!occ || occ.totalBeds === 0) {
          return <span className="text-xs text-light-on-surface-variant">No beds</span>
        }
        return (
          <div className="w-40 flex flex-col gap-1">
            <div className="flex items-center justify-between text-[11px] font-mono tabular-nums">
              <span className="text-deep-navy">{occ.occupiedBeds}/{occ.totalBeds}</span>
              <span className="text-light-on-surface-variant">{occ.occupancyPercentage}%</span>
            </div>
            <ProgressBar value={occ.occupancyPercentage} />
          </div>
        )
      },
    },
    {
      key: 'createdAt',
      header: 'Created',
      sortable: true,
      sortValue: (d) => d.createdAt,
      render: (d) => <span className="text-xs text-light-on-surface-variant tabular-nums">{formatDate(d.createdAt, timeZone)}</span>,
    },
    {
      key: 'actions',
      header: 'Actions',
      align: 'right',
      render: (d) => (
        <div className="inline-flex items-center gap-1.5" onClick={(e) => e.stopPropagation()}>
          <Button variant="ghost" size="sm" onClick={() => setDetailDept(d)} leftIcon={<Eye className="w-3.5 h-3.5" />}>
            View
          </Button>
          <Button variant="outline" size="sm" onClick={() => openEdit(d)} leftIcon={<Pencil className="w-3.5 h-3.5" />}>
            Edit
          </Button>
          <Button variant="danger" size="sm" onClick={() => setDeleting(d)} aria-label={`Delete ${d.name}`}>
            <Trash2 className="w-3.5 h-3.5" />
          </Button>
        </div>
      ),
    },
  ]

  return (
    <>
      <PageHeader
        title="Department Management"
        subtitle="Manage clinical departments, monitor ward count, and track bed occupancy."
        badges={data ? <Badge tone="info">{data.departments.length} Departments</Badge> : undefined}
        actions={
          <>
            <Button variant="outline" size="sm" onClick={reload} leftIcon={<RefreshCw className="w-4 h-4" />}>
              Refresh
            </Button>
            <Button variant="primary" size="sm" onClick={openCreate} leftIcon={<Plus className="w-4 h-4" />}>
              New Department
            </Button>
          </>
        }
      />

      <div className="flex items-center gap-3">
        <SearchInput
          value={search}
          onChange={setSearch}
          placeholder="Search departments…"
          className="w-full sm:w-80"
        />
      </div>

      <DataTable
        columns={columns}
        rows={filtered}
        getRowKey={(d) => d.id}
        loading={loading}
        error={error}
        onRetry={reload}
        onRowClick={setDetailDept}
        emptyTitle="No departments found"
        emptyDescription="Create your first clinical department to begin organizing wards and beds."
      />

      <Modal
        open={formOpen}
        onClose={() => !saving && setFormOpen(false)}
        title={editing ? 'Edit Department' : 'Create Department'}
        footer={
          <>
            <Button variant="outline" onClick={() => setFormOpen(false)} disabled={saving}>
              Cancel
            </Button>
            <Button type="submit" form="dept-form" variant="primary" loading={saving}>
              {editing ? 'Save Changes' : 'Create Department'}
            </Button>
          </>
        }
      >
        <form id="dept-form" onSubmit={handleSave} className="flex flex-col gap-4">
          {formError && (
            <div role="alert" className="rounded-lg bg-light-error-container border border-light-error/30 p-3 text-xs text-light-on-error-container">
              {formError}
            </div>
          )}
          <FormField label="Department Name" htmlFor="dept-name" required hint="Unique name (2–100 characters)">
            <TextInput
              id="dept-name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Cardiology"
              maxLength={100}
            />
          </FormField>
          <FormField label="Description" htmlFor="dept-desc" hint="Optional (max 500 characters)">
            <TextAreaInput
              id="dept-desc"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Heart and vascular care unit"
              maxLength={500}
            />
          </FormField>
        </form>
      </Modal>

      <Modal
        open={!!detailDept}
        onClose={() => setDetailDept(null)}
        variant="drawer"
        title={detailDept?.name ?? 'Department Details'}
        subtitle={detailDept?.description ?? 'Clinical department'}
      >
        {detailDept && (
          <div className="flex flex-col gap-5">
            {(() => {
              const occ = occMap.get(detailDept.id)
              const deptWards = (data?.wards ?? []).filter((w) => w.departmentId === detailDept.id)
              return (
                <>
                  <div className="grid grid-cols-3 gap-3 text-center">
                    <div className="rounded-lg bg-soft-blue p-3">
                      <p className="text-[11px] text-deep-navy">Total Beds</p>
                      <p className="text-xl font-bold text-deep-navy tabular-nums">{occ?.totalBeds ?? 0}</p>
                    </div>
                    <div className="rounded-lg bg-success-container p-3">
                      <p className="text-[11px] text-on-success-container">Available</p>
                      <p className="text-xl font-bold text-on-success-container tabular-nums">{occ?.availableBeds ?? 0}</p>
                    </div>
                    <div className="rounded-lg bg-light-surface-container p-3">
                      <p className="text-[11px] text-deep-navy">Occupied</p>
                      <p className="text-xl font-bold text-deep-navy tabular-nums">{occ?.occupiedBeds ?? 0}</p>
                    </div>
                  </div>
                  <div>
                    <h3 className="text-sm font-semibold text-deep-navy mb-2">
                      Wards ({deptWards.length})
                    </h3>
                    {deptWards.length === 0 ? (
                      <p className="text-xs text-light-on-surface-variant">No wards assigned to this department.</p>
                    ) : (
                      <ul className="divide-y divide-light-outline-variant border border-light-outline-variant rounded-lg overflow-hidden">
                        {deptWards.map((w) => (
                          <li key={w.id} className="px-4 py-2.5 text-sm font-medium text-deep-navy bg-light-surface">
                            {w.name}
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                </>
              )
            })()}
          </div>
        )}
      </Modal>

      <ConfirmDialog
        open={!!deleting}
        title={`Delete "${deleting?.name ?? ''}"?`}
        description="Departments with existing wards or admissions cannot be deleted. This action cannot be undone."
        confirmLabel="Delete Department"
        destructive
        loading={deleteBusy}
        onCancel={() => setDeleting(null)}
        onConfirm={() => void handleDelete()}
      />
    </>
  )
}
