/**
 * Trạng thái học kỳ (F05a US-18, ADR 0018).
 */
export type TermStatus = 'OPEN' | 'CLOSED';

export interface ITerm {
  id: string;
  code: string;
  academicYear?: string;
  semester?: number;
  sortOrder?: number;
  status: TermStatus;
}

export interface IAcademicYearCreateRequest {
  academicYear: string;
}

export interface IAcademicYearGroup {
  academicYear: string;
  terms: ITerm[];
}

export interface ITermStatusUpdateRequest {
  status: TermStatus;
  /** Lý do giải trình tùy chọn khi đổi trạng thái học kỳ (không còn bắt buộc khi mở lại). */
  reason?: string;
}
