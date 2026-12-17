import { registerLocaleData } from '@angular/common';
import localeVi from '@angular/common/locales/vi';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { IAuditLog } from '@models/common/audit-log.model';
import { AuditLogService } from '@services/user/audit-log.service';
import { AuthService } from '@services/auth/auth.service';
import { FacultyService } from '@services/faculty/faculty.service';
import { UserService } from '@services/user/user.service';
import { vi as viDate } from 'date-fns/locale';
import { NZ_DATE_LOCALE, NZ_I18N, vi_VN } from 'ng-zorro-antd/i18n';
import { of, throwError } from 'rxjs';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { buildDiff, ListAuditLogsComponent } from './list-audit-logs.component';

// DỮ LIỆU THỬ NGHIỆM
const log: IAuditLog = {
  id: 'a1', at: '2026-10-27T09:12:00Z', userId: 'u1', username: 'gv.test', actorFullName: 'Giảng viên Thử', action: 'SCORE_UPDATE',
  entity: { collection: 'scores', id: 's1' }, before: { value: 1.5, note: 'x' }, after: { value: 2.5, note: 'x' },
  reason: 'Phúc khảo', ip: '10.0.0.1',
};
const page = (content: IAuditLog[]) => ({ content, page: 0, size: 10, totalElements: content.length, totalPages: 1, last: true });

registerLocaleData(localeVi);

describe('ListAuditLogsComponent (F01 nhật ký thao tác)', () => {
  let fixture: ComponentFixture<ListAuditLogsComponent>;
  let component: ListAuditLogsComponent;
  let auditSvc: {
    filter: ReturnType<typeof vi.fn>;
    getScoreDiffs: ReturnType<typeof vi.fn>;
  };
  let userSvc: { filter: ReturnType<typeof vi.fn>; getById: ReturnType<typeof vi.fn>; };
  let facultySvc: { getFaculties: ReturnType<typeof vi.fn>; getFacultyById: ReturnType<typeof vi.fn>; };
  let roles: string[];

  beforeEach(async () => {
    roles = ['ADMIN'];
    auditSvc = {
      filter: vi.fn(() => of(page([log]))),
      getScoreDiffs: vi.fn(() => of({ content: [], page: 0, size: 50, totalElements: 0, totalPages: 0, last: true })),
    };
    userSvc = {
      filter: vi.fn(() => of({ ...page([]), content: [{ id: 'u1', username: 'gv.test', fullName: 'Giảng viên Thử' }] })),
      getById: vi.fn(),
    };
    facultySvc = {
      getFaculties: vi.fn(() => of({ ...page([]), content: [{ id: 'fac_1', code: 'FIT', name: 'Khoa CNTT', status: 'ACTIVE' }] })),
      getFacultyById: vi.fn(),
    };
    await TestBed.configureTestingModule({
      imports: [ListAuditLogsComponent],
      providers: [
        // nz-date-picker cần locale như core.providers.ts của ứng dụng
        { provide: NZ_I18N, useValue: vi_VN },
        { provide: NZ_DATE_LOCALE, useValue: viDate },
        { provide: AuditLogService, useValue: auditSvc },
        { provide: UserService, useValue: userSvc },
        { provide: FacultyService, useValue: facultySvc },
        { provide: AuthService, useValue: { getRoles: () => roles } },
      ],
    }).compileComponents();
    fixture = TestBed.createComponent(ListAuditLogsComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('tải trang đầu (page 0), đọc username trực tiếp từ DTO và không gọi UserService lúc khởi tạo', () => {
    expect(auditSvc.filter).toHaveBeenCalledWith({}, 0, 10);
    expect(userSvc.filter).not.toHaveBeenCalled();
    expect(component.actorLabel(log)).toBe('gv.test');
    expect(component.actorLabel({ userId: null, username: null, actorFullName: null })).toBe('Hệ thống');
    expect(component.actorLabel({ userId: 'khong-co', username: null, actorFullName: null })).toBe('khong-co');

    component.userSelect.onOpenChange(true);
    expect(userSvc.filter).toHaveBeenCalledWith(0, 20);
  });

  it('chặn khoảng thời gian ngược và không gọi API', () => {
    auditSvc.filter.mockClear();
    component.fromDate.set(new Date('2026-11-02T00:00:00Z'));
    component.toDate.set(new Date('2026-11-01T00:00:00Z'));
    component.search();
    expect(component.rangeError()).not.toBe('');
    expect(auditSvc.filter).not.toHaveBeenCalled();
  });

  it('áp dụng bộ lọc với thời điểm dạng ISO', () => {
    component.fromDate.set(new Date('2026-11-01T00:00:00Z'));
    component.search();
    fixture.detectChanges();
    expect(auditSvc.filter).toHaveBeenLastCalledWith(expect.objectContaining({ from: '2026-11-01T00:00:00.000Z' }), 0, 10);
  });

  it('so sánh trước/sau đánh dấu đúng trường thay đổi', () => {
    const rows = buildDiff(log);
    expect(rows.find(r => r.key === 'value')?.changed).toBe(true);
    expect(rows.find(r => r.key === 'note')?.changed).toBe(false);
    expect(buildDiff({ ...log, before: null, after: null })).toEqual([]);
  });

  it('lỗi tải hiển thị nút thử lại', () => {
    auditSvc.filter.mockReturnValue(throwError(() => new Error('mất mạng')));
    component.manager.triggerReload();
    fixture.detectChanges();
    expect((fixture.nativeElement as HTMLElement).textContent).toContain('Thử lại');
  });

  it('DEAN và VICE_DEAN không thấy bộ lọc người thực hiện/Khoa và không bao giờ gọi UserService', () => {
    roles = ['DEAN'];
    const deanFixture = TestBed.createComponent(ListAuditLogsComponent);
    const deanComp = deanFixture.componentInstance;
    deanFixture.detectChanges();

    expect(deanComp.isAdmin()).toBe(false);
    deanComp.userSelect.onOpenChange(true);
    deanComp.facultySelect.onOpenChange(true);
    expect(userSvc.filter).not.toHaveBeenCalled();
    expect(facultySvc.getFaculties).not.toHaveBeenCalled();
  });

  it('định dạng nhãn trường tiếng Việt, enum, boolean, mảng và làm phẳng object lồng nhau (không in JSON)', () => {
    const termLog: IAuditLog = {
      ...log,
      id: 'a2',
      action: 'STATUS_CHANGE',
      entity: { collection: 'terms', id: 't1' },
      before: { status: 'OPEN', active: true, roles: ['ADMIN', 'LECTURER'], scopeRef: { termId: 't1' } },
      after: { status: 'CLOSED', active: false, roles: ['LECTURER'], scopeRef: { termId: 't2' } },
    };
    const rows = buildDiff(termLog);

    expect(rows.find(r => r.key === 'status')).toMatchObject({
      label: 'Trạng thái',
      beforeText: 'Đang mở',
      afterText: 'Đã đóng',
      changed: true,
    });
    expect(rows.find(r => r.key === 'active')).toMatchObject({
      label: 'Đang hoạt động',
      beforeText: 'Có',
      afterText: 'Không',
      changed: true,
    });
    expect(rows.find(r => r.key === 'roles')).toMatchObject({
      label: 'Vai trò',
      beforeText: 'Quản trị viên, Giảng viên',
      afterText: 'Giảng viên',
      changed: true,
    });
    expect(rows.find(r => r.key === 'scopeRef.termId')).toMatchObject({
      label: 'Tham chiếu phạm vi › Học kỳ',
      beforeText: 't1',
      afterText: 't2',
      changed: true,
    });
  });

  it('mặc định chỉ hiện trường thay đổi khi có cả before/after, cho phép bật hiện tất cả; CREATE hiện toàn bộ', () => {
    component.toggleDetail(log);
    fixture.detectChanges();

    expect(component.hasBothSnapshots()).toBe(true);
    expect(component.showOnlyChanged()).toBe(true);
    expect(component.visibleDiffRows().map(r => r.key)).toEqual(['value']);
    const el = fixture.nativeElement as HTMLElement;
    expect(el.textContent).toContain('Giá trị');
    expect(el.textContent).toContain('Hiện tất cả (2)');
    expect(el.textContent).not.toContain('"x"');

    component.showOnlyChanged.set(false);
    fixture.detectChanges();
    expect(component.visibleDiffRows().map(r => r.key)).toEqual(['value', 'note']);

    component.toggleDetail({ ...log, id: 'a-create', before: null, after: { code: 'CS101', name: 'Tin học' } });
    fixture.detectChanges();
    expect(component.hasBothSnapshots()).toBe(false);
    expect(component.visibleDiffRows().map(r => r.key)).toEqual(['code', 'name']);
  });

  it('SCORE_UPDATE mới: hiển thị tóm tắt và gọi lazy GET /score-diffs phân trang + ẩn ObjectId kỹ thuật', () => {
    const scoreLog: IAuditLog = {
      id: 'a-score-new',
      at: '2026-12-15T04:00:00Z',
      userId: 'u2',
      username: 'gv.moi',
      actorFullName: 'Nguyễn Văn Mới',
      action: 'SCORE_UPDATE',
      entity: { collection: 'assessments', id: 'ass1' },
      before: {
        sectionCode: 'CS101-01',
        assessmentCode: 'GK',
        assessmentName: 'Giữa kỳ',
        fileName: 'phuc-khao-gk.xlsx',
        batchId: 'batch-obj-123',
        overwrittenCount: 3,
        changedCount: 2,
        insertedCount: 1,
      },
      after: {
        sectionCode: 'CS101-01',
        assessmentCode: 'GK',
        assessmentName: 'Giữa kỳ',
        fileName: 'phuc-khao-gk.xlsx',
        batchId: 'batch-obj-123',
        overwrittenCount: 3,
        changedCount: 2,
        insertedCount: 1,
      },
      reason: 'Phúc khảo giữa kỳ',
      ip: '10.0.0.2',
    };

    auditSvc.getScoreDiffs.mockReturnValue(of({
      content: [
        {
          scoreId: 'sc-1',
          studentId: 'stu-obj-1',
          studentCode: '22110123',
          studentName: 'Nguyễn Văn A',
          itemId: 'item-obj-1',
          itemCode: 'Q1',
          cloId: 'clo-obj-1',
          cloCode: 'CLO1',
          maxScore: 5.0,
          beforeRawScore: 3.0,
          afterRawScore: 4.5,
          beforeUpdatedBy: 'user-obj-old-1',
          beforeUpdatedByName: 'Trần Văn Cũ',
          afterUpdatedBy: 'user-obj-new-1',
          afterUpdatedByName: 'Nguyễn Văn Mới',
        },
        {
          scoreId: 'sc-2',
          studentId: 'stu-obj-2',
          studentCode: '22110456',
          studentName: 'Lê Thị B',
          itemId: 'item-obj-2',
          itemCode: 'Q2',
          cloId: 'clo-obj-2',
          cloCode: 'CLO2',
          maxScore: 5.0,
          beforeRawScore: 4.0,
          afterRawScore: 2.5,
          beforeUpdatedBy: 'user-obj-old-2',
          beforeUpdatedByName: 'Phạm Văn Cũ',
          afterUpdatedBy: 'user-obj-new-2',
          afterUpdatedByName: 'Nguyễn Văn Mới',
        },
      ],
      page: 0,
      size: 50,
      totalElements: 2,
      totalPages: 1,
      last: true,
    }));

    component.toggleDetail(scoreLog);
    fixture.detectChanges();

    expect(auditSvc.getScoreDiffs).toHaveBeenCalledWith('a-score-new', 0, 50, {
      search: '',
      cloCode: '',
      itemCode: '',
    });
    expect(component.scoreDiffRows().map(r => [r.studentCode, r.beforeScoreText, r.afterScoreText, r.delta])).toEqual([
      ['22110123', '3 / 5', '4.5 / 5', 'up'],
      ['22110456', '4 / 5', '2.5 / 5', 'down'],
    ]);

    const text = (fixture.nativeElement as HTMLElement).textContent ?? '';
    expect(text).toContain('CS101-01');
    expect(text).toContain('GK - Giữa kỳ');
    expect(text).toContain('phuc-khao-gk.xlsx');
    expect(text).toContain('Phúc khảo giữa kỳ');
    expect(text).toContain('Số ô đổi điểm: 2');
    expect(text).toContain('Tổng ghi đè: 3');
    expect(text).toContain('Thêm mới: 1');
    expect(text).toContain('22110123');
    expect(text).toContain('Nguyễn Văn A');
    expect(text).toContain('Trần Văn Cũ → Nguyễn Văn Mới');
    expect(text).not.toContain('batch-obj-123');
    expect(text).not.toContain('stu-obj-1');
    expect(text).not.toContain('item-obj-1');
    expect(text).not.toContain('clo-obj-1');
    expect(text).not.toContain('user-obj-old-1');
    expect(text).not.toContain('sc-1');

    // Kiểm tra lọc và phân trang score-diffs
    component.scoreDiffSearch.set('22110123');
    component.scoreDiffCloCode.set('CLO1');
    component.applyScoreDiffFilter();
    expect(auditSvc.getScoreDiffs).toHaveBeenLastCalledWith('a-score-new', 0, 50, {
      search: '22110123',
      cloCode: 'CLO1',
      itemCode: '',
    });

    component.onScoreDiffPaginateChange({ currentPage: 2, limit: 50, totalPage: 3, totalItem: 120, data: [] });
    expect(auditSvc.getScoreDiffs).toHaveBeenLastCalledWith('a-score-new', 1, 50, {
      search: '22110123',
      cloCode: 'CLO1',
      itemCode: '',
    });
  });

  it('SCORE_UPDATE rỗng (changedCount = 0) hiện thông báo không có ô điểm nào thay đổi', () => {
    auditSvc.getScoreDiffs.mockReturnValue(of({ content: [], page: 0, size: 50, totalElements: 0, totalPages: 0, last: true }));
    component.toggleDetail({
      ...log,
      id: 'a-score-empty',
      action: 'SCORE_UPDATE',
      before: { sectionCode: 'CS101-01', overwrittenCount: 5, changedCount: 0 },
      after: { sectionCode: 'CS101-01', overwrittenCount: 5, changedCount: 0 },
    });
    fixture.detectChanges();

    const text = (fixture.nativeElement as HTMLElement).textContent ?? '';
    expect(text).toContain('Ghi đè lại dữ liệu nhưng không có ô điểm nào thay đổi giá trị.');
  });

  it('SCORE_UPDATE khi tải score-diffs lỗi: hiển thị ErrorStateComponent cho phép thử lại', () => {
    auditSvc.getScoreDiffs.mockReturnValue(throwError(() => new Error('Network error')));
    component.toggleDetail({
      ...log,
      id: 'a-score-err',
      action: 'SCORE_UPDATE',
      before: { sectionCode: 'CS101-01', changedCount: 10 },
      after: { sectionCode: 'CS101-01', changedCount: 10 },
    });
    fixture.detectChanges();

    expect(component.scoreDiffError()).not.toBeNull();
    expect(component.scoreDiffRows()).toEqual([]);
  });
});
