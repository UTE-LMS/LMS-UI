import { IStatusDisplay } from '@models/common/status-display.model';
import { CourseCategory } from '@models/course/course.model';
import { EnrollmentStatus, SectionStatus } from '@models/course/section.model';
import { SyllabusStatus } from '@models/course/syllabus.model';
import { TermStatus } from '@models/course/term.model';
import { CalculationStatus } from '@models/measurement/measurement.model';
import { ProgramVersionStatus } from '@models/program/program-version.model';
import { StudentStatus } from '@models/student/student.model';
import { UserStatus } from '@models/user/user.model';

/**
 * Nhãn trạng thái học kỳ, lớp học phần, ghi danh và đề cương, đặt một chỗ (rule 02: mỗi trạng thái có CHỮ,
 * biểu tượng và kiểu viền riêng, màu chỉ là tín hiệu thứ tư). Giá trị enum khớp backend (F05a).
 */
export const TERM_STATUS_DISPLAY: Record<TermStatus, IStatusDisplay> = {
  OPEN: {
    label: 'Đang mở',
    description: 'Học kỳ đang mở: được mở lớp, đổi danh sách ghi danh và nhập điểm.',
    icon: 'fa-lock-open',
    tone: 'success',
    lineStyle: 'solid',
  },
  SCORE_LOCKED: {
    label: 'Đã khóa sổ điểm',
    description: 'Không nhập mới và không sửa điểm của các lớp trong học kỳ; danh sách ghi danh cũng bị đóng băng.',
    icon: 'fa-lock',
    tone: 'warning',
    lineStyle: 'dashed',
  },
  CLOSED: {
    label: 'Đã đóng',
    description: 'Học kỳ đã đóng hẳn, chỉ để tra cứu.',
    icon: 'fa-box-archive',
    tone: 'neutral',
    lineStyle: 'solid',
  },
};

export const SECTION_STATUS_DISPLAY: Record<SectionStatus, IStatusDisplay> = {
  OPEN: {
    label: 'Đang mở',
    description: 'Lớp đang mở: được nhập danh sách, rút hoặc ghi danh lại sinh viên.',
    icon: 'fa-lock-open',
    tone: 'success',
    lineStyle: 'solid',
  },
  CLOSED: {
    label: 'Đã đóng',
    description: 'Lớp đã đóng: danh sách ghi danh (mẫu số của tỷ lệ đạt) bị đóng băng.',
    icon: 'fa-door-closed',
    tone: 'neutral',
    lineStyle: 'solid',
  },
  LOCKED: {
    label: 'Đã khóa sổ điểm',
    description: 'Lớp đã khóa sổ điểm: không nhập hay sửa điểm; mở lại phải nêu lý do giải trình.',
    icon: 'fa-lock',
    tone: 'warning',
    lineStyle: 'dashed',
  },
};

export const ENROLLMENT_STATUS_DISPLAY: Record<EnrollmentStatus, IStatusDisplay> = {
  ENROLLED: {
    label: 'Đang học',
    description: 'Thuộc mẫu số của tỷ lệ đạt cấp lớp.',
    icon: 'fa-user-check',
    tone: 'success',
    lineStyle: 'solid',
  },
  WITHDRAWN: {
    label: 'Đã rút',
    description: 'Đã rút khỏi lớp: giữ bản ghi để truy vết, không thuộc mẫu số.',
    icon: 'fa-user-minus',
    tone: 'neutral',
    lineStyle: 'dashed',
  },
};

export const SYLLABUS_STATUS_DISPLAY: Record<SyllabusStatus, IStatusDisplay> = {
  CONFIRMED: {
    label: 'Đã duyệt',
    description: 'Đề cương đã được Trưởng bộ môn duyệt.',
    icon: 'fa-circle-check',
    tone: 'success',
    lineStyle: 'solid',
  },
  ARCHIVED: {
    label: 'Lưu trữ',
    description: 'Đề cương đã lưu trữ.',
    icon: 'fa-box-archive',
    tone: 'neutral',
    lineStyle: 'solid',
  },
};

export const STUDENT_STATUS_DISPLAY: Record<StudentStatus, IStatusDisplay> = {
  ACTIVE: {
    label: 'Đang học',
    description: 'Sinh viên đang theo học, đủ điều kiện ghi danh vào lớp học phần.',
    icon: 'fa-user-check',
    tone: 'success',
    lineStyle: 'solid',
  },
  SUSPENDED: {
    label: 'Tạm dừng / Bảo lưu',
    description: 'Sinh viên đang tạm dừng hoặc bảo lưu, không thể ghi danh mới.',
    icon: 'fa-pause-circle',
    tone: 'warning',
    lineStyle: 'dashed',
  },
  GRADUATED: {
    label: 'Đã tốt nghiệp',
    description: 'Sinh viên đã tốt nghiệp, không thể ghi danh mới.',
    icon: 'fa-graduation-cap',
    tone: 'info',
    lineStyle: 'solid',
  },
  DROPPED_OUT: {
    label: 'Thôi học',
    description: 'Sinh viên đã thôi học, không thể ghi danh mới.',
    icon: 'fa-user-xmark',
    tone: 'danger',
    lineStyle: 'dotted',
  },
};

export const STUDENT_STATUS_OPTIONS: readonly { value: StudentStatus; label: string; }[] = [
  { value: 'ACTIVE', label: STUDENT_STATUS_DISPLAY.ACTIVE.label },
  { value: 'SUSPENDED', label: STUDENT_STATUS_DISPLAY.SUSPENDED.label },
  { value: 'GRADUATED', label: STUDENT_STATUS_DISPLAY.GRADUATED.label },
  { value: 'DROPPED_OUT', label: STUDENT_STATUS_DISPLAY.DROPPED_OUT.label },
];

/** Tham số truy vấn mở thẳng tab "Học kỳ" của màn Học phần & Học kỳ (F03/F05a dùng chung một màn hình học kỳ). */
export const ACADEMIC_TERMS_TAB_QUERY = { tab: 'terms' } as const;

export const PROGRAM_VERSION_STATUS_DISPLAY: Record<ProgramVersionStatus, IStatusDisplay> = {
  ACTIVE: {
    label: 'Đang áp dụng',
    description: 'Phiên bản CTĐT đang áp dụng cho công bố và đo lường.',
    icon: 'fa-circle-check',
    tone: 'success',
    lineStyle: 'solid',
  },
  ARCHIVED: {
    label: 'Đã lưu trữ',
    description: 'Phiên bản CTĐT đã lưu trữ, chỉ phục vụ tra cứu.',
    icon: 'fa-box-archive',
    tone: 'neutral',
    lineStyle: 'solid',
  },
};

export const CALCULATION_RUN_STATUS_DISPLAY: Record<CalculationStatus, IStatusDisplay> = {
  PENDING: {
    label: 'Đang chờ',
    description: 'Lượt tính toán đang xếp hàng chờ xử lý.',
    icon: 'fa-clock',
    tone: 'neutral',
    lineStyle: 'dashed',
  },
  PROCESSING: {
    label: 'Đang tính',
    description: 'Hệ thống đang tổng hợp kết quả đo lường.',
    icon: 'fa-spinner',
    tone: 'info',
    lineStyle: 'dashed',
  },
  SUCCESS: {
    label: 'Hoàn tất',
    description: 'Lượt tính đã hoàn tất và sẵn sàng xem kết quả.',
    icon: 'fa-circle-check',
    tone: 'success',
    lineStyle: 'solid',
  },
  FAILED: {
    label: 'Thất bại',
    description: 'Lượt tính gặp lỗi và chưa có kết quả tổng hợp.',
    icon: 'fa-circle-exclamation',
    tone: 'danger',
    lineStyle: 'dotted',
  },
};

export const USER_STATUS_DISPLAY: Record<UserStatus, IStatusDisplay> = {
  ACTIVE: {
    label: 'Hoạt động',
    description: 'Tài khoản đang hoạt động và được phép đăng nhập.',
    icon: 'fa-user-check',
    tone: 'success',
    lineStyle: 'solid',
  },
  LOCKED: {
    label: 'Bị khóa',
    description: 'Tài khoản đã bị khóa, không thể đăng nhập.',
    icon: 'fa-user-lock',
    tone: 'danger',
    lineStyle: 'dotted',
  },
};

export const FACULTY_STATUS_DISPLAY: Record<'ACTIVE' | 'INACTIVE', IStatusDisplay> = {
  ACTIVE: {
    label: 'Hoạt động',
    description: 'Khoa đang hoạt động.',
    icon: 'fa-circle-check',
    tone: 'success',
    lineStyle: 'solid',
  },
  INACTIVE: {
    label: 'Vô hiệu hóa',
    description: 'Khoa đã tạm ngừng hoạt động.',
    icon: 'fa-ban',
    tone: 'neutral',
    lineStyle: 'dashed',
  },
};

export const STALE_BADGE_DISPLAY: IStatusDisplay = {
  label: 'Dữ liệu đã cũ',
  description: 'Điểm hoặc cấu trúc đã thay đổi sau lần tính này; cần tính lại để cập nhật.',
  icon: 'fa-triangle-exclamation',
  tone: 'warning',
  lineStyle: 'dashed',
};

export const COURSE_CATEGORY_LABELS: Record<CourseCategory, string> = {
  FOUNDATION: 'Đại cương',
  MAJOR_FOUNDATION: 'Cơ sở ngành',
  SPECIALIZED: 'Chuyên ngành',
  CAPSTONE_PROJECT: 'Đồ án / Thực tập',
  THESIS: 'Khóa luận TN',
};

export const COURSE_CATEGORY_OPTIONS: readonly { value: CourseCategory; label: string; }[] = [
  { value: 'FOUNDATION', label: 'Đại cương' },
  { value: 'MAJOR_FOUNDATION', label: 'Cơ sở ngành' },
  { value: 'SPECIALIZED', label: 'Chuyên ngành' },
  { value: 'CAPSTONE_PROJECT', label: 'Đồ án / Thực tập' },
  { value: 'THESIS', label: 'Khóa luận tốt nghiệp' },
];

export const COURSE_CATEGORY_OPTIONS_WITH_CODE: readonly { value: CourseCategory; label: string; }[] =
  COURSE_CATEGORY_OPTIONS.map(opt => ({ value: opt.value, label: `${opt.label} (${opt.value})` }));

export const PLO_CATEGORY_LABELS: Record<'GENERAL' | 'SPECIALIZED', string> = {
  GENERAL: 'Kiến thức chung',
  SPECIALIZED: 'Chuyên ngành',
};

export const PUBLIC_PLO_CATEGORY_LABELS: Record<'GENERAL' | 'SPECIALIZED', string> = {
  GENERAL: 'Đại cương',
  SPECIALIZED: 'Chuyên ngành',
};

export function getCourseCategoryLabel(category?: string | null): string {
  if (!category) {
    return '—';
  }
  return (COURSE_CATEGORY_LABELS as Record<string, string>)[category] ?? category;
}
