import { HttpErrorResponse } from '@angular/common/http';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { SystemConstant } from '@constants/system.constant';
import { AssessmentStatus, IAssessment } from '@models/assessment/assessment.model';
import { IImportBatch } from '@models/assessment/score-import.model';
import { ISection } from '@models/course/section.model';
import { AssessmentService } from '@services/assessment/assessment.service';
import { ScoreImportService } from '@services/assessment/score-import.service';
import { AuthService } from '@services/auth/auth.service';
import { SectionService } from '@services/course/section.service';
import { ToastrService } from 'ngx-toastr';
import { of, throwError } from 'rxjs';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ScoreImportComponent } from './score-import.component';

// DỮ LIỆU THỬ NGHIỆM
const assessment = (status: AssessmentStatus = 'LOCKED', extra: Partial<IAssessment> = {}): IAssessment => ({
  id: 'ass_1', syllabusId: 'syl_1', sectionId: 'sec_1', code: 'GK', scope: 'SECTION', name: 'Giữa kỳ', status,
  locked: status !== 'DRAFT', cloWeights: [], items: [], ...extra,
});
const section = (extra: Partial<ISection> = {}): ISection => ({
  id: 'sec_1', code: 'CS101-01', courseId: 'c_1', syllabusId: 'syl_1', termId: 'term_1', lecturerIds: ['gv_1'], status: 'OPEN', ...extra,
});
const batch = (status: IImportBatch['status']): IImportBatch => ({
  id: 'batch_1', sectionId: 'sec_1', assessmentId: 'ass_1', fileName: 'diem.csv', status, uploadedBy: 'gv1',
  createdAt: '2026-12-01T00:00:00Z', stats: { totalRows: 2, validRows: 2, errorRows: 0, scoreCount: 4 },
});
const httpError = (status: number, message: string): HttpErrorResponse => new HttpErrorResponse({
  status, error: { status, code: 'X', message, fieldErrors: [] },
});
const csv = new File(['MSSV,Q1'], 'diem.csv');

describe('ScoreImportComponent: chặn quyền và ca lỗi khi nhập điểm (F05b US-21, US-22, US-24)', () => {
  let fixture: ComponentFixture<ScoreImportComponent>;
  let component: ScoreImportComponent;
  let importSvc: Record<
    'createBatch' | 'validateBatch' | 'confirmBatch' | 'rollbackBatch' | 'getErrors' | 'downloadTemplateCsv',
    ReturnType<typeof vi.fn>
  >;
  let toastr: Record<'success' | 'info' | 'error', ReturnType<typeof vi.fn>>;
  let navigate: ReturnType<typeof vi.spyOn>;

  async function setup(options: { roles?: string[]; assessment?: IAssessment; section?: ISection; } = {}): Promise<void> {
    importSvc = {
      createBatch: vi.fn(() => of(batch('UPLOADED'))),
      validateBatch: vi.fn(() => of(batch('VALIDATED'))),
      confirmBatch: vi.fn(() => of(batch('CONFIRMED'))),
      rollbackBatch: vi.fn(() => of(batch('ROLLED_BACK'))),
      getErrors: vi.fn(() => of({ content: [] })),
      downloadTemplateCsv: vi.fn(() => of(new Blob())),
    };
    toastr = { success: vi.fn(), info: vi.fn(), error: vi.fn() };
    await TestBed.configureTestingModule({
      imports: [ScoreImportComponent],
      providers: [
        provideRouter([]),
        { provide: AssessmentService, useValue: { getAssessment: () => of(options.assessment ?? assessment()) } },
        { provide: SectionService, useValue: { getSection: () => of(options.section ?? section()) } },
        { provide: AuthService, useValue: { getRoles: () => options.roles ?? [SystemConstant.ROLE.LECTURER], getUserId: () => 'gv_1' } },
        { provide: ScoreImportService, useValue: importSvc },
        { provide: ToastrService, useValue: toastr },
      ],
    }).compileComponents();
    navigate = vi.spyOn(TestBed.inject(Router), 'navigate').mockResolvedValue(true);
    fixture = TestBed.createComponent(ScoreImportComponent);
    component = fixture.componentInstance;
    fixture.componentRef.setInput('id', 'ass_1');
    fixture.detectChanges();
  }

  describe.each([
    ['bài đánh giá còn ở Bản nháp', { assessment: assessment('DRAFT') }, 'đã khóa cấu trúc'],
    ['lớp đã khóa sổ điểm', { section: section({ status: 'LOCKED' }) }, 'đã khóa sổ điểm'],
    ['giảng viên không phụ trách lớp', { section: section({ lecturerIds: ['gv_khac'] }) }, 'trực tiếp phụ trách'],
    ['chỉ có vai trò Trưởng khoa', { roles: [SystemConstant.ROLE.DEAN] }, 'Chỉ quản trị viên hoặc giảng viên'],
  ])('bị chặn khi %s', (_label, options, reason) => {
    it('không nhận tệp, không tạo lô và không xác nhận dù gọi thẳng vào hàm xử lý', async () => {
      await setup(options);
      component.onFilePicked(csv);
      expect(component.file()).toBeNull();
      expect(component.errorMessage()).toContain(reason);

      component.file.set(csv);
      expect(component.canUploadAndValidate()).toBe(false);
      component.uploadAndValidate();
      component.currentBatch.set(batch('VALIDATED'));
      component.confirmImport();
      expect(importSvc.createBatch).not.toHaveBeenCalled();
      expect(importSvc.confirmBatch).not.toHaveBeenCalled();
      expect(component.errorMessage()).toContain(reason);
    });
  });

  it('bài chưa gắn lớp học phần: báo thiếu thông tin, không tạo lô', async () => {
    await setup({ assessment: assessment('LOCKED', { sectionId: undefined }) });
    component.onFilePicked(csv);
    component.uploadAndValidate();
    expect(component.errorMessage()).toBe('Thiếu thông tin tệp hoặc lớp học phần');
    expect(importSvc.createBatch).not.toHaveBeenCalled();
    expect(component.isLoading()).toBe(false);
  });

  describe('lỗi từ máy chủ', () => {
    beforeEach(async () => {
      await setup();
    });

    it('kiểm tra lô thất bại: hiện lỗi, ở lại bước tải tệp và giữ tệp để thử lại', () => {
      importSvc.validateBatch.mockReturnValue(throwError(() => httpError(422, 'Thiếu cột MSSV.')));
      component.onFilePicked(csv);
      component.uploadAndValidate();
      expect(component.step()).toBe('UPLOAD');
      expect(component.errorMessage()).toBe('Thiếu cột MSSV.');
      expect(component.file()).toBe(csv);
      expect(component.canUploadAndValidate()).toBe(true);
      expect(component.currentBatch()).toBeNull();
    });

    it.each(['HAS_ERRORS', 'UPLOADED', 'CONFIRMED', 'ROLLED_BACK'] as const)(
      'US-24: lô %s không được xác nhận',
      status => {
        component.currentBatch.set(batch(status));
        component.confirmImport();
        expect(importSvc.confirmBatch).not.toHaveBeenCalled();
      },
    );

    it('US-24: xác nhận gặp 409 thì không báo thành công, không rời trang và cho bấm lại', () => {
      importSvc.confirmBatch.mockReturnValue(throwError(() => httpError(409, 'Sinh viên đã có điểm ở bài này.')));
      component.currentBatch.set(batch('VALIDATED'));
      component.confirmImport();
      expect(component.errorMessage()).toBe('Sinh viên đã có điểm ở bài này.');
      expect(component.isSubmitting()).toBe(false);
      expect(toastr.success).not.toHaveBeenCalled();
      expect(navigate).not.toHaveBeenCalled();
    });

    it('tải tệp mẫu thất bại: hiện lỗi và bỏ trạng thái đang tải', () => {
      importSvc.downloadTemplateCsv.mockReturnValue(throwError(() => httpError(404, 'Không tìm thấy bài đánh giá.')));
      component.downloadTemplateCsv('xlsx');
      expect(component.errorMessage()).toBe('Không tìm thấy bài đánh giá.');
      expect(component.isDownloadingTemplate()).toBe(false);
    });
  });

  it('bỏ chọn tệp xóa cả thông báo lỗi cũ và khóa nút kiểm tra', async () => {
    await setup();
    component.onFilePicked(csv);
    component.errorMessage.set('Lỗi cũ');
    component.onFileCleared();
    expect(component.errorMessage()).toBeNull();
    expect(component.canUploadAndValidate()).toBe(false);
  });
});
