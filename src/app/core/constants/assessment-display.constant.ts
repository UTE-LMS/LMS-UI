import {
  AssessmentPhase, AssessmentStatus, AssessmentType,
} from '@models/assessment/assessment.model';
import { ImportBatchStatus, ReimportPolicy } from '@models/assessment/score-import.model';
import { IStatusDisplay } from '@models/common/status-display.model';

/**
 * Nhãn hiển thị cho bài đánh giá (ADR 0014, Schema v0.7).
 * Giá trị enum khớp backend (F04). Luồng: Nháp (DRAFT) -> Đã khóa (LOCKED) -> Đã nhập điểm (SCORE_ENTERED).
 */
export const ASSESSMENT_STATUS_DISPLAY: Record<AssessmentStatus, IStatusDisplay> = {
  DRAFT: {
    label: 'Bản nháp',
    description: 'Đang soạn thảo câu hỏi, điểm tối đa và trọng số CLO.',
    icon: 'fa-pen-ruler',
    tone: 'neutral',
    lineStyle: 'dashed',
  },
  LOCKED: {
    label: 'Đã khóa ma trận',
    description: 'Ma trận câu hỏi đã khóa; sẵn sàng nhập điểm. Có thể mở lại nếu chưa nhập điểm.',
    icon: 'fa-lock',
    tone: 'success',
    lineStyle: 'solid',
  },
  SCORE_ENTERED: {
    label: 'Đã nhập điểm',
    description: 'Đã có điểm sinh viên trong hệ thống; ma trận được khóa cố định.',
    icon: 'fa-table-cells',
    tone: 'info',
    lineStyle: 'solid',
  },
};

export const ASSESSMENT_TYPE_LABEL: Record<AssessmentType, string> = {
  QUIZ: 'Kiểm tra nhanh',
  PRACTICAL: 'Thực hành',
  PROJECT: 'Đồ án / dự án',
  MIDTERM: 'Giữa kỳ',
  FINAL: 'Cuối kỳ',
  OTHER: 'Khác',
};

export const ASSESSMENT_PHASE_LABEL: Record<AssessmentPhase, string> = {
  FORMATIVE: 'Quá trình',
  MIDTERM: 'Giữa kỳ',
  SUMMATIVE: 'Tổng kết',
};

export interface ISelectOption<T extends string | number> {
  value: T;
  label: string;
}

/** Tên mức Bloom (1-6). Phân loại mức tư duy. */
export const BLOOM_LEVEL_OPTIONS: readonly ISelectOption<number>[] = [
  { value: 1, label: '1 · Nhớ' },
  { value: 2, label: '2 · Hiểu' },
  { value: 3, label: '3 · Vận dụng' },
  { value: 4, label: '4 · Phân tích' },
  { value: 5, label: '5 · Đánh giá' },
  { value: 6, label: '6 · Sáng tạo' },
];

export function bloomLabel(level: number): string {
  return BLOOM_LEVEL_OPTIONS.find(o => o.value === level)?.label ?? `${level}`;
}

/**
 * Trạng thái lần nhập điểm (ImportBatchStatus). Quy tắc lấy từ ImportBatchServiceImpl:
 * chỉ VALIDATED mới lưu được; CONFIRMED chỉ gỡ được có điều kiện (ADR 0027); ROLLED_BACK là trạng thái cuối.
 */
export const IMPORT_BATCH_STATUS_DISPLAY: Record<ImportBatchStatus, IStatusDisplay> = {
  UPLOADED: {
    label: 'Đã tải lên',
    description: 'Tệp đã tải lên, chưa kiểm tra. Chưa có điểm nào được ghi.',
    icon: 'fa-cloud-arrow-up',
    tone: 'neutral',
    lineStyle: 'dashed',
  },
  VALIDATED: {
    label: 'Hợp lệ, chờ lưu',
    description: 'Tệp không có lỗi. Bấm Lưu để ghi điểm vào hệ thống.',
    icon: 'fa-circle-check',
    tone: 'info',
    lineStyle: 'solid',
  },
  HAS_ERRORS: {
    label: 'Có lỗi, chưa lưu',
    description: 'Tệp còn dòng lỗi nên không lưu được, kể cả các dòng hợp lệ. Sửa tệp rồi nhập lại.',
    icon: 'fa-triangle-exclamation',
    tone: 'danger',
    lineStyle: 'solid',
  },
  CONFIRMED: {
    label: 'Đã lưu',
    description: 'Điểm đã được ghi. Muốn đổi điểm thì nhập tệp mới với chính sách ghi đè; nhập nhầm tệp thì gỡ lần nhập.',
    icon: 'fa-lock',
    tone: 'success',
    lineStyle: 'solid',
  },
  ROLLED_BACK: {
    label: 'Đã hủy',
    description: 'Lần nhập đã bị hủy hoặc gỡ; hệ thống không còn điểm nào của lần nhập này.',
    icon: 'fa-ban',
    tone: 'neutral',
    lineStyle: 'dotted',
  },
};

export const REIMPORT_POLICY_DISPLAY: Record<ReimportPolicy, IStatusDisplay> = {
  REJECT_ON_CONFLICT: {
    label: 'Nhập mới',
    description: 'Từ chối nếu sinh viên đã có điểm ở bài đánh giá này.',
    icon: 'fa-file-circle-plus',
    tone: 'info',
    lineStyle: 'solid',
  },
  OVERWRITE: {
    label: 'Ghi đè / sửa điểm',
    description: 'Cập nhật điểm cũ, ghi nhật ký kiểm toán SCORE_UPDATE và đánh dấu kết quả đo lường trước đó là dữ liệu cũ.',
    icon: 'fa-pen-to-square',
    tone: 'warning',
    lineStyle: 'solid',
  },
  UPDATE_BLANK_ONLY: {
    label: 'Chỉ điền ô trống (cũ)',
    description: 'Chính sách cũ từ các lô nhập điểm trước đây.',
    icon: 'fa-eraser',
    tone: 'neutral',
    lineStyle: 'dashed',
  },
};

export function toOptions<T extends string>(labels: Readonly<Record<T, string>>): ISelectOption<T>[] {
  return (Object.keys(labels) as T[]).map(value => ({ value, label: labels[value] }));
}
