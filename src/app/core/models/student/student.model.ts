export type StudentStatus = 'ACTIVE' | 'SUSPENDED' | 'GRADUATED' | 'DROPPED_OUT';

export interface IStudent {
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

export interface IStudentFilter {
  search?: string;
  cohort?: string;
  status?: StudentStatus | null;
  facultyId?: string | null;
}

export interface IStudentStatusUpdateRequest {
  status: StudentStatus;
}

export interface IStudentBatchStatusUpdateRequest {
  studentIds: string[];
  status: StudentStatus;
}

export interface IStudentBatchStatusUpdateResponse {
  requestedCount: number;
  updatedCount: number;
  status: StudentStatus;
  students: IStudent[];
}
