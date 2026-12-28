import type {
  Admission,
  AdmissionStats,
  Bed,
  BedAllocation,
  BedOccupancyStats,
  CreateAdmissionPayload,
  CreateBedAllocationPayload,
  CreateBedPayload,
  CreateDepartmentPayload,
  CreatePatientPayload,
  CreateWardPayload,
  DashboardOverview,
  DeleteResponse,
  Department,
  HospitalSettings,
  Patient,
  PendingAdmissionsResponse,
  UpdateAdmissionPayload,
  UpdateBedPayload,
  UpdateDepartmentPayload,
  UpdateHospitalSettingsPayload,
  UpdatePatientPayload,
  UpdateWardPayload,
  Ward,
  WardOccupancyStats,
} from '../types/api'
import { apiRequest } from './client'

export const dashboardApi = {
  getOverview: (signal?: AbortSignal) =>
    apiRequest<DashboardOverview>('/dashboard/overview', { signal }),
  getBedOccupancy: (signal?: AbortSignal) =>
    apiRequest<BedOccupancyStats>('/dashboard/bed-occupancy', { signal }),
  getAdmissionStats: (signal?: AbortSignal) =>
    apiRequest<AdmissionStats>('/dashboard/admission-stats', { signal }),
  getWardOccupancy: (signal?: AbortSignal) =>
    apiRequest<WardOccupancyStats>('/dashboard/ward-occupancy', { signal }),
  getPendingAdmissions: (params?: { limit?: number; offset?: number }, signal?: AbortSignal) => {
    const query = new URLSearchParams()
    if (params?.limit !== undefined) query.set('limit', String(params.limit))
    if (params?.offset !== undefined) query.set('offset', String(params.offset))
    const qs = query.toString()
    return apiRequest<PendingAdmissionsResponse>(
      `/dashboard/pending-admissions${qs ? `?${qs}` : ''}`,
      { signal },
    )
  },
}

export const patientsApi = {
  list: (signal?: AbortSignal) => apiRequest<Patient[]>('/patients', { signal }),
  getById: (id: string, signal?: AbortSignal) => apiRequest<Patient>(`/patients/${id}`, { signal }),
  create: (payload: CreatePatientPayload) =>
    apiRequest<Patient>('/patients', { method: 'POST', body: payload }),
  update: (id: string, payload: UpdatePatientPayload) =>
    apiRequest<Patient>(`/patients/${id}`, { method: 'PATCH', body: payload }),
}

export const departmentsApi = {
  list: (signal?: AbortSignal) => apiRequest<Department[]>('/departments', { signal }),
  getById: (id: string, signal?: AbortSignal) =>
    apiRequest<Department>(`/departments/${id}`, { signal }),
  create: (payload: CreateDepartmentPayload) =>
    apiRequest<Department>('/departments', { method: 'POST', body: payload }),
  update: (id: string, payload: UpdateDepartmentPayload) =>
    apiRequest<Department>(`/departments/${id}`, { method: 'PATCH', body: payload }),
  remove: (id: string) => apiRequest<DeleteResponse>(`/departments/${id}`, { method: 'DELETE' }),
}

export const wardsApi = {
  list: (signal?: AbortSignal) => apiRequest<Ward[]>('/wards', { signal }),
  getById: (id: string, signal?: AbortSignal) => apiRequest<Ward>(`/wards/${id}`, { signal }),
  create: (payload: CreateWardPayload) =>
    apiRequest<Ward>('/wards', { method: 'POST', body: payload }),
  update: (id: string, payload: UpdateWardPayload) =>
    apiRequest<Ward>(`/wards/${id}`, { method: 'PATCH', body: payload }),
  remove: (id: string) => apiRequest<DeleteResponse>(`/wards/${id}`, { method: 'DELETE' }),
}

export const bedsApi = {
  list: (signal?: AbortSignal) => apiRequest<Bed[]>('/beds', { signal }),
  getById: (id: string, signal?: AbortSignal) => apiRequest<Bed>(`/beds/${id}`, { signal }),
  create: (payload: CreateBedPayload) => apiRequest<Bed>('/beds', { method: 'POST', body: payload }),
  update: (id: string, payload: UpdateBedPayload) =>
    apiRequest<Bed>(`/beds/${id}`, { method: 'PATCH', body: payload }),
  remove: (id: string) => apiRequest<DeleteResponse>(`/beds/${id}`, { method: 'DELETE' }),
}

export const admissionsApi = {
  list: (signal?: AbortSignal) => apiRequest<Admission[]>('/admissions', { signal }),
  getById: (id: string, signal?: AbortSignal) =>
    apiRequest<Admission>(`/admissions/${id}`, { signal }),
  create: (payload: CreateAdmissionPayload) =>
    apiRequest<Admission>('/admissions', { method: 'POST', body: payload }),
  update: (id: string, payload: UpdateAdmissionPayload) =>
    apiRequest<Admission>(`/admissions/${id}`, { method: 'PATCH', body: payload }),
}

export const bedAllocationsApi = {
  list: (signal?: AbortSignal) => apiRequest<BedAllocation[]>('/bed-allocations', { signal }),
  getById: (id: string, signal?: AbortSignal) =>
    apiRequest<BedAllocation>(`/bed-allocations/${id}`, { signal }),
  allocate: (payload: CreateBedAllocationPayload) =>
    apiRequest<BedAllocation>('/bed-allocations', { method: 'POST', body: payload }),
  release: (id: string) =>
    apiRequest<BedAllocation>(`/bed-allocations/${id}/release`, { method: 'PATCH' }),
}

export const hospitalSettingsApi = {
  get: (signal?: AbortSignal) => apiRequest<HospitalSettings>('/hospital-settings', { signal }),
  update: (payload: UpdateHospitalSettingsPayload) =>
    apiRequest<HospitalSettings>('/hospital-settings', { method: 'PATCH', body: payload }),
}
