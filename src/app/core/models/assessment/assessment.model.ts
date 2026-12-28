import { IPagedResults } from '@models/common/response-data.model';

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
  /** Mã CLO backend enrich (có thể thiếu ở backend cũ). */
  cloCode?: string | null;
  maxScore: number;
}

/** Tỷ lệ % đóng góp W_{p,j} của bài kiểm tra cho CLO (trong (0, 1]). */
export interface IAssessmentCloWeight {
  cloId: string;
  /** Mã CLO backend enrich (có thể thiếu ở backend cũ). */
  cloCode?: string | null;
  weight: number;
}

export interface IAssessmentItem {
  id?: string;
  code: string;
  /** Mức Bloom 1-6 (bắt buộc theo v0.7). */
  bloomLevel: number;
  outcomeMappings: IOutcomeMapping[];
}

export interface ICoverageByClo {
  cloId: string;
  /** Mã CLO (CLO1...); chỉ có ở endpoint /coverage. */
  cloCode?: string | null;
  points: number;
  /** Phần trăm 0-100 so với tổng điểm các phần tử, do backend tính. */
  percentage: number;
}

export type SectionCloWeightTotalsStatus = 'UNDER' | 'EXACT' | 'OVER';

/** Tổng trọng số một CLO trên toàn lớp do backend cộng sẵn trong GET /assessments/{id}/coverage. */
export interface ISectionCloWeightTotal {
  cloId: string;
  cloCode?: string | null;
  ownWeight: number;
  totalWeight: number;
  status: SectionCloWeightTotalsStatus;
}

/** Gợi ý trọng số một CLO của bài do backend tính từ dữ liệu đã lưu của lớp (ADR 0028). */
export interface ICloWeightSuggestion {
  cloId: string;
  cloCode?: string;
  /** Tổng trọng số của các bài khác trong lớp cho CLO này. */
  otherWeight: number;
  /** Phần còn lại để đủ 100%; null khi các bài khác đã dùng hết. */
  suggestedWeight: number | null;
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
  /** Chỉ có khi bài là bản SECTION; backend cũ/TEMPLATE thì undefined/null → ẩn khối totals. */
  sectionCloWeightTotals?: ISectionCloWeightTotal[] | null;
  /** Chỉ có khi bài là bản SECTION còn DRAFT. */
  cloWeightSuggestions?: ICloWeightSuggestion[] | null;
}

export type AssessmentCloResultStatus = 'COMPUTED' | 'INSUFFICIENT_DATA' | 'NOT_APPLICABLE';

export interface IAssessmentAttainmentByClo {
  cloId: string;
  cloCode: string | null;
  passed: number;
  failed: number;
  insufficientData: number;
  mean: number | null;
  passRate: number | null;
  passThreshold: number | null;
  dataCompleteness: number | null;
}

export interface IAssessmentAttainmentSummaryResponse {
  calculatedAt: string;
  enrolledCount: number;
  byClo: IAssessmentAttainmentByClo[];
}

export interface IAssessmentCloResultInput {
  refId: string;
  normalizedValue: number | null;
  weight: number | null;
}

export interface IAssessmentCloResultResponse {
  id: string;
  studentId: string;
  studentCode: string | null;
  studentName: string | null;
  cloId: string;
  cloCode: string | null;
  status: AssessmentCloResultStatus;
  value: number | null;
  passThreshold: number | null;
  passed: boolean | null;
  inputs: IAssessmentCloResultInput[];
}

export interface IAssessmentAttainmentPageResponse {
  assessmentId: string;
  assessmentCode: string;
  assessmentName: string;
  sectionId: string;
  attainmentSummary: IAssessmentAttainmentSummaryResponse | null;
  studentResults: IPagedResults<IAssessmentCloResultResponse>;
}

export interface IAssessmentAttainmentQuery {
  cloId?: string;
  passed?: boolean;
  search?: string;
  page?: number;
  size?: number;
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
  attainmentSummary?: IAssessmentAttainmentSummaryResponse | null;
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

/** Cột câu hỏi + CLO của bảng pivot do backend trả sẵn trong scores page. */
export interface IScoreItemColumn {
  itemId: string;
  itemCode: string;
  cloId: string;
  cloCode?: string | null;
  maxScore: number;
}

/** Cột mức đạt CLO của bảng điểm do backend trả sẵn trong scores page. */
export interface IScoreCloColumn {
  cloId: string;
  cloCode?: string | null;
  /** Ngưỡng đạt CLO (thang 0..1); null nếu chưa cấu hình. */
  passThreshold?: number | null;
}

/** Mức đạt một CLO của từng sinh viên trên trang bảng điểm (tái sử dụng từ assessment_clo_results). */
export interface IStudentCloAttainmentCell {
  resultId?: string | null;
  status: AssessmentCloResultStatus;
  /** Giá trị chuẩn hóa thang 0..1; null khi thiếu dữ liệu hoặc không áp dụng. */
  value: number | null;
  passThreshold: number | null;
  passed: boolean | null;
}

/** Trang điểm theo sinh viên (phân trang theo sinh viên) kèm sectionCode/itemColumns từ backend. */
export interface IAssessmentScorePageResponse extends IPagedResults<IAssessmentScoreItem> {
  sectionCode?: string | null;
  itemColumns?: IScoreItemColumn[];
  /** Trạng thái đạt/chưa đạt bài kiểm tra theo từng studentId do backend trả sẵn (true = Đạt, false = Chưa đạt, null = Chưa đủ dữ liệu). */
  studentPassed?: Record<string, boolean | null> | null;
  cloColumns?: IScoreCloColumn[] | null;
  studentCloAttainments?: Record<string, Record<string, IStudentCloAttainmentCell>> | null;
}

/** Thống kê Đạt / Không đạt / Thiếu dữ liệu của một CLO trong bài kiểm tra. */
export interface IAssessmentCloPassFailSummary {
  cloId: string;
  cloCode: string | null;
  passThreshold: number | null;
  evaluated: number;
  passed: number;
  failed: number;
  insufficientData: number;
  passRate: number | null;
  passRateOfEnrolled: number | null;
}

/** Tổng hợp Đạt / Không đạt / Thiếu dữ liệu cho toàn bài và theo từng CLO. */
export interface IAssessmentPassFailSummary {
  enrolled: number;
  evaluated: number;
  passed: number;
  failed: number;
  insufficientData: number;
  passRate: number | null;
  passRateOfEnrolled: number | null;
  byClo: IAssessmentCloPassFailSummary[];
}

/** Một khoảng (bucket) trong biểu đồ phổ điểm theo tỷ lệ % điểm đạt trên maxTotalScore. */
export interface IAssessmentScoreBucket {
  label: string;
  minRatio: number;
  maxRatio: number;
  inclusiveMax: boolean;
  count: number;
}

/** Phổ điểm tổng của toàn bộ sinh viên đã có điểm trong bài kiểm tra. */
export interface IAssessmentScoreDistributionSummary {
  maxTotalScore: number | null;
  scoredCount: number;
  unscoredCount: number;
  mean: number | null;
  min: number | null;
  max: number | null;
  buckets: IAssessmentScoreBucket[];
}

/** Thống kê tóm tắt toàn bài kiểm tra (GET /api/v1/assessments/{id}/scores/summary). */
export interface IAssessmentScoreSummaryResponse {
  assessmentId: string;
  sectionId: string;
  passFail: IAssessmentPassFailSummary;
  scoreDistribution: IAssessmentScoreDistributionSummary;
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
  /** Trạng thái đạt/chưa đạt bài kiểm tra của sinh viên (nếu backend gắn trực tiếp trên từng dòng điểm). */
  passed?: boolean | null;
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
