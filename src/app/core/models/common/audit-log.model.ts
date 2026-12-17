/** Hành động được ghi nhật ký (enum AuditAction của backend). */
export type AuditAction =
  | 'SCORE_UPDATE'
  | 'IMPORT_CONFIRM'
  | 'ASSESSMENT_LOCK'
  | 'ASSESSMENT_UNLOCK'
  | 'RUN_CALCULATION'
  | 'LOGIN'
  | 'CREATE'
  | 'UPDATE'
  | 'DELETE'
  | 'STATUS_CHANGE'
  | 'IMPORT';

/** Thực thể bị tác động: tên collection và ID bản ghi (AuditEntity). */
export interface IAuditEntity {
  collection: string;
  id: string;
}

/** AuditLogResponse của GET /api/v1/audit-logs. `before`/`after` là ảnh chụp tự do, có thể null. */
export interface IAuditLog {
  id: string;
  at: string;
  userId: string | null;
  facultyId?: string | null;
  username?: string | null;
  actorFullName?: string | null;
  action: AuditAction;
  entity: IAuditEntity | null;
  before: Record<string, unknown> | null;
  after: Record<string, unknown> | null;
  reason: string | null;
  ip: string | null;
}

/** Bộ lọc (query param). Các điều kiện kết hợp bằng AND; `from`/`to` là chuỗi ISO-8601. */
export interface IAuditLogFilter {
  action: AuditAction;
  entity: string;
  entityId: string;
  userId: string;
  facultyId: string;
  from: string;
  to: string;
}

/** Một dòng diff điểm của bản ghi SCORE_UPDATE (GET /api/v1/audit-logs/{id}/score-diffs). */
export interface IAuditScoreDiff {
  scoreId: string | null;
  studentId: string | null;
  studentCode: string | null;
  studentName: string | null;
  itemId: string | null;
  itemCode: string | null;
  cloId: string | null;
  cloCode: string | null;
  maxScore: number | null;
  beforeRawScore: number | null;
  afterRawScore: number | null;
  beforeUpdatedBy: string | null;
  beforeUpdatedByName: string | null;
  afterUpdatedBy: string | null;
  afterUpdatedByName: string | null;
}

/** Bộ lọc tìm kiếm chi tiết diff điểm của bản ghi SCORE_UPDATE. */
export interface IAuditScoreDiffFilter {
  search?: string;
  cloCode?: string;
  itemCode?: string;
}
