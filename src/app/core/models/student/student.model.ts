export type StudentStatus = 'ACTIVE' | 'SUSPENDED' | 'GRADUATED' | 'DROPPED_OUT';

export interface StudentResponse {
  id: string;
  facultyId?: string | null;
  studentCode: string;
  fullName: string;
  cohort: string;
  programVersionId?: string | null;
  status: StudentStatus;
  createdAt: string | null;
  updatedAt: string | null;
}

export interface StudentFilter {
  search?: string;
  cohort?: string;
  status?: StudentStatus | null;
  facultyId?: string | null;
}

export interface StudentStatusUpdateRequest {
  status: StudentStatus;
}

export interface StudentBatchStatusUpdateRequest {
  studentIds: string[];
  status: StudentStatus;
}

export interface StudentBatchStatusUpdateResponse {
  requestedCount: number;
  updatedCount: number;
  status: StudentStatus;
  students: StudentResponse[];
}
