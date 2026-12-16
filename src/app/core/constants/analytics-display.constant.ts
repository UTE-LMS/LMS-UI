import { AuditAction } from '@models/common/audit-log.model';
import { AnalyticsDimension } from '@models/measurement/analytics.model';
import {
  CalculationScope,
  CalculationStatus,
  ReportType,
  ResultInputSourceType,
  ResultLevel,
  ResultStatus,
} from '@models/measurement/measurement.model';

/** Nhãn và mô tả 4 chiều phân tích. Mô tả bám chú thích của enum AnalyticsDimension. */
export const ANALYTICS_DIMENSION_DISPLAY: Record<AnalyticsDimension, { label: string; hint: string; }> = {
  TIME_TERM: { label: 'Theo học kỳ', hint: 'Xu hướng của cùng học phần qua các học kỳ.' },
  COURSE_SECTIONS: { label: 'So sánh các lớp', hint: 'Các lớp của một học phần đặt cạnh nhau.' },
  COURSE_LECTURER: { label: 'Theo giảng viên', hint: 'Cùng học phần, khác giảng viên phụ trách.' },
  STUDENT: { label: 'Theo sinh viên', hint: 'Kết quả chi tiết của từng sinh viên (mã thay thế).' },
};

/** Cấp kết quả hợp lệ theo từng chiều phân tích. */
export const ANALYTICS_DIMENSION_LEVELS: Record<AnalyticsDimension, readonly ResultLevel[]> = {
  TIME_TERM: ['PLO', 'PI', 'CLO'],
  COURSE_SECTIONS: ['CLO'],
  COURSE_LECTURER: ['CLO'],
  STUDENT: ['PLO', 'PI', 'CLO'],
};

export interface AnalyticsLevelScopeContext {
  hasProgramVersion?: boolean;
  hasCourseOrSection?: boolean;
}

const LECTURER_ALLOWED_LEVELS: ReadonlySet<ResultLevel> = new Set(['CLO']);

/** Trả về danh sách cấp kết quả hợp lý cho chiều, phạm vi quyền và ngữ cảnh lọc hiện tại. */
export function allowedLevelsForAnalytics(
  dimension: AnalyticsDimension,
  canAnalyzeProgramScope: boolean,
  scope?: AnalyticsLevelScopeContext,
): readonly ResultLevel[] {
  let base: readonly ResultLevel[];
  if (canAnalyzeProgramScope && (dimension === 'TIME_TERM' || dimension === 'STUDENT')) {
    if (scope?.hasCourseOrSection) {
      base = ['CLO'];
    } else if (scope?.hasProgramVersion) {
      base = ['PLO', 'PI'];
    } else {
      base = ANALYTICS_DIMENSION_LEVELS[dimension];
    }
  } else {
    base = ANALYTICS_DIMENSION_LEVELS[dimension];
  }
  if (canAnalyzeProgramScope) {
    return base;
  }
  return base.filter(level => LECTURER_ALLOWED_LEVELS.has(level));
}

export const RESULT_LEVEL_LABEL: Record<ResultLevel, string> = {
  PLO: 'PLO',
  PI: 'PI',
  CLO: 'CLO',
};

export const CALCULATION_SCOPE_LABEL: Record<CalculationScope, string> = {
  SECTION: 'Lớp học phần',
  COHORT: 'Khóa tuyển sinh',
  PROGRAM: 'Toàn CTĐT',
};

export const CALCULATION_STATUS_LABEL: Record<CalculationStatus, string> = {
  PENDING: 'Đang chờ',
  PROCESSING: 'Đang xử lý',
  SUCCESS: 'Hoàn tất',
  FAILED: 'Thất bại',
};

export const RESULT_STATUS_LABEL: Record<ResultStatus, string> = {
  COMPUTED: 'Đã tính',
  INSUFFICIENT_DATA: 'Thiếu dữ liệu',
  NOT_APPLICABLE: 'Không áp dụng',
};

export const REPORT_TYPE_LABEL: Record<ReportType, string> = {
  SECTION_CLO: 'CLO theo lớp học phần',
  COURSE_PI: 'PI theo học phần/khóa',
  PROGRAM_PLO: 'PLO theo CTĐT',
};

export const TRACE_SOURCE_LABEL: Record<ResultInputSourceType, string> = {
  SCORE: 'Điểm bài đánh giá',
  STUDENT_RESULT: 'Kết quả sinh viên',
  ASSESSMENT_CLO_RESULT: 'Kết quả CLO theo bài',
};

export const AUDIT_ENTITY_LABEL: Record<string, string> = {
  users: 'Người dùng',
  faculties: 'Khoa',
  programs: 'Chương trình đào tạo',
  program_versions: 'Phiên bản CTĐT',
  plos: 'Chuẩn đầu ra (PLO)',
  pis: 'Chỉ số PI',
  courses: 'Học phần',
  syllabi: 'Đề cương',
  clos: 'Chuẩn đầu ra môn học (CLO)',
  clo_pi_links: 'Liên kết CLO-PI',
  terms: 'Học kỳ',
  sections: 'Lớp học phần',
  enrollments: 'Ghi danh',
  assessments: 'Bài đánh giá',
  scores: 'Điểm số',
  import_batches: 'Lô nhập điểm',
  calculation_runs: 'Lượt đo lường',
};

export const AUDIT_ACTION_LABEL: Record<AuditAction, string> = {
  LOGIN: 'Đăng nhập',
  CREATE: 'Tạo mới',
  UPDATE: 'Cập nhật',
  DELETE: 'Xóa',
  STATUS_CHANGE: 'Đổi trạng thái',
  IMPORT: 'Import dữ liệu',
  SCORE_UPDATE: 'Sửa điểm',
  IMPORT_CONFIRM: 'Xác nhận nhập tệp',
  ASSESSMENT_LOCK: 'Khóa ma trận bài',
  ASSESSMENT_UNLOCK: 'Mở khóa ma trận bài',
  RUN_CALCULATION: 'Chạy tính kết quả',
};
