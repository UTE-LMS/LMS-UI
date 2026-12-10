import { IClo, ICloPiLink } from '@models/course/clo.model';
import { IPi, IPlo } from '@models/program/plo-pi.model';
import { IProgramVersion } from '@models/program/program-version.model';
import { IVerificationResponse } from '@models/program/program-verification.model';

export type SyllabusStatus = 'CONFIRMED' | 'ARCHIVED';
export type SyllabusTemplatePart = 'clos' | 'chapters';

export interface ISyllabus {
  id: string;
  courseId: string;
  version: string;
  programVersionId?: string;
  courseCode?: string | null;
  courseName?: string | null;
  effectiveFromTermId?: string | null;
  effectiveFromTermCode?: string | null;
  effectiveToTermId?: string | null;
  effectiveToTermCode?: string | null;
  status: SyllabusStatus;
  verification?: IVerificationResponse;
  extra?: Record<string, unknown>;
}

export interface ISyllabusRequest {
  version: string;
  effectiveFromTermId?: string | null;
  effectiveToTermId?: string | null;
  extra?: Record<string, unknown>;
}

export interface ISyllabusStatusUpdateRequest {
  status: SyllabusStatus;
}

export interface ISyllabusChapterCloBrief {
  id: string;
  code: string;
  contentOriginal?: string | null;
  bloomLevel?: number | null;
}

export interface ISyllabusChapter {
  id: string;
  syllabusId: string;
  code: string;
  title: string;
  description?: string | null;
  cloIds: string[];
  clos: ISyllabusChapterCloBrief[];
  createdAt?: string | null;
  updatedAt?: string | null;
}

/** Một khối theo phiên bản CTĐT trong syllabus detail tổng hợp. programVersion có thể null khi PV đã bị xóa. */
export interface IProgramVersionBlock {
  programVersion: IProgramVersion | null;
  pis: IPi[];
  plos: IPlo[];
  cloPiLinks: ICloPiLink[];
}

/** Payload GET /api/v1/syllabi/{id}/detail: một lần gọi cho syllabus + clos + chapters + mọi khối PV. */
export interface ISyllabusDetailResponse {
  syllabus: ISyllabus;
  clos: IClo[];
  chapters: ISyllabusChapter[];
  programVersions: IProgramVersionBlock[];
}

export interface ISyllabusCsvImportResponse {
  syllabusId: string;
  courseId: string;
  version: string;
  status: SyllabusStatus;
  verificationStatus: string;
  cloCount: number;
  chapterCount: number;
  linkCount: number;
  warnings: string[];
  clos: { id: string; code: string; bloomLevel: number; contentOriginal?: string | null; }[];
  chapters: ISyllabusChapter[];
  links: unknown[];
}
