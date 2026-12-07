/**
 * Trạng thái học kỳ (F05a US-18, ADR 0018).
 */
export type TermStatus = 'OPEN' | 'SCORE_LOCKED' | 'CLOSED';

export interface ITerm {
  id: string;
  code: string;
  academicYear?: string;
  semester?: number;
  sortOrder?: number;
  status: TermStatus;
}

export type TermResponse = ITerm;

export interface IAcademicYearCreateRequest {
  academicYear: string;
}

export type AcademicYearCreateRequest = IAcademicYearCreateRequest;

export interface IAcademicYearGroup {
  academicYear: string;
  terms: ITerm[];
}

export type AcademicYearGroupResponse = IAcademicYearGroup;

export interface ITermStatusUpdateRequest {
  status: TermStatus;
  /** Lý do giải trình bắt buộc khi mở lại học kỳ đã khóa sổ điểm (SCORE_LOCKED -> OPEN) */
  reason?: string;
}
