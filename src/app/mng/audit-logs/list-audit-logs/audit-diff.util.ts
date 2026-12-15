import {
  COURSE_CATEGORY_LABELS,
  CALCULATION_RUN_STATUS_DISPLAY,
  ENROLLMENT_STATUS_DISPLAY,
  FACULTY_STATUS_DISPLAY,
  PLO_CATEGORY_LABELS,
  PROGRAM_VERSION_STATUS_DISPLAY,
  SECTION_STATUS_DISPLAY,
  STUDENT_STATUS_DISPLAY,
  SYLLABUS_STATUS_DISPLAY,
  TERM_STATUS_DISPLAY,
  USER_STATUS_DISPLAY,
} from '@constants/academic-display.constant';
import {
  CALCULATION_SCOPE_LABEL,
  RESULT_LEVEL_LABEL,
} from '@constants/analytics-display.constant';
import {
  ASSESSMENT_PHASE_LABEL,
  ASSESSMENT_STATUS_DISPLAY,
  ASSESSMENT_TYPE_LABEL,
  bloomLabel,
  IMPORT_BATCH_STATUS_DISPLAY,
  REIMPORT_POLICY_DISPLAY,
} from '@constants/assessment-display.constant';
import { IAuditLog } from '@models/common/audit-log.model';
import { IStatusDisplay } from '@models/common/status-display.model';

/** Một dòng so sánh trước/sau đã định dạng để hiển thị thân thiện. */
export interface IAuditDiffRow {
  key: string;
  label: string;
  before: unknown;
  after: unknown;
  beforeText: string;
  afterText: string;
  changed: boolean;
}

const AUDIT_FIELD_LABELS: Readonly<Record<string, string>> = {
  id: 'Mã bản ghi',
  code: 'Mã',
  name: 'Tên',
  title: 'Tiêu đề',
  description: 'Mô tả',
  status: 'Trạng thái',
  version: 'Phiên bản',
  note: 'Ghi chú',
  notes: 'Ghi chú',
  reason: 'Lý do',
  active: 'Đang hoạt động',
  locked: 'Đã khóa',
  createdAt: 'Thời điểm tạo',
  updatedAt: 'Cập nhật gần nhất',
  createdBy: 'Người tạo',
  updatedBy: 'Người cập nhật',
  sortOrder: 'Thứ tự sắp xếp',
  username: 'Tên đăng nhập',
  fullName: 'Họ và tên',
  email: 'Email',
  role: 'Vai trò',
  roles: 'Vai trò',
  facultyId: 'Mã khoa',
  facultyCode: 'Mã khoa',
  facultyName: 'Tên khoa',
  programId: 'Mã CTĐT',
  programCode: 'Mã CTĐT',
  programVersionId: 'Phiên bản CTĐT',
  applicableCohort: 'Khóa áp dụng',
  category: 'Phân loại',
  ploId: 'Mã PLO',
  ploCode: 'Mã PLO',
  piId: 'Mã PI',
  piCode: 'Mã PI',
  cloId: 'Mã CLO',
  cloCode: 'Mã CLO',
  passThreshold: 'Ngưỡng đạt',
  threshold: 'Ngưỡng đạt',
  weight: 'Trọng số',
  level: 'Cấp kết quả',
  bloomLevel: 'Mức Bloom',
  credits: 'Số tín chỉ',
  courseType: 'Loại học phần',
  courseCategory: 'Nhóm học phần',
  courseId: 'Mã học phần',
  courseCode: 'Mã học phần',
  syllabusId: 'Đề cương',
  effectiveFromTermId: 'Học kỳ áp dụng',
  termId: 'Học kỳ',
  termCode: 'Mã học kỳ',
  academicYear: 'Năm học',
  semester: 'Học kỳ',
  sectionId: 'Lớp học phần',
  sectionCode: 'Mã lớp học phần',
  lecturerIds: 'Giảng viên phụ trách',
  syllabusLecturerIds: 'Giảng viên soạn đề cương',
  studentId: 'Mã sinh viên',
  studentCode: 'MSSV',
  cohort: 'Khóa',
  cohorts: 'Các khóa',
  enrolledCount: 'Sĩ số',
  enrolledAt: 'Thời điểm ghi danh',
  assessmentId: 'Bài đánh giá',
  type: 'Loại bài đánh giá',
  assessmentType: 'Loại bài đánh giá',
  phase: 'Giai đoạn',
  maxScore: 'Điểm tối đa',
  value: 'Giá trị',
  score: 'Điểm',
  rawScore: 'Điểm gốc',
  questionCode: 'Mã câu hỏi',
  questions: 'Câu hỏi',
  reimportPolicy: 'Chính sách nhập lại',
  fileName: 'Tên tệp',
  totalRows: 'Tổng số dòng',
  validRows: 'Số dòng hợp lệ',
  errorRows: 'Số dòng lỗi',
  scope: 'Phạm vi tính',
  scopeRef: 'Tham chiếu phạm vi',
  isOfficial: 'Kết quả chính thức',
  isStale: 'Dữ liệu cũ',
  runId: 'Lượt đo lường',
};

const ROLE_LABELS: Readonly<Record<string, string>> = {
  ADMIN: 'Quản trị viên',
  DEAN: 'Trưởng khoa',
  VICE_DEAN: 'Phó trưởng khoa',
  LECTURER: 'Giảng viên',
};

type StatusDisplayMap = Readonly<Record<string, IStatusDisplay>>;

const COLLECTION_STATUS_MAPS: Readonly<Record<string, StatusDisplayMap>> = {
  terms: TERM_STATUS_DISPLAY,
  sections: SECTION_STATUS_DISPLAY,
  enrollments: ENROLLMENT_STATUS_DISPLAY,
  syllabi: SYLLABUS_STATUS_DISPLAY,
  students: STUDENT_STATUS_DISPLAY,
  program_versions: PROGRAM_VERSION_STATUS_DISPLAY,
  calculation_runs: CALCULATION_RUN_STATUS_DISPLAY,
  users: USER_STATUS_DISPLAY,
  faculties: FACULTY_STATUS_DISPLAY,
  assessments: ASSESSMENT_STATUS_DISPLAY,
  import_batches: IMPORT_BATCH_STATUS_DISPLAY,
};

const ALL_STATUS_MAPS: readonly StatusDisplayMap[] = Object.values(COLLECTION_STATUS_MAPS);

const ISO_DATETIME_RE = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}/;
const MAX_FLATTEN_DEPTH = 4;

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === 'object' && !Array.isArray(value) && !(value instanceof Date);
}

function leafKeyOf(key: string): string {
  const parts = key.split('.');
  return parts[parts.length - 1] ?? key;
}

function flattenSnapshot(
  obj: Record<string, unknown> | null | undefined,
  prefix = '',
  depth = 0,
  out: Record<string, unknown> = {},
): Record<string, unknown> {
  if (!obj) {
    return out;
  }
  for (const [k, v] of Object.entries(obj)) {
    const fullKey = prefix ? `${prefix}.${k}` : k;
    if (isPlainObject(v) && depth < MAX_FLATTEN_DEPTH) {
      if (Object.keys(v).length > 0) {
        flattenSnapshot(v, fullKey, depth + 1, out);
      }
    } else {
      out[fullKey] = v;
    }
  }
  return out;
}

function pad2(n: number): string {
  return String(n).padStart(2, '0');
}

function formatIsoDateTime(value: string): string | null {
  if (!ISO_DATETIME_RE.test(value)) {
    return null;
  }
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    return null;
  }
  return `${pad2(date.getDate())}/${pad2(date.getMonth() + 1)}/${date.getFullYear()} ${pad2(date.getHours())}:${pad2(date.getMinutes())}:${pad2(date.getSeconds())}`;
}

function resolveStatusLabel(value: string, collection?: string | null): string | null {
  const preferred = collection ? COLLECTION_STATUS_MAPS[collection] : undefined;
  if (preferred?.[value]) {
    return preferred[value].label;
  }
  for (const map of ALL_STATUS_MAPS) {
    if (map[value]) {
      return map[value].label;
    }
  }
  return null;
}

function formatStringValue(value: string, leafKey: string, collection?: string | null): string {
  if (!value.trim()) {
    return '(Trống)';
  }
  if (leafKey === 'status' || leafKey.endsWith('Status')) {
    return resolveStatusLabel(value, collection) ?? value;
  }
  if (leafKey === 'role' || leafKey === 'roles') {
    return ROLE_LABELS[value] ?? value;
  }
  if (leafKey === 'type' || leafKey === 'assessmentType') {
    return (ASSESSMENT_TYPE_LABEL as Readonly<Record<string, string>>)[value] ?? value;
  }
  if (leafKey === 'phase') {
    return (ASSESSMENT_PHASE_LABEL as Readonly<Record<string, string>>)[value] ?? value;
  }
  if (leafKey === 'reimportPolicy') {
    return (REIMPORT_POLICY_DISPLAY as StatusDisplayMap)[value]?.label ?? value;
  }
  if (leafKey === 'scope') {
    return (CALCULATION_SCOPE_LABEL as Readonly<Record<string, string>>)[value] ?? value;
  }
  if (leafKey === 'level') {
    return (RESULT_LEVEL_LABEL as Readonly<Record<string, string>>)[value] ?? value;
  }
  if (leafKey === 'category' || leafKey === 'courseCategory' || leafKey === 'courseType') {
    return (COURSE_CATEGORY_LABELS as Readonly<Record<string, string>>)[value]
      ?? (PLO_CATEGORY_LABELS as Readonly<Record<string, string>>)[value]
      ?? value;
  }
  return formatIsoDateTime(value) ?? value;
}

/** Chuyển tên khóa kỹ thuật (kể cả dạng `a.b`) sang nhãn tiếng Việt thân thiện. */
export function formatAuditFieldLabel(key: string): string {
  if (AUDIT_FIELD_LABELS[key]) {
    return AUDIT_FIELD_LABELS[key];
  }
  return key
    .split('.')
    .map(segment => AUDIT_FIELD_LABELS[segment] ?? segment)
    .join(' › ');
}

/** Định dạng giá trị `before`/`after` thành văn bản dễ đọc, không in JSON thô. */
export function formatAuditValue(value: unknown, key: string, collection?: string | null): string {
  if (value === undefined || value === null) {
    return '-';
  }
  if (typeof value === 'boolean') {
    return value ? 'Có' : 'Không';
  }
  const leafKey = leafKeyOf(key);
  if (typeof value === 'number') {
    return leafKey === 'bloomLevel' ? bloomLabel(value) : String(value);
  }
  if (typeof value === 'string') {
    return formatStringValue(value, leafKey, collection);
  }
  if (Array.isArray(value)) {
    if (value.length === 0) {
      return '(Trống)';
    }
    const hasObjectItem = value.some(item => isPlainObject(item));
    if (hasObjectItem) {
      return value
        .map(item => (isPlainObject(item)
          ? Object.entries(item)
            .map(([k, v]) => `${formatAuditFieldLabel(k)}: ${formatAuditValue(v, k, collection)}`)
            .join(', ')
          : formatAuditValue(item, key, collection)))
        .join('\n');
    }
    return value.map(item => formatAuditValue(item, key, collection)).join(', ');
  }
  if (isPlainObject(value)) {
    const entries = Object.entries(value);
    if (entries.length === 0) {
      return '-';
    }
    return entries
      .map(([k, v]) => `${formatAuditFieldLabel(k)}: ${formatAuditValue(v, k, collection)}`)
      .join(', ');
  }
  if (value instanceof Date) {
    return formatIsoDateTime(value.toISOString()) ?? value.toLocaleString('vi-VN');
  }
  if (typeof value === 'bigint' || typeof value === 'symbol') {
    return String(value);
  }
  return '-';
}

/** Ghép khóa của hai ảnh chụp trước/sau (làm phẳng object lồng nhau) để so sánh và hiển thị thân thiện. */
export function buildDiff(log: IAuditLog | null): IAuditDiffRow[] {
  if (!log) {
    return [];
  }
  const collection = log.entity?.collection ?? null;
  const before = flattenSnapshot(log.before);
  const after = flattenSnapshot(log.after);
  const keys = [...new Set([...Object.keys(before), ...Object.keys(after)])];
  return keys.map(key => {
    const beforeVal = before[key];
    const afterVal = after[key];
    return {
      key,
      label: formatAuditFieldLabel(key),
      before: beforeVal,
      after: afterVal,
      beforeText: formatAuditValue(beforeVal, key, collection),
      afterText: formatAuditValue(afterVal, key, collection),
      changed: JSON.stringify(beforeVal) !== JSON.stringify(afterVal),
    };
  });
}

/** Một dòng so sánh điểm cũ/mới của bản ghi `SCORE_UPDATE`. */
export interface IScoreUpdateRow {
  key: string;
  studentCode: string;
  studentName: string;
  itemCode: string;
  cloCode: string;
  beforeScore: number | null;
  afterScore: number | null;
  maxScore: number | null;
  beforeScoreText: string;
  afterScoreText: string;
  delta: 'up' | 'down' | 'same';
  beforeUpdatedBy: string;
  afterUpdatedBy: string;
  technicalTooltip: string | null;
}

/** Phần tóm tắt và bảng chi tiết cho bản ghi `SCORE_UPDATE`. */
export interface IScoreUpdateDetail {
  sectionCode: string | null;
  assessmentLabel: string | null;
  fileName: string | null;
  reason: string | null;
  changedCount: number | null;
  overwrittenCount: number | null;
  insertedCount: number | null;
  rows: IScoreUpdateRow[];
}

function nonEmptyString(value: unknown): string | null {
  if (typeof value !== 'string') {
    return null;
  }
  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed : null;
}

function finiteNumber(value: unknown): number | null {
  return typeof value === 'number' && Number.isFinite(value) ? value : null;
}

function extractChanges(snapshot: Record<string, unknown> | null): Record<string, unknown>[] {
  const raw = snapshot?.['changes'];
  if (!Array.isArray(raw)) {
    return [];
  }
  return raw.filter(isPlainObject);
}

function hasScoreUpdateShape(snapshot: Record<string, unknown> | null): boolean {
  if (!snapshot) {
    return false;
  }
  return Array.isArray(snapshot['changes'])
    || 'changedCount' in snapshot
    || 'overwrittenCount' in snapshot
    || 'insertedCount' in snapshot
    || 'sectionCode' in snapshot
    || 'assessmentCode' in snapshot
    || 'assessmentName' in snapshot
    || 'batchId' in snapshot;
}

function formatScoreWithMax(score: number | null, maxScore: number | null): string {
  if (score === null) {
    return '-';
  }
  return maxScore !== null ? `${score} / ${maxScore}` : String(score);
}

/**
 * Phân tích bản ghi `SCORE_UPDATE` theo cấu trúc `before`/`after` mới.
 * Trả về `null` nếu không phải `SCORE_UPDATE` hoặc snapshot kiểu cũ không có metadata/changes.
 */
export function parseScoreUpdateDetail(log: IAuditLog | null): IScoreUpdateDetail | null {
  if (log?.action !== 'SCORE_UPDATE') {
    return null;
  }
  const before = isPlainObject(log.before) ? log.before : null;
  const after = isPlainObject(log.after) ? log.after : null;
  if (!hasScoreUpdateShape(before) && !hasScoreUpdateShape(after)) {
    return null;
  }

  const pickString = (key: string): string | null => nonEmptyString(after?.[key]) ?? nonEmptyString(before?.[key]);
  const pickNumber = (key: string): number | null => finiteNumber(after?.[key]) ?? finiteNumber(before?.[key]);

  const assessmentCode = pickString('assessmentCode');
  const assessmentName = pickString('assessmentName');
  const assessmentLabel = assessmentCode && assessmentName
    ? `${assessmentCode} - ${assessmentName}`
    : (assessmentCode ?? assessmentName);

  const beforeChanges = extractChanges(before);
  const afterChanges = extractChanges(after);

  const beforeByScoreId = new Map<string, { item: Record<string, unknown>; index: number; }>();
  beforeChanges.forEach((item, index) => {
    const scoreId = nonEmptyString(item['scoreId']);
    if (scoreId && !beforeByScoreId.has(scoreId)) {
      beforeByScoreId.set(scoreId, { item, index });
    }
  });

  const usedBeforeIndices = new Set<number>();
  const pairs: { b: Record<string, unknown> | null; a: Record<string, unknown> | null; }[] = [];

  afterChanges.forEach((a, i) => {
    const scoreId = nonEmptyString(a['scoreId']);
    const matchedById = scoreId ? beforeByScoreId.get(scoreId) : undefined;
    if (matchedById && !usedBeforeIndices.has(matchedById.index)) {
      usedBeforeIndices.add(matchedById.index);
      pairs.push({ b: matchedById.item, a });
      return;
    }
    if (i < beforeChanges.length && !usedBeforeIndices.has(i)) {
      usedBeforeIndices.add(i);
      pairs.push({ b: beforeChanges[i], a });
      return;
    }
    pairs.push({ b: null, a });
  });

  beforeChanges.forEach((b, i) => {
    if (!usedBeforeIndices.has(i)) {
      pairs.push({ b, a: null });
    }
  });

  const rows: IScoreUpdateRow[] = pairs.map(({ b, a }, index) => {
    const beforeScore = finiteNumber(b?.['rawScore']) ?? finiteNumber(b?.['score']) ?? finiteNumber(b?.['value']);
    const afterScore = finiteNumber(a?.['rawScore']) ?? finiteNumber(a?.['score']) ?? finiteNumber(a?.['value']);
    const maxScore = finiteNumber(a?.['maxScore']) ?? finiteNumber(b?.['maxScore']);
    const delta: 'up' | 'down' | 'same' = beforeScore !== null && afterScore !== null
      ? (afterScore > beforeScore ? 'up' : (afterScore < beforeScore ? 'down' : 'same'))
      : 'same';
    const scoreId = nonEmptyString(a?.['scoreId']) ?? nonEmptyString(b?.['scoreId']);

    return {
      key: scoreId ?? `row-${index}`,
      studentCode: nonEmptyString(a?.['studentCode']) ?? nonEmptyString(b?.['studentCode'])
        ?? nonEmptyString(a?.['studentId']) ?? nonEmptyString(b?.['studentId']) ?? '-',
      studentName: nonEmptyString(a?.['studentName']) ?? nonEmptyString(b?.['studentName']) ?? '-',
      itemCode: nonEmptyString(a?.['itemCode']) ?? nonEmptyString(b?.['itemCode'])
        ?? nonEmptyString(a?.['itemId']) ?? nonEmptyString(b?.['itemId']) ?? '-',
      cloCode: nonEmptyString(a?.['cloCode']) ?? nonEmptyString(b?.['cloCode'])
        ?? nonEmptyString(a?.['cloId']) ?? nonEmptyString(b?.['cloId']) ?? '-',
      beforeScore,
      afterScore,
      maxScore,
      beforeScoreText: formatScoreWithMax(beforeScore, maxScore),
      afterScoreText: formatScoreWithMax(afterScore, maxScore),
      delta,
      beforeUpdatedBy: nonEmptyString(b?.['updatedByName']) ?? nonEmptyString(b?.['updatedBy']) ?? '-',
      afterUpdatedBy: nonEmptyString(a?.['updatedByName']) ?? nonEmptyString(a?.['updatedBy']) ?? '-',
      technicalTooltip: scoreId ? `Mã điểm: ${scoreId}` : null,
    };
  });

  return {
    sectionCode: pickString('sectionCode'),
    assessmentLabel,
    fileName: pickString('fileName'),
    reason: nonEmptyString(log.reason),
    changedCount: pickNumber('changedCount'),
    overwrittenCount: pickNumber('overwrittenCount'),
    insertedCount: pickNumber('insertedCount'),
    rows,
  };
}
