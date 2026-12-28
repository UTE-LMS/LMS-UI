import { HttpErrorResponse } from '@angular/common/http';
import { ISyllabusCsvImportResponse } from '@models/course/syllabus.model';
import { SyllabusService } from '@services/course/syllabus.service';
import { TermService } from '@services/course/term.service';
import { ToastrService } from 'ngx-toastr';
import { of, Subject, throwError } from 'rxjs';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { createSyllabusImportController, ISyllabusImportController } from './syllabus-import.controller';

// DỮ LIỆU THỬ NGHIỆM
const response = { version: '2026-v1', cloCount: 2, chapterCount: 3 } as unknown as ISyllabusCsvImportResponse;
const xlsx = new File(['data'], 'de-cuong.xlsx');
const closCsv = new File(['cloCode'], 'clos.csv');
const chaptersCsv = new File(['code'], 'chapters.csv');
const pick = (file?: File): Event => ({ target: { files: file ? [file] : [] } } as unknown as Event);

describe('createSyllabusImportController (F03 US-10 nhập đề cương: ca âm và trạng thái chờ)', () => {
  let ctrl: ISyllabusImportController;
  let courseId: string;
  let syllabusSvc: Record<'downloadImportTemplate' | 'previewImportSyllabusCsv' | 'importSyllabusCsv', ReturnType<typeof vi.fn>>;
  let termSvc: { getGroupedTerms: ReturnType<typeof vi.fn>; };
  let alert: Record<'success' | 'error' | 'warning', ReturnType<typeof vi.fn>>;
  let onImported: ReturnType<typeof vi.fn<() => void>>;

  beforeEach(() => {
    courseId = 'course-1';
    syllabusSvc = {
      downloadImportTemplate: vi.fn(() => throwError(() => new HttpErrorResponse({ status: 403 }))),
      previewImportSyllabusCsv: vi.fn(() => of(response)),
      importSyllabusCsv: vi.fn(() => of(response)),
    };
    termSvc = { getGroupedTerms: vi.fn(() => of([{ academicYear: '2025-2026', terms: [] }])) };
    alert = { success: vi.fn(), error: vi.fn(), warning: vi.fn() };
    onImported = vi.fn<() => void>();
    ctrl = createSyllabusImportController({
      syllabusSvc: syllabusSvc as unknown as SyllabusService,
      termSvc: termSvc as unknown as TermService,
      alert: alert as unknown as ToastrService,
      getCourseId: () => courseId,
      getCourseCode: () => 'CS101',
      onImported,
    });
    ctrl.openImportModal();
  });

  describe('chặn trước khi gửi', () => {
    it('thiếu mã phiên bản hoặc tệp: báo lỗi theo đúng định dạng đang chọn, không gọi API', () => {
      ctrl.previewImportStep();
      expect(ctrl.importError()).toContain('.xlsx');
      ctrl.setImportMode('csv');
      ctrl.previewImportStep();
      expect(ctrl.importError()).toContain('2 tệp CSV');
      expect(alert.warning).toHaveBeenCalledTimes(2);
      expect(syllabusSvc.previewImportSyllabusCsv).not.toHaveBeenCalled();
    });

    it('chế độ CSV chỉ có tệp CLO: không xem trước và không lưu được', () => {
      ctrl.setImportMode('csv');
      ctrl.importVersion.set('2026-v1');
      ctrl.onFileSelected(pick(closCsv));
      ctrl.previewImportStep();
      ctrl.submitImportStep();
      expect(ctrl.importError()).toContain('bắt buộc chọn đủ cả tệp CLO');
      expect(alert.warning).toHaveBeenCalledTimes(2);
      expect(syllabusSvc.previewImportSyllabusCsv).not.toHaveBeenCalled();
      expect(syllabusSvc.importSyllabusCsv).not.toHaveBeenCalled();
    });

    it('tệp Chương sai đuôi bị từ chối và không ghi nhận', () => {
      ctrl.setImportMode('csv');
      ctrl.onChaptersFileSelected(pick(xlsx));
      expect(ctrl.selectedChaptersFile()).toBeNull();
      expect(ctrl.importError()).toContain('CSV (.csv)');
    });

    it('chưa chọn học phần thì không tải tệp mẫu', () => {
      courseId = '';
      ctrl.downloadTemplate('xlsx');
      expect(syllabusSvc.downloadImportTemplate).not.toHaveBeenCalled();
    });
  });

  it('gửi đủ học kỳ áp dụng và hai tệp CSV khi xem trước và khi lưu', () => {
    ctrl.setImportMode('csv');
    ctrl.importVersion.set(' 2026-v1 ');
    ctrl.onFileSelected(pick(closCsv));
    ctrl.onChaptersFileSelected(pick(chaptersCsv));
    ctrl.onImportTermSelectionChange({ academicYear: '2025-2026', termId: 't1', termIds: ['t1'] });
    ctrl.previewImportStep();
    expect(syllabusSvc.previewImportSyllabusCsv).toHaveBeenCalledWith('course-1', '2026-v1', closCsv, 't1', chaptersCsv);

    ctrl.onImportTermChange('t2');
    ctrl.submitImportStep();
    expect(syllabusSvc.importSyllabusCsv).toHaveBeenCalledWith('course-1', '2026-v1', closCsv, 't2', chaptersCsv);
    expect(onImported).toHaveBeenCalledTimes(1);
  });

  it('đổi tệp sau khi đã xem trước thì bỏ bản xem trước cũ; bỏ chọn tệp thì không xem trước được nữa', () => {
    ctrl.importVersion.set('2026-v1');
    ctrl.onSyllabusFilePicked(xlsx);
    ctrl.previewImportStep();
    expect(ctrl.importPreview()).not.toBeNull();

    ctrl.backToStep1();
    ctrl.onSyllabusFilePicked(new File(['v2'], 'de-cuong-2.xlsx'));
    expect(ctrl.importPreview()).toBeNull();
    ctrl.onSyllabusFileCleared();
    expect(ctrl.selectedFile()).toBeNull();
    expect(ctrl.canPreviewImport()).toBe(false);
  });

  it('không đóng được modal khi đang lưu; đóng được sau khi có kết quả', () => {
    const pending = new Subject<ISyllabusCsvImportResponse>();
    syllabusSvc.importSyllabusCsv.mockReturnValue(pending);
    ctrl.importVersion.set('2026-v1');
    ctrl.onSyllabusFilePicked(xlsx);
    ctrl.submitImportStep();
    ctrl.closeImportModal();
    expect(ctrl.isImportModalVisible()).toBe(true);

    pending.next(response);
    ctrl.closeImportModal();
    expect(ctrl.isImportModalVisible()).toBe(false);
  });

  it('409 khi lưu: hiện lỗi, giữ tệp và không báo màn hình cha là đã nhập', () => {
    syllabusSvc.importSyllabusCsv.mockReturnValue(throwError(() => new HttpErrorResponse({
      status: 409, error: { status: 409, code: 'DUPLICATE', message: 'Phiên bản 2026-v1 đã tồn tại.' },
    })));
    ctrl.importVersion.set('2026-v1');
    ctrl.onSyllabusFilePicked(xlsx);
    ctrl.submitImportStep();
    expect(ctrl.importError()).toBe('Phiên bản 2026-v1 đã tồn tại.');
    expect(ctrl.isConfirmingImport()).toBe(false);
    expect(ctrl.selectedFile()).toBe(xlsx);
    expect(ctrl.importResult()).toBeNull();
    expect(onImported).not.toHaveBeenCalled();
    expect(alert.success).not.toHaveBeenCalled();
  });

  it('lỗi tải tệp mẫu được báo; lỗi tải danh sách học kỳ không chặn việc nhập', () => {
    ctrl.downloadTemplate('csv', 'chapters');
    expect(syllabusSvc.downloadImportTemplate).toHaveBeenCalledWith('course-1', 'csv', 'chapters');
    expect(alert.error).toHaveBeenCalledTimes(1);

    termSvc.getGroupedTerms.mockReturnValue(throwError(() => new HttpErrorResponse({ status: 500 })));
    ctrl.openImportModal();
    expect(ctrl.termGroups()).toEqual([]);
    expect(ctrl.isImportModalVisible()).toBe(true);
  });
});
