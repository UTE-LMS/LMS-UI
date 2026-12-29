import { AssessmentType } from '@models/assessment/assessment.model';
import { StudentStatus } from '@models/student/student.model';

export type CalculationScope = 'SECTION' | 'COHORT' | 'PROGRAM';
export type CalculationStatus = 'PENDING' | 'PROCESSING' | 'SUCCESS' | 'FAILED';
export type ResultLevel = 'CLO' | 'PI' | 'PLO';
export type AggregateScopeType = 'SECTION' | 'COHORT' | 'PROGRAM';
export type ResultInputSourceType = 'SCORE' | 'STUDENT_RESULT' | 'ASSESSMENT_CLO_RESULT';
export type ResultStatus = 'COMPUTED' | 'INSUFFICIENT_DATA' | 'NOT_APPLICABLE';
export type ReportType = 'SECTION_CLO' | 'COURSE_PI' | 'PROGRAM_PLO';
export type ReportExportFormat = 'csv' | 'xlsx';
export type ExcludedStudentStatusFilter = 'ACTIVE' | 'SUSPENDED' | 'DROPPED_OUT';

/** Thống kê điều kiện tính PI/PLO theo trạng thái sinh viên (ADR 0029). */
export interface IEligibilitySummary {
  eligibleGraduatedCount: number;
  excludedActiveCount: number;
  excludedSuspendedCount: number;
  excludedDroppedOutCount: number;
}

/** Sinh viên bị loại khỏi mẫu số PI/PLO tại thời điểm chạy đo lường (ADR 0029). */
export interface IExcludedStudentResponse {
  studentId: string;
  studentCode: string;
  fullName: string;
  cohort: string;
  programVersionId: string;
  statusAtRun: StudentStatus;
  reason: string;
}

export interface ICalculationRunRequest {
  scope: CalculationScope;
  programVersionId?: string | null;
  sectionIds?: string[];
  courseIds?: string[];
  cohorts?: string[];
  termId?: string | null;
  official: boolean;
}

export interface ICalculationRunResponse {
  id: string;
  scope: CalculationScope;
  scopeRef?: {
    sectionIds?: string[];
    courseIds?: string[];
    cohorts?: string[];
    termId?: string;
  };
  lockKey: string;
  programVersionId?: string;
  programCode?: string | null;
  programName?: string | null;
  programVersion?: string | null;
  termCode?: string | null;
  sectionCodes?: string[];
  courseCode?: string | null;
  courseName?: string | null;
  syllabusIds?: string[];
  official: boolean;
  stale: boolean;
  staleReason?: string;
  status: CalculationStatus;
  errorMessage?: string;
  triggeredBy?: string;
  startedAt?: string;
  finishedAt?: string;
  studentResultCount: number;
  aggregateResultCount: number;
  eligibilitySummary?: IEligibilitySummary | null;
}

export interface IStudentResultResponse {
  id: string;
  runId: string;
  level: ResultLevel;
  subjectId: string;
  subjectCode?: string;
  sectionId?: string;
  sectionCode?: string | null;
  courseCode?: string | null;
  courseName?: string | null;
  assessmentId?: string;
  assessmentName?: string | null;
  assessmentType?: AssessmentType | null;
  studentId: string;
  studentCode?: string;
  termId?: string;
  termCode?: string | null;
  status: ResultStatus;
  value?: number;
  passThreshold?: number;
  passed?: boolean;
  completeness?: {
    requiredCount: number;
    availableCount: number;
    ratio: number;
  };
  programVersionId?: string;
  programCode?: string | null;
  programName?: string | null;
  programVersion?: string | null;
  syllabusId?: string;
}

export interface IAggregateResultResponse {
  id: string;
  runId: string;
  level: ResultLevel;
  subjectId: string;
  subjectCode?: string;
  sectionId?: string;
  sectionCode?: string | null;
  courseCode?: string | null;
  courseName?: string | null;
  assessmentId?: string;
  assessmentName?: string | null;
  assessmentType?: AssessmentType | null;
  scope?: {
    type: AggregateScopeType;
    refId: string;
    cohort?: string;
    termId?: string;
  };
  counts?: {
    enrolled: number;
    passed: number;
    failed: number;
  };
  evaluated: number;
  insufficientData: number;
  mean?: number;
  passRate?: number;
  passRateOfEnrolled?: number;
  passThreshold?: number;
  dataCompleteness?: number;
  termCode?: string | null;
  programVersionId?: string;
  programCode?: string | null;
  programName?: string | null;
  programVersion?: string | null;
}

export interface IReportCreateRequest {
  type: ReportType;
  runId: string;
  title?: string;
  sectionId?: string;
  courseId?: string;
  cohort?: string;
}

export interface IReportExportItem {
  format: string;
  fileRef: string;
  generatedAt: string;
}

export interface IReportSummaryRow {
  level: ResultLevel;
  subjectId: string;
  subjectCode: string;
  sectionId?: string;
  assessmentId?: string;
  enrolled: number;
  evaluated: number;
  passed: number;
  failed: number;
  insufficientData: number;
  mean?: number;
  passRate?: number;
  passRateOfEnrolled?: number;
  passThreshold?: number;
  dataCompleteness?: number;
}

export interface IReportResponse {
  id: string;
  type: ReportType;
  title: string;
  params?: Record<string, unknown>;
  runId: string;
  programVersionId?: string;
  summary: {
    runId?: string;
    scope?: string;
    isOfficial?: boolean;
    isStale?: boolean;
    items?: IReportSummaryRow[];
    hasIncompleteData?: boolean;
    dataCompleteness?: number;
  };
  limitations?: string;
  exports?: IReportExportItem[];
  generatedBy?: string;
  createdAt?: string;
}

export interface IStudentResultTraceResponse {
  id: string;
  runId: string;
  level: ResultLevel;
  subjectId: string;
  subjectCode?: string;
  studentId: string;
  studentCode?: string;
  status: ResultStatus;
  value?: number;
  passThreshold?: number;
  passed?: boolean;
  inputs: {
    sourceType: ResultInputSourceType;
    refId: string;
    label: string;
    normalizedValue?: number | null;
    weight?: number | null;
  }[];
}

export interface IAssessmentCloResultTraceInput {
  refId: string;
  label: string;
  normalizedValue: number | null;
  weight: number | null;
}

export interface IAssessmentCloResultTraceResponse {
  id: string;
  assessmentId: string;
  assessmentCode: string | null;
  cloId: string;
  cloCode: string | null;
  studentId: string;
  studentCode: string | null;
  status: ResultStatus;
  value: number | null;
  passThreshold: number | null;
  passed: boolean | null;
  inputs: IAssessmentCloResultTraceInput[];
}

export interface IScoreTraceResponse {
  scoreId: string;
  sectionId: string;
  assessmentId: string;
  itemId: string;
  itemCode?: string;
  cloId: string;
  cloCode?: string;
  studentId: string;
  studentCode?: string;
  rawScore?: number;
  maxScore?: number;
  importBatchId?: string;
  sourceRow?: number;
  fileName?: string;
  sourceSystem?: string;
  importedBy?: string;
  importedAt?: string;
}

export interface IDashboardSummaryResponse {
  sectionCount: number | null;
  totalRuns: number | null;
  successfulRuns: number | null;
  failedRuns: number | null;
  runningRuns: number | null;
  latestSuccessfulRun: ICalculationRunResponse | null;
  aggregatesByClo: IAggregateResultResponse[];
  aggregatesByPi: IAggregateResultResponse[];
  aggregatesByPlo: IAggregateResultResponse[];
}

/** Tham số lọc & phân trang cho GET /api/v1/calculation-runs/{id}/student-results. */
export interface IStudentResultQuery {
  level?: ResultLevel;
  sectionId?: string;
  assessmentId?: string;
  studentId?: string;
  subjectId?: string;
  passed?: boolean;
  page?: number;
  size?: number;
}
