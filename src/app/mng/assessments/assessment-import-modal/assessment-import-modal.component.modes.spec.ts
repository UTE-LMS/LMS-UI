import { HttpErrorResponse } from '@angular/common/http';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { IAssessment, IAssessmentImportPreview } from '@models/assessment/assessment.model';
import { AssessmentService } from '@services/assessment/assessment.service';
import { ToastrService } from 'ngx-toastr';
import { of, Subject, throwError } from 'rxjs';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { AssessmentImportModalComponent, AssessmentImportMode } from './assessment-import-modal.component';

// DỮ LIỆU THỬ NGHIỆM
const preview: IAssessmentImportPreview = {
  syllabusId: 'syl1',
  scope: 'SECTION',
  code: 'KT1',
  name: 'Kiểm tra 1',
  chapterIds: [],
  items: [{ code: 'C1', bloomLevel: 2, outcomeMappings: [{ cloId: 'clo1', maxScore: 5 }] }],
  cloWeights: [{ cloId: 'clo1', weight: 0.5 }],
  coverageSummary: {
    totalItemsSum: 5,
    byClo: [{ cloId: 'clo1', cloCode: 'CLO1', points: 5, percentage: 100 }],
    byBloom: [{ bloomLevel: 2, questionCount: 1, points: 5, percentage: 100 }],
  },
  warnings: [],
} as unknown as IAssessmentImportPreview;

const saved = {
  id: 'a1', syllabusId: 'syl1', code: 'KT1', name: 'Kiểm tra 1', scope: 'SECTION', status: 'DRAFT', locked: false,
  cloWeights: [], items: [],
} as unknown as IAssessment;

const file = new File(['data'], 'ma-tran.xlsx');

describe('AssessmentImportModalComponent: ba chế độ nhập và ca âm (F04 US-15)', () => {
  let fixture: ComponentFixture<AssessmentImportModalComponent>;
  let component: AssessmentImportModalComponent;
  let svc: Record<
    'downloadImportTemplate' | 'previewSectionImport' | 'importSectionAssessment' | 'previewTemplateImport'
    | 'importTemplateAssessment' | 'previewItemsImport' | 'importItems',
    ReturnType<typeof vi.fn>
  >;
  let alert: Record<'success' | 'error' | 'warning', ReturnType<typeof vi.fn>>;
  let imported: IAssessment[];
  let visibleChanges: boolean[];

  async function setup(mode: AssessmentImportMode, inputs: Record<string, unknown> = {}): Promise<void> {
    svc = {
      downloadImportTemplate: vi.fn(() => of(new Blob())),
      previewSectionImport: vi.fn(() => of(preview)),
      importSectionAssessment: vi.fn(() => of(saved)),
      previewTemplateImport: vi.fn(() => of(preview)),
      importTemplateAssessment: vi.fn(() => of(saved)),
      previewItemsImport: vi.fn(() => of(preview)),
      importItems: vi.fn(() => of(saved)),
    };
    alert = { success: vi.fn(), error: vi.fn(), warning: vi.fn() };
    imported = [];
    visibleChanges = [];
    await TestBed.configureTestingModule({
      imports: [AssessmentImportModalComponent],
      providers: [
        { provide: AssessmentService, useValue: svc },
        { provide: ToastrService, useValue: alert },
      ],
    }).compileComponents();
    fixture = TestBed.createComponent(AssessmentImportModalComponent);
    component = fixture.componentInstance;
    component.imported.subscribe(a => imported.push(a));
    component.visibleChange.subscribe(v => visibleChanges.push(v));
    fixture.componentRef.setInput('mode', mode);
    for (const [key, value] of Object.entries(inputs)) {
      fixture.componentRef.setInput(key, value);
    }
    fixture.componentRef.setInput('isVisible', true);
    fixture.detectChanges();
  }

  describe('chế độ ITEMS (thay ma trận của bài có sẵn)', () => {
    it('không đòi mã và tên bài; gửi mã bài và các chương đã chọn sẵn, rồi phát imported và đóng modal', async () => {
      await setup('ITEMS', { assessmentId: 'a1', presetChapterIds: ['ch1'] });
      component.onFilePicked(file);
      component.runPreview();
      expect(svc.previewItemsImport).toHaveBeenCalledWith('a1', file, ['ch1'], null);
      expect(component.step()).toBe(2);
      expect(component.cloCodes().get('clo1')).toBe('CLO1');

      component.confirmSave();
      expect(svc.importItems).toHaveBeenCalledWith('a1', file, ['ch1'], null);
      expect(alert.success).toHaveBeenCalledTimes(1);
      expect(imported).toEqual([saved]);
      expect(visibleChanges).toEqual([false]);
    });

    it('thiếu mã bài: báo lỗi và không gọi API', async () => {
      await setup('ITEMS');
      component.onFilePicked(file);
      component.runPreview();
      expect(component.errorMessage()).toBe('Thiếu thông tin lớp học phần, đề cương hoặc bài đánh giá.');
      component.confirmSave();
      expect(component.errorMessage()).toBe('Thiếu thông tin để lưu bài đánh giá.');
      expect(svc.previewItemsImport).not.toHaveBeenCalled();
      expect(svc.importItems).not.toHaveBeenCalled();
    });
  });

  it('chế độ TEMPLATE gửi theo đề cương với thông tin chung đã cắt khoảng trắng, bỏ trường để trống', async () => {
    await setup('TEMPLATE', { syllabusId: 'syl1' });
    component.form.patchValue({ code: 'KT1', name: '  Kiểm tra 1 ', type: 'MIDTERM', scheduledDate: '2026-12-20' });
    component.onFilePicked(file);
    component.runPreview();
    const meta = {
      code: 'KT1', name: 'Kiểm tra 1', type: 'MIDTERM', phase: undefined, scheduledAt: '2026-12-20T00:00:00Z', chapterIds: [],
    };
    expect(svc.previewTemplateImport).toHaveBeenCalledWith('syl1', meta, file, null);
    component.confirmSave();
    expect(svc.importTemplateAssessment).toHaveBeenCalledWith('syl1', meta, file, null);
    expect(svc.importSectionAssessment).not.toHaveBeenCalled();
  });

  describe('ca âm ở chế độ SECTION', () => {
    beforeEach(async () => {
      await setup('SECTION', { sectionId: 'sec1', syllabusId: 'syl1' });
    });

    it('chưa chọn tệp hoặc thiếu mã, tên: không gọi API và đánh dấu ô lỗi', () => {
      component.runPreview();
      expect(component.errorMessage()).toContain('Vui lòng chọn tệp');

      component.onFilePicked(file);
      component.form.patchValue({ code: 'mã có dấu', name: '' });
      component.runPreview();
      expect(component.form.controls.code.invalid).toBe(true);
      expect(component.form.controls.name.touched).toBe(true);
      expect(svc.previewSectionImport).not.toHaveBeenCalled();
    });

    it('chọn tệp sai định dạng sau tệp đúng: xóa tệp cũ để không gửi nhầm', () => {
      component.onFilePicked(file);
      component.onFilePicked(new File(['x'], 'ma-tran.pdf'));
      expect(component.selectedFile()).toBeNull();
      expect(component.errorMessage()).not.toBeNull();
    });

    it('ô chọn tệp báo lỗi kiểm tra: bỏ tệp đang giữ của đúng ô đó', () => {
      component.onFilePicked(file);
      component.onCloWeightsFilePicked(new File(['w'], 'trong-so.csv'));
      component.onCloWeightsValidationError('Tệp trọng số rỗng.');
      expect(component.selectedCloWeightsFile()).toBeNull();
      expect(component.selectedFile()).toBe(file);

      component.onFileValidationError('Tệp ma trận rỗng.');
      expect(component.selectedFile()).toBeNull();
      expect(component.errorMessage()).toBe('Tệp ma trận rỗng.');
    });

    it('lỗi khi lưu: ở lại bước 2 với thông điệp backend, không phát imported, quay lại bước 1 thì xóa lỗi', () => {
      svc.importSectionAssessment.mockReturnValue(throwError(() => new HttpErrorResponse({
        status: 409, error: { status: 409, code: 'DUPLICATE', message: 'Mã bài KT1 đã tồn tại trong lớp.' },
      })));
      component.form.patchValue({ code: 'KT1', name: 'Kiểm tra 1' });
      component.onFilePicked(file);
      component.runPreview();
      component.confirmSave();

      expect(component.errorMessage()).toBe('Mã bài KT1 đã tồn tại trong lớp.');
      expect(component.step()).toBe(2);
      expect(component.isSaving()).toBe(false);
      expect(imported).toEqual([]);
      expect(visibleChanges).toEqual([]);

      component.backToStep1();
      expect(component.step()).toBe(1);
      expect(component.errorMessage()).toBeNull();
      expect(component.selectedFile()).toBe(file);
    });

    it('đang lưu: bấm Lưu lần hai không gửi thêm, không đóng và không quay lại được', () => {
      const pending = new Subject<IAssessment>();
      svc.importSectionAssessment.mockReturnValue(pending);
      component.form.patchValue({ code: 'KT1', name: 'Kiểm tra 1' });
      component.onFilePicked(file);
      component.runPreview();
      component.confirmSave();
      component.confirmSave();
      component.handleCancel();
      component.backToStep1();
      expect(svc.importSectionAssessment).toHaveBeenCalledTimes(1);
      expect(visibleChanges).toEqual([]);
      expect(component.step()).toBe(2);

      pending.next(saved);
      expect(visibleChanges).toEqual([false]);
    });

    it('tệp bị bỏ sau bước xem trước: quay về bước 1 thay vì gửi yêu cầu không có tệp', () => {
      component.form.patchValue({ code: 'KT1', name: 'Kiểm tra 1' });
      component.onFilePicked(file);
      component.runPreview();
      component.onFileCleared();
      component.confirmSave();
      expect(component.step()).toBe(1);
      expect(component.errorMessage()).toContain('chọn lại tệp');
      expect(svc.importSectionAssessment).not.toHaveBeenCalled();
    });
  });

  it('thiếu đề cương thì không tải tệp mẫu; tải lỗi thì hiện thông điệp trong modal', async () => {
    await setup('SECTION', { sectionId: 'sec1' });
    component.downloadTemplate('xlsx');
    expect(svc.downloadImportTemplate).not.toHaveBeenCalled();
    expect(component.errorMessage()).toBe('Thiếu thông tin đề cương để tải tệp mẫu.');

    fixture.componentRef.setInput('syllabusId', 'syl1');
    svc.downloadImportTemplate.mockReturnValue(throwError(() => new HttpErrorResponse({
      status: 404, error: { status: 404, code: 'NOT_FOUND', message: 'Không tìm thấy đề cương.' },
    })));
    component.downloadTemplate('xlsx');
    expect(component.errorMessage()).toBe('Không tìm thấy đề cương.');
  });
});
