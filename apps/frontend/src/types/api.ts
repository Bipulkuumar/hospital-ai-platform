export const Gender = {
  MALE: 'MALE',
  FEMALE: 'FEMALE',
  OTHER: 'OTHER',
  NOT_SPECIFIED: 'NOT_SPECIFIED',
} as const
export type Gender = (typeof Gender)[keyof typeof Gender]

export const BedStatus = {
  AVAILABLE: 'AVAILABLE',
  OCCUPIED: 'OCCUPIED',
  CLEANING: 'CLEANING',
  MAINTENANCE: 'MAINTENANCE',
  BLOCKED: 'BLOCKED',
} as const
export type BedStatus = (typeof BedStatus)[keyof typeof BedStatus]

export const AdmissionType = {
  EMERGENCY: 'EMERGENCY',
  ELECTIVE: 'ELECTIVE',
  TRANSFER: 'TRANSFER',
} as const
export type AdmissionType = (typeof AdmissionType)[keyof typeof AdmissionType]

export const AdmissionStatus = {
  REQUESTED: 'REQUESTED',
  CONFIRMED: 'CONFIRMED',
  ADMITTED: 'ADMITTED',
  DISCHARGED: 'DISCHARGED',
  CANCELLED: 'CANCELLED',
} as const
export type AdmissionStatus = (typeof AdmissionStatus)[keyof typeof AdmissionStatus]

export const AllocationStatus = {
  ACTIVE: 'ACTIVE',
  RELEASED: 'RELEASED',
  CANCELLED: 'CANCELLED',
} as const
export type AllocationStatus = (typeof AllocationStatus)[keyof typeof AllocationStatus]

export type PendingAdmissionCategory =
  | 'REQUESTED_AWAITING_CONFIRMATION'
  | 'CONFIRMED_AWAITING_BED'
  | 'ADMITTED_AWAITING_BED'

export const ALLOWED_ADMISSION_TRANSITIONS: Record<AdmissionStatus, readonly AdmissionStatus[]> = {
  REQUESTED: ['CONFIRMED', 'ADMITTED', 'CANCELLED'],
  CONFIRMED: ['ADMITTED', 'CANCELLED'],
  ADMITTED: ['DISCHARGED'],
  DISCHARGED: [],
  CANCELLED: [],
}

export interface ApiErrorBody {
  statusCode: number
  message: string | string[]
  error: string
}

export interface DeleteResponse {
  message: string
  id: string
}

export interface Patient {
  id: string
  patientNumber: string
  firstName: string
  lastName: string | null
  dateOfBirth: string | null
  gender: Gender
  phone: string | null
  createdAt: string
  updatedAt: string
}

export interface CreatePatientPayload {
  patientNumber: string
  firstName: string
  lastName?: string
  dateOfBirth?: string
  gender?: Gender
  phone?: string
}

export interface UpdatePatientPayload {
  patientNumber?: string
  firstName?: string
  lastName?: string | null
  dateOfBirth?: string | null
  gender?: Gender
  phone?: string | null
}

export interface Department {
  id: string
  name: string
  description: string | null
  createdAt: string
}

export interface CreateDepartmentPayload {
  name: string
  description?: string
}

export interface UpdateDepartmentPayload {
  name?: string
  description?: string | null
}

export interface Ward {
  id: string
  name: string
  departmentId: string
  createdAt: string
}

export interface CreateWardPayload {
  name: string
  departmentId: string
}

export interface UpdateWardPayload {
  name?: string
  departmentId?: string
}

export interface Bed {
  id: string
  bedNumber: string
  bedType: string
  status: BedStatus
  wardId: string
  createdAt: string
  updatedAt: string
}

export interface CreateBedPayload {
  bedNumber: string
  bedType: string
  wardId: string
  status?: BedStatus
}

export interface UpdateBedPayload {
  bedNumber?: string
  bedType?: string
  wardId?: string
  status?: BedStatus
}

export interface Admission {
  id: string
  patientId: string
  departmentId: string
  admissionDate: string
  admissionType: AdmissionType
  status: AdmissionStatus
  dischargeDate: string | null
  createdAt: string
  updatedAt: string
}

export interface CreateAdmissionPayload {
  patientId: string
  departmentId: string
  admissionType: AdmissionType
  admissionDate?: string
}

export interface UpdateAdmissionPayload {
  departmentId?: string
  admissionDate?: string
  admissionType?: AdmissionType
  status?: AdmissionStatus
  dischargeDate?: string
}

export interface BedAllocation {
  id: string
  admissionId: string
  bedId: string
  allocatedAt: string
  releasedAt: string | null
  status: AllocationStatus
  createdAt: string
}

export interface CreateBedAllocationPayload {
  admissionId: string
  bedId: string
}

export interface HospitalSettings {
  id: string
  singletonKey: number
  hospitalName: string
  address: string | null
  contactNumber: string | null
  email: string | null
  timeZone: string
  createdAt: string
  updatedAt: string
}

export interface UpdateHospitalSettingsPayload {
  hospitalName?: string
  address?: string | null
  contactNumber?: string | null
  email?: string | null
  timeZone?: string
}

export interface DashboardOverview {
  totalPatients: number
  totalDepartments: number
  totalWards: number
  totalBeds: number
  availableBeds: number
  occupiedBeds: number
  cleaningBeds: number
  maintenanceBeds: number
  blockedBeds: number
  totalAdmissions: number
  requestedAdmissions: number
  confirmedAdmissions: number
  currentlyAdmittedPatients: number
  dischargedAdmissions: number
  cancelledAdmissions: number
  activeBedAllocations: number
  admissionsAwaitingBed: number
}

export interface DepartmentBedOccupancy {
  departmentId: string
  departmentName: string
  totalBeds: number
  occupiedBeds: number
  availableBeds: number
  cleaningBeds: number
  maintenanceBeds: number
  blockedBeds: number
  occupancyPercentage: number
}

export interface BedOccupancyStats {
  totalBeds: number
  occupiedBeds: number
  availableBeds: number
  occupancyPercentage: number
  byDepartment: DepartmentBedOccupancy[]
}

export interface WardBedOccupancy {
  wardId: string
  wardName: string
  departmentId: string
  departmentName: string
  totalBeds: number
  availableBeds: number
  occupiedBeds: number
  cleaningBeds: number
  maintenanceBeds: number
  blockedBeds: number
  occupancyPercentage: number
}

export interface WardOccupancyStats {
  totalWards: number
  byWard: WardBedOccupancy[]
}

export interface AdmissionStats {
  totalAdmissions: number
  byStatus: Record<AdmissionStatus, number>
  byType: Record<AdmissionType, number>
}

export interface PendingAdmissionCategoryCounts {
  requestedAwaitingConfirmation: number
  confirmedAwaitingBed: number
  admittedAwaitingBed: number
}

export interface PendingAdmissionItem {
  admissionId: string
  admissionDate: string
  admissionType: AdmissionType
  admissionStatus: AdmissionStatus
  queueCategory: PendingAdmissionCategory
  patientId: string
  patientNumber: string
  patientName: string
  departmentId: string
  departmentName: string
}

export interface PendingAdmissionsResponse {
  total: number
  limit: number
  offset: number
  countsByCategory: PendingAdmissionCategoryCounts
  items: PendingAdmissionItem[]
}
