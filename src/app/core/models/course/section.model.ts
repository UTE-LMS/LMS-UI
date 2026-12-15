import { IAssessment } from '@models/assessment/assessment.model';
import { IClo } from './clo.model';
import { ICourse } from './course.model';
import { ISyllabusChapter, SyllabusStatus } from './syllabus.model';
import { TermStatus } from './term.model';

/**
 * Lớp học phần, ghi danh và nhập danh sách lớp (F05a US-19, US-20).
 * Tên trường khớp DTO backend: SectionResponse, EnrollmentListResponse, EnrollmentImportResponse.
 */
export type SectionStatus = 'OPEN' | 'CLOSED' | 'LOCKED';

export type EnrollmentStatus = 'ENROLLED' | 'WITHDRAWN';

export interface ISectionLecturerSummary {
  id: string;
  username: string;
  fullName: string;
}

export interface ISection {
  id: string;
  code: string;
  courseId: string;
  courseCode?: string | null;
  courseName?: string | null;
  syllabusId: string;
  syllabusVersion?: string | null;
  syllabusStatus?: SyllabusStatus | null;
  termId: string;
  termCode?: string | null;
  /** Trạng thái học kỳ do backend enrich; dùng để chặn mở lớp/đổi danh sách ghi danh khi học kỳ đóng, không chặn nhập/sửa điểm. */
  termStatus?: TermStatus | null;
  lecturerIds: string[];
  lecturers?: ISectionLecturerSummary[];
  /**
   * Sĩ số (số ENROLLED), là mẫu số của tỷ lệ đạt, do backend tính lại sau mỗi lần nhập/rút/ghi danh lại.
   * Backend mặc định 0 cho lớp mới mở nên 0 và "chưa nhập danh sách" không phân biệt được ở đây; UI hiển thị
   * "-" cho cả null lẫn 0 (xem displayEnrolledCount) và chỉ phân biệt được ở màn chi tiết lớp.
   */
  enrolledCount?: number | null;
  status: SectionStatus;
}

/**
 * Payload GET /api/v1/sections/{id}/assessments-workspace (rào canAccessSection READ).
 * templates rỗng khi người gọi không có READ trên đề cương (hành vi server có chủ đích); course có thể null.
 */
export interface ISectionAssessmentsWorkspaceResponse {
  section: ISection;
  assessments: IAssessment[];
  templates: IAssessment[];
  chapters: ISyllabusChapter[];
  clos: IClo[];
  course: ICourse | null;
}

export interface ISectionRequest {
  code: string;
  courseId: string;
  syllabusId: string;
  termId: string;
  lecturerIds: string[];
}

export interface ISectionUpdateRequest {
  lecturerIds: string[];
}

export interface ISectionStatusUpdateRequest {
  status: SectionStatus;
  /** Bắt buộc khi mở lại lớp đang LOCKED (backend trả 422 nếu thiếu). */
  reason?: string;
}

export interface IEnrollment {
  id: string;
  sectionId: string;
  studentId: string;
  /** Mã số sinh viên (MSSV). */
  studentCode: string;
  /** Họ và tên sinh viên (có thể null nếu dữ liệu sinh viên mồ côi hoặc chưa có họ tên). */
  studentName?: string | null;
  cohort?: string | null;
  status: EnrollmentStatus;
  enrolledAt?: string | null;
  createdAt?: string | null;
  updatedAt?: string | null;
}

export interface IEnrollmentList {
  sectionId: string;
  /** Số ENROLLED: mẫu số của tỷ lệ đạt cấp lớp (do API đếm, UI không tự cộng). */
  enrolled: number;
  /** Số WITHDRAWN: không thuộc mẫu số nhưng vẫn giữ bản ghi. */
  withdrawn: number;
  enrollments: IEnrollment[];
  page: number;
  size: number;
  totalElements: number;
  totalPages: number;
  last: boolean;
}

/**
 * Một sinh viên đã được backend khử trùng theo studentId trên nhiều lớp
 * (GET /api/v1/sections/enrollments). studentCode null thì UI fallback về studentId.
 */
export interface IEnrollmentBatchItem {
  studentId: string;
  studentCode: string | null;
  studentName?: string | null;
  sectionIds: string[];
}

export interface IEnrollmentStatusUpdateRequest {
  status: EnrollmentStatus;
}

export interface IEnrollmentImportResult {
  sectionId: string;
  totalRows: number;
  newStudents: number;
  reusedStudents: number;
  sectionEnrolledCount: number;
  /** Tên cột trong tệp bị bỏ qua vì hệ thống không lưu (ví dụ họ tên, email). */
  ignoredColumns: string[];
}
