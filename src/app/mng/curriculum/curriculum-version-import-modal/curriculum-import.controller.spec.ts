import { HttpErrorResponse } from '@angular/common/http';
import { IProgramCsvImportResponse } from '@models/program/program-version.model';
import { CourseService } from '@services/course/course.service';
import { ProgramVersionService } from '@services/program/program-version.service';
import { ToastrService } from 'ngx-toastr';
import { of, throwError } from 'rxjs';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { createCurriculumImportController, ICurriculumImportController } from './curriculum-import.controller';

// DỮ LIỆU THỬ NGHIỆM
const importResponse = {
  programVersionId: 'pv-1',
  version: '2026',
  plos: [
    { code: 'PLO1', capabilityLevel: 3, contentSummary: 'Tóm tắt PLO1', contentOriginal: 'Nguyên văn PLO1' },
    { code: 'PLO2', capabilityLevelRaw: 4, contentOriginal: 'Nguyên văn PLO2' },
  ],
  pis: [{ code: 'PI1.1', contentShort: 'Tóm tắt PI1.1' }, {}],
} as unknown as IProgramCsvImportResponse;

const httpError = (status: number, message: string): HttpErrorResponse => new HttpErrorResponse({
  status,
  error: { status, code: 'X', message, fieldErrors: [] },
});

const file = new File(['ploCode'], 'ctdt.xlsx');

describe('createCurriculumImportController (F02 US-05, US-06 nhập phiên bản CTĐT)', () => {
  let ctrl: ICurriculumImportController;
  let versionSvc: Record<'downloadImportTemplate' | 'previewImportProgramCsv' | 'importProgramCsv', ReturnType<typeof vi.fn>>;
  let courseSvc: Record<'downloadProgramCoursesImportTemplate' | 'importProgramCoursesCsv', ReturnType<typeof vi.fn>>;
  let alert: Record<'success' | 'error' | 'warning', ReturnType<typeof vi.fn>>;
  let onImported: ReturnType<typeof vi.fn<() => void>>;

  beforeEach(() => {
    versionSvc = {
      downloadImportTemplate: vi.fn(() => throwError(() => httpError(500, 'x'))),
      previewImportProgramCsv: vi.fn(() => of(importResponse)),
      importProgramCsv: vi.fn(() => of(importResponse)),
    };
    courseSvc = {
      downloadProgramCoursesImportTemplate: vi.fn(() => throwError(() => httpError(403, 'x'))),
      importProgramCoursesCsv: vi.fn(() => of({ importedCount: 5, updatedCount: 2 })),
    };
    alert = { success: vi.fn(), error: vi.fn(), warning: vi.fn() };
    onImported = vi.fn<() => void>();
    ctrl = createCurriculumImportController({
      versionSvc: versionSvc as unknown as ProgramVersionService,
      courseSvc: courseSvc as unknown as CourseService,
      alert: alert as unknown as ToastrService,
      getProgramId: () => 'prog-1',
      onImported,
    });
    ctrl.openImportModal();
  });

  function fillStep0(): void {
    ctrl.importVersion.set(' 2026 ');
    ctrl.onProgramFilePicked(file);
  }

  describe('bước xem trước', () => {
    it('thiếu tên phiên bản hoặc thiếu tệp: cảnh báo, không gọi API, ở lại bước 0', () => {
      ctrl.onProgramFilePicked(file);
      ctrl.submitPreview();
      ctrl.openImportModal();
      ctrl.importVersion.set('2026');
      ctrl.submitPreview();

      expect(alert.warning).toHaveBeenCalledTimes(2);
      expect(versionSvc.previewImportProgramCsv).not.toHaveBeenCalled();
      expect(ctrl.importStep()).toBe(0);
    });

    it.each([
      ['tổng tín chỉ âm', (): void => ctrl.importTotalCredits.set(-1), 'Tổng tín chỉ không được âm'],
      ['thời gian đào tạo âm', (): void => ctrl.importDurationYears.set(-0.5), 'Thời gian đào tạo không được âm'],
      ['khóa đào tạo 51 ký tự', (): void => ctrl.importApplicableCohort.set('K'.repeat(51)), 'Khóa đào tạo tối đa 50 ký tự'],
    ])('ca biên: %s bị chặn trước khi gửi', (_label, arrange, message) => {
      fillStep0();
      arrange();
      ctrl.submitPreview();
      expect(alert.warning).toHaveBeenCalledWith(message);
      expect(versionSvc.previewImportProgramCsv).not.toHaveBeenCalled();
    });

    it('gửi tên phiên bản đã cắt khoảng trắng; metadata để trống gửi null chứ không gửi 0 hay chuỗi rỗng', () => {
      fillStep0();
      ctrl.importApplicableCohort.set('   ');
      ctrl.submitPreview();
      expect(versionSvc.previewImportProgramCsv).toHaveBeenCalledWith('prog-1', '2026', file, { totalCredits: null, durationYears: null, applicableCohort: null });
      expect(ctrl.importStep()).toBe(1);
      expect(versionSvc.importProgramCsv).not.toHaveBeenCalled();
      expect(onImported).not.toHaveBeenCalled();
    });

    it('gửi đúng metadata đã nhập (giá trị số 0 hợp lệ và khóa 50 ký tự được qua)', () => {
      fillStep0();
      ctrl.importTotalCredits.set(0);
      ctrl.importDurationYears.set(4);
      ctrl.importApplicableCohort.set('K'.repeat(50));
      ctrl.submitPreview();
      expect(versionSvc.previewImportProgramCsv).toHaveBeenCalledWith('prog-1', '2026', file, { totalCredits: 0, durationYears: 4, applicableCohort: 'K'.repeat(50) });
    });

    it('dòng xem trước ưu tiên bản tóm tắt, lùi về nguyên văn, và để trống mức năng lực khi thiếu (không hiện 0)', () => {
      expect(ctrl.previewRows()).toEqual([]);
      fillStep0();
      ctrl.submitPreview();
      expect(ctrl.previewRows()).toEqual([
        { code: 'PLO1', typeLabel: 'PLO', capabilityLevel: 3, content: 'Tóm tắt PLO1' },
        { code: 'PLO2', typeLabel: 'PLO', capabilityLevel: 4, content: 'Nguyên văn PLO2' },
        { code: 'PI1.1', typeLabel: 'PI', capabilityLevel: undefined, content: 'Tóm tắt PI1.1' },
        { code: '-', typeLabel: 'PI', capabilityLevel: undefined, content: '-' },
      ]);
    });

    it('422 khi xem trước: hiện thông điệp backend, ở lại bước 0 và giữ tệp để sửa', () => {
      versionSvc.previewImportProgramCsv.mockReturnValue(throwError(() => httpError(422, 'Dòng 3: thiếu mã PLO.')));
      fillStep0();
      ctrl.submitPreview();
      expect(alert.error).toHaveBeenCalledWith('Dòng 3: thiếu mã PLO.');
      expect(ctrl.importStep()).toBe(0);
      expect(ctrl.selectedFile()).toBe(file);
      expect(ctrl.isImporting()).toBe(false);
    });
  });

  describe('bước xác nhận', () => {
    it('thành công: lưu mã phiên bản vừa tạo, sang bước khung học phần và báo màn hình cha tải lại', () => {
      fillStep0();
      ctrl.submitImport();
      expect(versionSvc.importProgramCsv).toHaveBeenCalledWith('prog-1', '2026', file, expect.anything());
      expect(ctrl.createdProgramVersionId()).toBe('pv-1');
      expect(ctrl.importStep()).toBe(2);
      expect(onImported).toHaveBeenCalledTimes(1);
    });

    it('409 trùng phiên bản: báo lỗi, không sang bước 2 và không báo đã nhập', () => {
      versionSvc.importProgramCsv.mockReturnValue(throwError(() => httpError(409, 'Phiên bản 2026 đã tồn tại.')));
      fillStep0();
      ctrl.submitPreview();
      ctrl.submitImport();
      expect(alert.error).toHaveBeenCalledWith('Phiên bản 2026 đã tồn tại.');
      expect(ctrl.importStep()).toBe(1);
      expect(ctrl.createdProgramVersionId()).toBe('');
      expect(ctrl.isImporting()).toBe(false);
      expect(onImported).not.toHaveBeenCalled();
      expect(alert.success).not.toHaveBeenCalled();
    });

    it('thiếu tệp thì không gọi API ghi dữ liệu', () => {
      ctrl.importVersion.set('2026');
      ctrl.submitImport();
      expect(versionSvc.importProgramCsv).not.toHaveBeenCalled();
    });
  });

  describe('bước khung học phần', () => {
    it('chưa có phiên bản CTĐT vừa tạo: không tải mẫu và không gửi tệp học phần', () => {
      ctrl.onCoursesFilePicked(file);
      ctrl.submitCoursesImport();
      ctrl.downloadCoursesImportTemplate('xlsx');
      expect(alert.warning).toHaveBeenCalledTimes(1);
      expect(courseSvc.importProgramCoursesCsv).not.toHaveBeenCalled();
      expect(courseSvc.downloadProgramCoursesImportTemplate).not.toHaveBeenCalled();
    });

    it('gửi tệp cho đúng phiên bản vừa tạo và báo số dòng thêm, cập nhật; đổi tệp thì xóa kết quả cũ', () => {
      fillStep0();
      ctrl.submitImport();
      ctrl.onCoursesFilePicked(file);
      ctrl.submitCoursesImport();
      expect(courseSvc.importProgramCoursesCsv).toHaveBeenCalledWith('pv-1', file);
      expect(alert.success).toHaveBeenLastCalledWith('Đã nhập khung học phần: 5 thêm mới, 2 cập nhật.');
      expect(ctrl.coursesImportResult()).not.toBeNull();

      ctrl.onCoursesFileCleared();
      expect(ctrl.coursesImportResult()).toBeNull();
      expect(ctrl.selectedCoursesFile()).toBeNull();
    });

    it('lỗi nhập khung học phần: báo lỗi, giữ tệp, kết thúc trạng thái đang gửi', () => {
      courseSvc.importProgramCoursesCsv.mockReturnValue(throwError(() => httpError(422, 'Dòng 2: học phần không tồn tại.')));
      fillStep0();
      ctrl.submitImport();
      ctrl.onCoursesFilePicked(file);
      ctrl.submitCoursesImport();
      expect(alert.error).toHaveBeenCalledWith('Dòng 2: học phần không tồn tại.');
      expect(ctrl.coursesImportResult()).toBeNull();
      expect(ctrl.selectedCoursesFile()).toBe(file);
      expect(ctrl.isImportingCourses()).toBe(false);
    });
  });

  it('lỗi tải tệp mẫu được báo, không để người dùng chờ im lặng', () => {
    ctrl.downloadImportTemplate('xlsx');
    expect(alert.error).toHaveBeenCalledWith('Không thể tải tệp mẫu');
    fillStep0();
    ctrl.submitImport();
    ctrl.downloadCoursesImportTemplate('xlsx');
    expect(courseSvc.downloadProgramCoursesImportTemplate).toHaveBeenCalledWith('pv-1', 'xlsx');
    expect(alert.error).toHaveBeenCalledTimes(2);
  });

  it('mở lại modal xóa toàn bộ dữ liệu của lần nhập trước', () => {
    fillStep0();
    ctrl.importTotalCredits.set(130);
    ctrl.submitImport();
    ctrl.finishImportModal();
    expect(ctrl.isImportModalVisible()).toBe(false);

    ctrl.openImportModal();
    expect(ctrl.importStep()).toBe(0);
    expect(ctrl.importVersion()).toBe('');
    expect(ctrl.importTotalCredits()).toBeNull();
    expect(ctrl.selectedFile()).toBeNull();
    expect(ctrl.importResult()).toBeNull();
    expect(ctrl.createdProgramVersionId()).toBe('');
  });
});
