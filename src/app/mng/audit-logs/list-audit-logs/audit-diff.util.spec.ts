import { AuditAction, IAuditLog, IAuditScoreDiff } from '@models/common/audit-log.model';
import { describe, expect, it } from 'vitest';
import { buildDiff, formatAuditFieldLabel, formatAuditValue, mapAuditScoreDiffToRow, parseScoreUpdateDetail } from './audit-diff.util';

// DỮ LIỆU THỬ NGHIỆM
const log = (extra: Partial<IAuditLog>): IAuditLog => ({
  id: 'log-1', at: '2026-12-01T08:00:00Z', userId: 'u1', action: 'UPDATE',
  entity: { collection: 'sections', id: 'sec-1' }, before: null, after: null, reason: null, ip: null, ...extra,
});

const scoreDiff = (extra: Partial<IAuditScoreDiff>): IAuditScoreDiff => ({
  scoreId: null, studentId: null, studentCode: null, studentName: null, itemId: null, itemCode: null,
  cloId: null, cloCode: null, maxScore: null, beforeRawScore: null, afterRawScore: null,
  beforeUpdatedBy: null, beforeUpdatedByName: null, afterUpdatedBy: null, afterUpdatedByName: null, ...extra,
});

describe('audit-diff.util (nhật ký kiểm toán: so sánh trước/sau)', () => {
  describe('formatAuditValue', () => {
    it.each([
      ['không có giá trị', null, 'score', '-'],
      ['số 0 vẫn là 0, không bị coi là thiếu', 0, 'score', '0'],
      ['false', false, 'locked', 'Không'],
      ['chuỗi chỉ có khoảng trắng', '   ', 'note', '(Trống)'],
      ['mảng rỗng', [], 'roles', '(Trống)'],
      ['object rỗng', {}, 'scopeRef', '-'],
      ['mức Bloom', 3, 'questions.bloomLevel', '3 · Vận dụng'],
      ['vai trò', ['DEAN', 'LECTURER'], 'roles', 'Trưởng khoa, Giảng viên'],
      ['loại bài đánh giá', 'FINAL', 'type', 'Cuối kỳ'],
      ['giai đoạn', 'SUMMATIVE', 'phase', 'Tổng kết'],
      ['chính sách nhập lại', 'OVERWRITE', 'reimportPolicy', 'Ghi đè / sửa điểm'],
      ['phạm vi tính', 'PROGRAM', 'scope', 'Toàn CTĐT'],
      ['nhóm học phần', 'MAJOR_FOUNDATION', 'category', 'Cơ sở ngành'],
      ['nhóm PLO', 'GENERAL', 'category', 'Kiến thức chung'],
      ['mã enum lạ giữ nguyên để không mất thông tin', 'NEW_CODE', 'phase', 'NEW_CODE'],
    ])('%s', (_label, value, key, expected) => {
      expect(formatAuditValue(value, key)).toBe(expected);
    });

    it('trạng thái ưu tiên nhãn của đúng collection: LOCKED của lớp học phần khác LOCKED của tài khoản và bài đánh giá', () => {
      expect(formatAuditValue('LOCKED', 'status', 'assessments')).toBe('Đã khóa ma trận');
      expect(formatAuditValue('LOCKED', 'status', 'users')).toBe('Bị khóa');
      expect(formatAuditValue('ROLLED_BACK', 'status', 'khong_biet')).toBe('Đã hủy');
      expect(formatAuditValue('TRANG_THAI_LA', 'status', 'users')).toBe('TRANG_THAI_LA');
    });

    it('thời điểm ISO đổi sang dd/MM/yyyy HH:mm:ss; chuỗi giống ISO nhưng sai ngày giữ nguyên', () => {
      expect(formatAuditValue('2026-03-05T07:08:09', 'createdAt')).toBe('05/03/2026 07:08:09');
      expect(formatAuditValue('2026-13-45T07:08', 'createdAt')).toBe('2026-13-45T07:08');
    });

    it('mảng object in từng dòng theo nhãn tiếng Việt, không in JSON', () => {
      const text = formatAuditValue([{ code: 'Q1', maxScore: 2.5 }, { code: 'Q2', maxScore: 0 }], 'questions');
      expect(text).toBe('Mã: Q1, Điểm tối đa: 2.5\nMã: Q2, Điểm tối đa: 0');
    });
  });

  it('nhãn của khóa lồng nhau ghép theo từng cấp; khóa chưa có nhãn giữ tên gốc', () => {
    expect(formatAuditFieldLabel('scopeRef.termId')).toBe('Tham chiếu phạm vi › Học kỳ');
    expect(formatAuditFieldLabel('khoaLa')).toBe('khoaLa');
  });

  describe('buildDiff', () => {
    it('làm phẳng object lồng nhau, chỉ đánh dấu đúng trường đổi, giữ cả trường chỉ có ở một phía', () => {
      const rows = buildDiff(log({
        before: { status: 'OPEN', scopeRef: { termId: 't1' }, removed: 'x' },
        after: { status: 'OPEN', scopeRef: { termId: 't2' }, added: 0 },
      }));
      expect(rows.map(r => [r.key, r.changed, r.beforeText, r.afterText])).toEqual([
        ['status', false, 'Đang mở', 'Đang mở'],
        ['scopeRef.termId', true, 't1', 't2'],
        ['removed', true, 'x', '-'],
        ['added', true, '-', '0'],
      ]);
    });

    it('không có bản ghi thì trả danh sách rỗng', () => {
      expect(buildDiff(null)).toEqual([]);
    });
  });

  describe('parseScoreUpdateDetail (sửa điểm)', () => {
    it.each<[string, AuditAction, Record<string, unknown> | null]>([
      ['hành động khác', 'UPDATE', { changedCount: 1 }],
      ['ảnh chụp kiểu cũ không có metadata', 'SCORE_UPDATE', { rawScore: 5 }],
      ['không có ảnh chụp', 'SCORE_UPDATE', null],
    ])('trả null khi %s', (_label, action, after) => {
      expect(parseScoreUpdateDetail(log({ action, after }))).toBeNull();
    });

    it('ưu tiên giá trị sau, lùi về giá trị trước; số lượng 0 không bị mất; số sai kiểu thành null', () => {
      expect(parseScoreUpdateDetail(log({
        action: 'SCORE_UPDATE',
        reason: '  Phúc khảo  ',
        before: { sectionCode: 'CS101-01', assessmentCode: 'GK' },
        after: { sectionCode: ' ', changedCount: 0, overwrittenCount: '3', fileName: 'diem.csv' },
      }))).toEqual({
        sectionCode: 'CS101-01', assessmentLabel: 'GK', fileName: 'diem.csv', batchId: null, reason: 'Phúc khảo',
        changedCount: 0, overwrittenCount: null, insertedCount: null,
      });
    });
  });

  describe('mapAuditScoreDiffToRow', () => {
    it.each([
      ['tăng', 5, 7.5, 'up'],
      ['giảm', 7.5, 0, 'down'],
      ['bằng nhau', 5, 5, 'same'],
    ])('điểm %s', (_label, beforeRawScore, afterRawScore, delta) => {
      const row = mapAuditScoreDiffToRow(scoreDiff({ beforeRawScore, afterRawScore, maxScore: 10 }), 0);
      expect(row.delta).toBe(delta);
      expect(row.afterScoreText).toBe(`${afterRawScore} / 10`);
    });

    it('chưa có điểm hiển thị "-" chứ không phải 0; thiếu tên thì dùng mã, thiếu cả hai thì "-"', () => {
      const row = mapAuditScoreDiffToRow(scoreDiff({ afterRawScore: 0, studentId: 'st-1', afterUpdatedBy: 'gv.test' }), 4);
      expect(row).toMatchObject({
        key: 'row-4', beforeScoreText: '-', afterScoreText: '0', studentCode: 'st-1', studentName: '-',
        beforeUpdatedBy: '-', afterUpdatedBy: 'gv.test', technicalTooltip: null,
      });
    });
  });
});
