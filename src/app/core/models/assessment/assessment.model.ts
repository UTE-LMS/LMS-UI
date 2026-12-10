/**
 * Bài đánh giá, câu hỏi, trọng số CLO và khóa ma trận (ADR 0014, Schema v0.7).
 * Tên trường khớp DTO backend (AssessmentResponse, AssessmentItemDto, CoverageResponse...).
 */
export type AssessmentType = 'QUIZ' | 'PRACTICAL' | 'PROJECT' | 'MIDTERM' | 'FINAL' | 'OTHER';
export type AssessmentPhase = 'FORMATIVE' | 'MIDTERM' | 'SUMMATIVE';
export type AssessmentStatus = 'DRAFT' | 'LOCKED' | 'SCORE_ENTERED';
/** SYLLABUS_TEMPLATE: khung theo đề cương; SECTION: bản của một lớp. */
export type AssessmentScope = 'SYLLABUS_TEMPLATE' | 'SECTION';

/** CLO mà một câu hỏi đo và điểm tối đa dành cho CLO đó (v0.7). */
export interface IOutcomeMapping {
  cloId: string;
  maxScore: number;
}

/** Tỷ lệ % đóng góp W_{p,j} của bài kiểm tra cho CLO (trong (0, 1]). */
export interface IAssessmentCloWeight {
  cloId: string;
  weight: number;
}

export interface IAssessmentItem {
  id?: string;
  code: string;
  /** Mức Bloom 1–6 (bắt buộc theo v0.7). */
  bloomLevel: number;
  outcomeMappings: IOutcomeMapping[];
}

export interface ICoverageByClo {
  cloId: string;
  /** Mã CLO (CLO1...); chỉ có ở endpoint /coverage. */
  cloCode?: string | null;
  points: number;
  /** Phần trăm 0–100 so với tổng điểm các phần tử, do backend tính. */
  percentage: number;
}

export interface ICoverageByBloom {
  bloomLevel: number;
  questionCount: number;
  points: number;
  percentage: number;
}

export interface IChapterCoverageBrief {
  id: string;
  code: string;
  title: string;
  cloIds: string[];
  cloCodes: string[];
}

export interface IChapterCoverage {
  chapters: IChapterCoverageBrief[];
  requiredCloIds: string[];
  requiredCloCodes: string[];
  coveredCloIds: string[];
  coveredCloCodes: string[];
  missingCloIds: string[];
  missingCloCodes: string[];
  covered: boolean;
  warnings: string[];
}

/** Độ phủ theo CLO và Bloom do backend tính từ items; UI chỉ hiển thị. */
export interface ICoverage {
  totalItemsSum: number;
  byClo: ICoverageByClo[];
  byBloom: ICoverageByBloom[];
  chapterCoverage?: IChapterCoverage | null;
}

export interface IAssessment {
  id: string;
  syllabusId: string;
  sectionId?: string | null;
  templateId?: string | null;
  code: string;
  name: string;
  scope: AssessmentScope;
  type?: AssessmentType | null;
  phase?: AssessmentPhase | null;
  scheduledAt?: string | null;
  status: AssessmentStatus;
  /** true khi cấu trúc items[] bị khóa (LOCKED hoặc SCORE_ENTERED). */
  locked: boolean;
  chapterIds?: string[];
  chapterCoverage?: IChapterCoverage | null;
  cloWeights: IAssessmentCloWeight[];
  coverageSummary?: ICoverage | null;
  items: IAssessmentItem[];
  revision?: number | null;
}

export interface IAssessmentRequest {
  code: string;
  name: string;
  type?: AssessmentType;
  phase?: AssessmentPhase;
  scheduledAt?: string;
  /** Chỉ dùng khi tạo bản lớp từ khung; khi đó không gửi items. */
  templateId?: string;
  chapterIds?: string[];
  cloWeights?: IAssessmentCloWeight[];
  items?: IAssessmentItem[];
}

/** Cập nhật thông tin chung bài đánh giá. Mã bất biến. */
export interface IAssessmentUpdateRequest {
  name: string;
  type?: AssessmentType;
  phase?: AssessmentPhase;
  scheduledAt?: string;
  chapterIds?: string[];
  cloWeights?: IAssessmentCloWeight[];
}

export interface IAssessmentImportMetadata {
  code: string;
  name: string;
  type?: AssessmentType;
  phase?: AssessmentPhase;
  scheduledAt?: string;
  chapterIds?: string[];
}

export interface IAssessmentImportPreview {
  syllabusId: string;
  sectionId?: string | null;
  scope: AssessmentScope;
  code: string;
  name: string;
  type?: AssessmentType | null;
  phase?: AssessmentPhase | null;
  scheduledAt?: string | null;
  chapterIds: string[];
  items: IAssessmentItem[];
  cloWeights: IAssessmentCloWeight[];
  coverageSummary?: ICoverage | null;
  chapterCoverage?: IChapterCoverage | null;
  warnings: string[];
}

export interface IAssessmentItemsRequest {
  items: IAssessmentItem[];
}

/** Chi tiết điểm của từng sinh viên theo câu hỏi và CLO (GET /api/v1/assessments/{id}/scores). */
export interface IAssessmentScoreItem {
  id: string;
  sectionId: string;
  assessmentId: string;
  studentId: string;
  studentCode: string;
  studentName?: string | null;
  itemId: string;
  itemCode: string;
  bloomLevel?: number | null;
  cloId: string;
  cloCode: string;
  rawScore: number;
  maxScore: number;
  importBatchId?: string | null;
  sourceRow?: number | null;
  updatedAt?: string | null;
}

export type AlignmentWarning = 'NOT_ASSESSED' | 'WEIGHT_NOT_FULL' | 'BLOOM_BELOW_CLO' | 'BLOOM_UNDECLARED' | 'CHAPTER_NOT_COVERED';

/** Chương thuộc đề cương chưa được bài kiểm tra nào trong lớp gắn vào (ADR 0020). */
export interface IChapterBrief {
  id: string;
  code: string;
  title: string | null;
  /** Mã CLO dạng chuỗi (ví dụ "CLO2"), không phải ObjectId. */
  cloCodes: string[];
}

export interface ICloAlignmentAssessment {
  assessmentId: string;
  assessmentCode: string;
  type: string;
  status: AssessmentStatus;
  questionCount: number;
  points: number;
  weight: number;
}

export interface ICloAlignmentItemBloom {
  bloomLevel: number | null;
  questionCount: number;
  points: number;
}

export interface ICloAlignmentLinkedPi {
  piId: string;
  piCode: string;
  ploId: string | null;
  ploCode: string | null;
  weight: number | null;
}

export interface ICloAlignment {
  cloId: string;
  cloCode: string;
  cloBloomLevel: number | null;
  points: number;
  percentage: number | null;
  totalWeight: number;
  maxItemBloomLevel: number | null;
  assessments: ICloAlignmentAssessment[];
  itemBloom: ICloAlignmentItemBloom[];
  linkedPis: ICloAlignmentLinkedPi[];
  warnings: AlignmentWarning[];
}

export interface IAssessmentAlignmentResponse {
  sectionId: string;
  sectionCode: string;
  courseId: string;
  syllabusId: string;
  assessmentCount: number;
  totalPoints: number;
  cloWithWarningCount: number;
  clos: ICloAlignment[];
  /** Backend cũ có thể thiếu 2 trường này (undefined/null); UI coi như rỗng, không hiển thị cảnh báo. */
  uncoveredChapters?: IChapterBrief[] | null;
  uncoveredChapterCount?: number | null;
}
