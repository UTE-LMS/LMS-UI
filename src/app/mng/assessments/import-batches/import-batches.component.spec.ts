import { HttpErrorResponse } from '@angular/common/http';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { SystemConstant } from '@constants/system.constant';
import { IImportBatch } from '@models/assessment/score-import.model';
import { AssessmentService } from '@services/assessment/assessment.service';
import { ScoreImportService } from '@services/assessment/score-import.service';
import { AuthService } from '@services/auth/auth.service';
import { SectionService } from '@services/course/section.service';
import { NzModalRef, NzModalService } from 'ng-zorro-antd/modal';
import { ToastrService } from 'ngx-toastr';
import { of, throwError } from 'rxjs';
import { beforeEach, describe, expect, it, MockInstance, vi } from 'vitest';
import { ImportBatchesComponent, UNDO_REASON_MAX_LENGTH } from './import-batches.component';

// DỮ LIỆU THỬ NGHIỆM
const batch = (
  id: string,
  status: IImportBatch['status'],
  createdAt: string,
  extra: Partial<IImportBatch> = {},
): IImportBatch => ({
  id, sectionId: 'sec1', assessmentId: 'ass1', fileName: `${id}.csv`, status, uploadedBy: 'gv.test', createdAt,
  stats: { totalRows: 45, validRows: 39, errorRows: 6, scoreCount: 0 },
  ...extra,
});

describe('ImportBatchesComponent (F05b lịch sử nhập điểm)', () => {
  let fixture: ComponentFixture<ImportBatchesComponent>;
  let component: ImportBatchesComponent;
  let importSvc: Record<string, ReturnType<typeof vi.fn>>;
  let authSvc: { getRoles: ReturnType<typeof vi.fn>; getUserId: ReturnType<typeof vi.fn>; };
  let confirmSpy: MockInstance<NzModalService['confirm']>;

  beforeEach(async () => {
    authSvc = {
      getRoles: vi.fn(() => [SystemConstant.ROLE.LECTURER]),
      getUserId: vi.fn(() => 'gv1'),
    };
    importSvc = {
      listBatches: vi.fn(() => of([
        batch('b1', 'CONFIRMED', '2026-10-28T09:40:00Z', { reimportPolicy: 'OVERWRITE', reason: 'Phúc khảo bài thi giữa kỳ' }),
        batch('b2', 'HAS_ERRORS', '2026-10-28T09:12:00Z', { reimportPolicy: 'REJECT_ON_CONFLICT' }),
        batch('b3', 'ROLLED_BACK', '2026-10-29T08:00:00Z'),
      ])),
      getErrors: vi.fn(() => of({
        content: [{ rowNumber: 7, column: 'Q1', errorType: 'SCORE_OUT_OF_RANGE', rawValue: '4', message: 'Vượt tối đa' }],
        page: 0, size: 50, totalElements: 1, totalPages: 1, last: true,
      })),
      rollbackBatch: vi.fn((id: string) => of(batch(id, 'ROLLED_BACK', '2026-10-28T09:12:00Z'))),
    };
    await TestBed.configureTestingModule({
      imports: [ImportBatchesComponent],
      providers: [
        provideRouter([]),
        { provide: AssessmentService, useValue: { getAssessment: () => of({ id: 'ass1', sectionId: 'sec1', name: 'Giữa kỳ' }) } },
        { provide: SectionService, useValue: { getSection: () => of({ id: 'sec1', code: 'CS101-01', courseId: 'c1', syllabusId: 'sy1', termId: 't1', lecturerIds: ['gv1'], status: 'OPEN' }) } },
        { provide: ScoreImportService, useValue: importSvc },
        { provide: AuthService, useValue: authSvc },
        { provide: ToastrService, useValue: { success: vi.fn(), error: vi.fn() } },
      ],
    }).compileComponents();
    fixture = TestBed.createComponent(ImportBatchesComponent);
    component = fixture.componentInstance;
    // Giữ NzModalService thật để mở được <nz-modal>; chỉ thay confirm bằng việc bấm đồng ý ngay.
    confirmSpy = vi.spyOn(fixture.debugElement.injector.get(NzModalService), 'confirm')
      .mockImplementation(options => {
        (options?.nzOnOk as () => void)();
        return {} as NzModalRef;
      });
    fixture.componentRef.setInput('id', 'ass1');
    fixture.detectChanges();
  });

  it('tải theo lớp + bài của bài đánh giá và xếp mới nhất lên đầu', () => {
    expect(importSvc['listBatches']).toHaveBeenCalledWith('sec1', 'ass1');
    expect(component.sortedBatches().map(b => b.id)).toEqual(['b3', 'b1', 'b2']);
  });

  it('chỉ cho hủy lần nhập chưa lưu (khớp rollbackBatch của backend)', () => {
    expect(component.canRollback(batch('x', 'HAS_ERRORS', ''))).toBe(true);
    expect(component.canRollback(batch('x', 'VALIDATED', ''))).toBe(true);
    expect(component.canRollback(batch('x', 'CONFIRMED', ''))).toBe(false);
    expect(component.canRollback(batch('x', 'ROLLED_BACK', ''))).toBe(false);
  });

  it('chọn lần nhập thì tải lỗi theo dòng/cột (trang 0)', () => {
    component.select(component.sortedBatches()[2]);
    expect(importSvc['getErrors']).toHaveBeenCalledWith('b2', 0, 50);
    expect(component.visibleErrors()[0].rowNumber).toBe(7);
  });

  it('hủy lần nhập phải qua hộp xác nhận rồi cập nhật trạng thái', () => {
    const b2 = component.sortedBatches()[2];
    component.confirmRollback(b2);
    expect(confirmSpy).toHaveBeenCalled();
    expect(importSvc['rollbackBatch']).toHaveBeenCalledWith('b2');
    expect(component.batches().find(b => b.id === 'b2')?.status).toBe('ROLLED_BACK');
  });

  it('không dùng hộp xác nhận hủy (không lý do) cho lần nhập đã lưu', () => {
    component.confirmRollback(component.sortedBatches()[1]);
    expect(confirmSpy).not.toHaveBeenCalled();
  });

  describe('US-24/AC-4: gỡ lần nhập đã lưu (ADR 0027)', () => {
    const openUndoOfB1 = (): void => {
      component.select(component.sortedBatches()[1]);
      fixture.detectChanges();
      (fixture.nativeElement as HTMLElement).querySelector<HTMLButtonElement>('#btnUndoBatch')?.click();
      fixture.detectChanges();
    };
    const submitButton = (): HTMLButtonElement | null => document.querySelector('#btnSubmitUndo');

    it('chỉ hiện nút gỡ cho lần nhập đã lưu và người quản lý được lô', () => {
      expect(component.canUndo(batch('x', 'CONFIRMED', ''))).toBe(true);
      expect(component.canUndo(batch('x', 'VALIDATED', ''))).toBe(false);
      expect(component.canUndo(batch('x', 'ROLLED_BACK', ''))).toBe(false);
      component.roles.set([SystemConstant.ROLE.DEAN]);
      expect(component.canUndo(batch('x', 'CONFIRMED', ''))).toBe(false);
    });

    it('hộp thoại nêu hậu quả và số điểm bị xóa/khôi phục', () => {
      component.batches.update(list => list.map(b => (b.id === 'b1'
        ? { ...b, stats: { totalRows: 3, validRows: 3, errorRows: 0, scoreCount: 6, insertedCount: 2, overwrittenCount: 4 } }
        : b)));
      openUndoOfB1();
      const text = document.querySelector('.ant-modal-body')?.textContent ?? '';
      expect(text).toContain('b1.csv');
      expect(text).toContain('2 điểm do lần nhập này thêm mới sẽ bị xóa');
      expect(text).toContain('4 điểm bị lần nhập này ghi đè sẽ trở về giá trị ngay trước đó');
    });

    it('bắt buộc lý do 1-500 ký tự mới gửi được', () => {
      openUndoOfB1();
      expect(submitButton()?.disabled).toBe(true);
      for (const bad of ['', '   ', 'a'.repeat(UNDO_REASON_MAX_LENGTH + 1)]) {
        component.undoReason.set(bad);
        component.submitUndo();
      }
      expect(importSvc['rollbackBatch']).not.toHaveBeenCalled();

      component.undoReason.set('  Nhập nhầm tệp  ');
      fixture.detectChanges();
      expect(submitButton()?.disabled).toBe(false);
      submitButton()?.click();
      expect(importSvc['rollbackBatch']).toHaveBeenCalledExactlyOnceWith('b1', 'Nhập nhầm tệp');
    });

    it('gỡ xong thì đóng hộp thoại, đổi trạng thái và giữ tên người thực hiện', () => {
      component.batches.update(list => list.map(b => (b.id === 'b1' ? { ...b, uploadedByName: 'GV Thử nghiệm' } : b)));
      openUndoOfB1();
      component.undoReason.set('Nhập nhầm tệp');
      component.submitUndo();
      const b1 = component.batches().find(b => b.id === 'b1');
      expect(component.undoTarget()).toBeNull();
      expect(b1?.status).toBe('ROLLED_BACK');
      expect(b1?.uploadedByName).toBe('GV Thử nghiệm');
      expect(component.selected()?.status).toBe('ROLLED_BACK');
    });

    it('máy chủ từ chối thì hiện đúng thông điệp trong hộp thoại, không đổi trạng thái', () => {
      const message = '[SCORES_USED_IN_OFFICIAL_RUN] Điểm của lần nhập này đã dùng trong lượt đo lường chính thức';
      importSvc['rollbackBatch'].mockReturnValue(throwError(() => new HttpErrorResponse({
        status: 422, error: { status: 422, code: 'BUSINESS_RULE_VIOLATION', message },
      })));
      openUndoOfB1();
      component.undoReason.set('Nhập nhầm tệp');
      component.submitUndo();
      fixture.detectChanges();
      expect(document.querySelector('.ant-modal-body [role="alert"]')?.textContent).toContain(message);
      expect(component.undoTarget()?.id).toBe('b1');
      expect(component.batches().find(b => b.id === 'b1')?.status).toBe('CONFIRMED');
    });

    it('lớp khóa sổ điểm thì vô hiệu nút gỡ và giải thích', () => {
      component.section.update(s => (s ? { ...s, status: 'LOCKED' } : s));
      openUndoOfB1();
      expect(component.undoTarget()).toBeNull();
      const host = fixture.nativeElement as HTMLElement;
      expect(host.querySelector<HTMLButtonElement>('#btnUndoBatch')?.disabled).toBe(true);
      expect(host.textContent).toContain('Lớp đã khóa sổ điểm nên không gỡ được');
    });
  });

  it('hiển thị nhãn chính sách Ghi đè và lý do trong danh sách và khung chi tiết', () => {
    const text = (fixture.nativeElement as HTMLElement).textContent ?? '';
    expect(text).toContain('Ghi đè / sửa điểm');
    expect(text).toContain('Phúc khảo bài thi giữa kỳ');

    component.select(component.sortedBatches()[1]);
    fixture.detectChanges();
    const detailText = (fixture.nativeElement as HTMLElement).querySelector('dl')?.textContent ?? '';
    expect(detailText).toContain('Ghi đè / sửa điểm');
    expect(detailText).toContain('Phúc khảo bài thi giữa kỳ');
  });

  it('vai trò ADMIN có quyền quản lý lô nhập điểm; DEAN / VICE_DEAN không có quyền hủy lô hoặc thấy nút Nhập điểm mới', () => {
    component.roles.set([SystemConstant.ROLE.ADMIN]);
    fixture.detectChanges();
    expect(component.canManageBatches()).toBe(true);
    expect(component.canRollback(batch('x', 'HAS_ERRORS', ''))).toBe(true);
    expect((fixture.nativeElement as HTMLElement).textContent ?? '').toContain('Nhập điểm mới');

    component.roles.set([SystemConstant.ROLE.DEAN]);
    fixture.detectChanges();
    expect(component.isLecturer()).toBe(false);
    expect(component.canManageBatches()).toBe(false);
    expect(component.canRollback(batch('x', 'HAS_ERRORS', ''))).toBe(false);
    expect((fixture.nativeElement as HTMLElement).textContent ?? '').not.toContain('Nhập điểm mới');
  });

  it('DEAN / VICE_DEAN kiêm LECTURER chỉ thao tác lô nhập điểm trên lớp mình phụ trách, bị ẩn trên lớp GV khác', () => {
    component.roles.set([SystemConstant.ROLE.DEAN, SystemConstant.ROLE.LECTURER]);
    component.currentUserId.set('gv1');
    component.section.set({
      id: 'sec1', code: 'CS101-01', courseId: 'c1', syllabusId: 'sy1', termId: 't1',
      lecturerIds: ['gv1'], status: 'OPEN',
    });
    fixture.detectChanges();
    expect(component.canManageBatches()).toBe(true);
    expect(component.canRollback(batch('x', 'HAS_ERRORS', ''))).toBe(true);

    component.section.set({
      id: 'sec1', code: 'CS101-01', courseId: 'c1', syllabusId: 'sy1', termId: 't1',
      lecturerIds: ['gv_other'], status: 'OPEN',
    });
    fixture.detectChanges();
    expect(component.canManageBatches()).toBe(false);
    expect(component.canRollback(batch('x', 'HAS_ERRORS', ''))).toBe(false);
  });
});
