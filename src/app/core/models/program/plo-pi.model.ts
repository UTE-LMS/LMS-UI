export type PloCategory = 'GENERAL' | 'SPECIALIZED' | 'UNSPECIFIED';

export interface IPlo {
  id: string;
  programVersionId: string;
  code: string;
  category?: PloCategory;
  contentOriginal?: string;
  contentSummary?: string;
  capabilityLevelRaw?: number;
  passThreshold?: number;
  reviewNote?: string;
}

export interface IPloRequest {
  code: string;
  category?: PloCategory;
  contentOriginal?: string;
  contentSummary?: string;
  capabilityLevelRaw?: number;
  passThreshold?: number;
  reviewNote?: string;
}

export interface IPiCourseSummary {
  id: string;
  code: string;
  name: string;
}

export interface IPi {
  id: string;
  programVersionId: string;
  ploId: string;
  /** Mã PLO cha do backend enrich (có thể thiếu ở backend cũ). */
  ploCode?: string | null;
  /** Danh sách ID học phần gắn với PI (từ pis.courseIds). */
  courseIds?: string[] | null;
  /** Thông tin tóm tắt các học phần gắn với PI (id, code, name). */
  courses?: IPiCourseSummary[] | null;
  code: string;
  nameOriginalTerm?: string;
  contentOriginal?: string;
  contentShort?: string;
  capabilityLevelRaw?: number;
  weight?: number;
  passThreshold?: number;
  reviewNote?: string;
}

export interface IPiRequest {
  ploId: string;
  code: string;
  nameOriginalTerm?: string;
  contentOriginal?: string;
  contentShort?: string;
  capabilityLevelRaw?: number;
  weight?: number;
  passThreshold?: number;
  reviewNote?: string;
}

export type { ICourse, IProgramCourse } from '@models/course/course.model';
