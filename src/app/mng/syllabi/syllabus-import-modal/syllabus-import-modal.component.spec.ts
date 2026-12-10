import { HttpErrorResponse } from '@angular/common/http';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { ISyllabusCsvImportResponse } from '@models/course/syllabus.model';
import { SyllabusService } from '@services/course/syllabus.service';
import { TermService } from '@services/course/term.service';
import { ToastrService } from 'ngx-toastr';
import { of, throwError } from 'rxjs';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { SyllabusImportModalComponent } from './syllabus-import-modal.component';
import { createSyllabusImportController, ISyllabusImportController } from './syllabus-import.controller';

describe('SyllabusImportModalComponent (ADR 0019 Import hợp nhất CLO & Chương)', () => {
  let fixture: ComponentFixture<SyllabusImportModalComponent>;
  let syllabusSvcMock: {
    downloadImportTemplate: ReturnType<typeof vi.fn>;
    previewImportSyllabusCsv: ReturnType<typeof vi.fn>;
    importSyllabusCsv: ReturnType<typeof vi.fn>;
  };
  let termSvcMock: {
    getGroupedTerms: ReturnType<typeof vi.fn>;
  };
  let alertMock: {
    error: ReturnType<typeof vi.fn>;
    warning: ReturnType<typeof vi.fn>;
    success: ReturnType<typeof vi.fn>;
  };
  let onImportedMock: ReturnType<typeof vi.fn<() => void>>;

  const samplePreviewResponse: ISyllabusCsvImportResponse = {
    syllabusId: 'syl-preview-1',
    courseId: 'course-1',
    version: '2026-v1',
    status: 'CONFIRMED',
    verificationStatus: 'VERIFIED',
    cloCount: 2,
    chapterCount: 2,
    linkCount: 0,
    warnings: ['Kiểm tra lại mô tả chương 2.'],
    clos: [
      { id: 'clo-1', code: 'CLO1', bloomLevel: 2, contentOriginal: 'Hiểu khái niệm cơ bản' },
      { id: 'clo-2', code: 'CLO2', bloomLevel: 4, contentOriginal: 'Phân tích bài toán' },
    ],
    chapters: [
      {
        id: 'ch-1',
        syllabusId: 'syl-preview-1',
        code: 'CH1',
        title: 'Chương 1: Mở đầu',
        description: 'Giới thiệu',
        cloIds: ['clo-1'],
        clos: [{ id: 'clo-1', code: 'CLO1' }],
      },
      {
        id: 'ch-2',
        syllabusId: 'syl-preview-1',
        code: 'CH2',
        title: 'Chương 2: Phân tích',
        cloIds: ['clo-2'],
        clos: [{ id: 'clo-2', code: 'CLO2' }],
      },
    ],
    links: [],
  };

  function createCtrl(): ISyllabusImportController {
    return TestBed.runInInjectionContext(() => createSyllabusImportController({
      syllabusSvc: syllabusSvcMock as unknown as SyllabusService,
      termSvc: termSvcMock as unknown as TermService,
      alert: alertMock as unknown as ToastrService,
      getCourseId: () => 'course-1',
      getCourseCode: () => 'CS101',
      onImported: onImportedMock,
    }));
  }

  beforeEach(async () => {
    vi.clearAllMocks();
    syllabusSvcMock = {
      downloadImportTemplate: vi.fn(() => of(new Blob(['template']))),
      previewImportSyllabusCsv: vi.fn(() => of(samplePreviewResponse)),
      importSyllabusCsv: vi.fn(() => of({ ...samplePreviewResponse, syllabusId: 'syl-saved-1' })),
    };
    termSvcMock = {
      getGroupedTerms: vi.fn(() => of([
        {
          academicYear: '2025-2026',
          terms: [{ id: 't1', code: '2025-2026-HK1', academicYear: '2025-2026', semester: 1, sortOrder: 20251, status: 'OPEN' }],
        },
      ])),
    };
    alertMock = {
      error: vi.fn(),
      warning: vi.fn(),
      success: vi.fn(),
    };
    onImportedMock = vi.fn<() => void>();

    await TestBed.configureTestingModule({
      imports: [SyllabusImportModalComponent],
      providers: [provideRouter([])],
    }).compileComponents();

    fixture = TestBed.createComponent(SyllabusImportModalComponent);
  });

  it('mở modal bước 1 mặc định chế độ Excel (.xlsx), hiển thị quy tắc nghiệp vụ và disable Xem trước khi thiếu dữ liệu', () => {
    const ctrl = createCtrl();
    expect(termSvcMock.getGroupedTerms).not.toHaveBeenCalled();

    ctrl.openImportModal();
    fixture.componentRef.setInput('ctrl', ctrl);
    fixture.detectChanges();

    expect(termSvcMock.getGroupedTerms).toHaveBeenCalledTimes(1);
    expect(ctrl.importMode()).toBe('xlsx');
    expect(ctrl.canPreviewImport()).toBe(false);

    const text = document.body.textContent ?? '';
    expect(text).toContain('Chọn tệp Đề cương (CLO & Chương)');
    expect(text).toContain('Tải mẫu Excel (2 sheet: CLOs & Chapters)');
    expect(text).toContain('CLOs');
    expect(text).toContain('Chapters');
    expect(text).toContain('Mọi CLO trong đề cương đều phải được gán vào ít nhất 1 chương');

    const previewBtn = document.getElementById('btn-preview-syllabus-import') as HTMLButtonElement | null;
    expect(previewBtn?.disabled).toBe(true);
  });

  it('tải mẫu Excel (?format=xlsx) và ở chế độ CSV tải được mẫu CLO (?format=csv&part=clos) và mẫu Chương (?format=csv&part=chapters)', () => {
    const ctrl = createCtrl();
    ctrl.openImportModal();
    fixture.componentRef.setInput('ctrl', ctrl);
    fixture.detectChanges();

    const createObjectUrlSpy = vi.spyOn(URL, 'createObjectURL').mockReturnValue('blob:mock');
    const revokeObjectUrlSpy = vi.spyOn(URL, 'revokeObjectURL').mockImplementation(() => undefined);
    const clickSpy = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => undefined);

    ctrl.downloadTemplate('xlsx');
    expect(syllabusSvcMock.downloadImportTemplate).toHaveBeenCalledWith('course-1', 'xlsx', undefined);

    ctrl.setImportMode('csv');
    fixture.detectChanges();
    expect(document.body.textContent).toContain('Tải mẫu CLO (.csv)');
    expect(document.body.textContent).toContain('Tải mẫu Chương (.csv)');

    ctrl.downloadTemplate('csv', 'clos');
    expect(syllabusSvcMock.downloadImportTemplate).toHaveBeenCalledWith('course-1', 'csv', 'clos');

    ctrl.downloadTemplate('csv', 'chapters');
    expect(syllabusSvcMock.downloadImportTemplate).toHaveBeenCalledWith('course-1', 'csv', 'chapters');

    createObjectUrlSpy.mockRestore();
    revokeObjectUrlSpy.mockRestore();
    clickSpy.mockRestore();
  });

  it('chế độ CSV chỉ cho phép Xem trước khi đã chọn đủ 2 tệp .csv đúng định dạng và từ chối tệp sai đuôi', () => {
    const ctrl = createCtrl();
    ctrl.openImportModal();
    ctrl.importVersion.set('2026-v1');
    ctrl.setImportMode('csv');
    fixture.componentRef.setInput('ctrl', ctrl);
    fixture.detectChanges();

    // Chọn tệp sai đuôi (.xlsx) ở chế độ CSV -> bị từ chối
    const wrongExt = new File(['xlsx'], 'syllabus.xlsx', {
      type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    });
    ctrl.onFileSelected({ target: { files: [wrongExt] } } as unknown as Event);
    expect(ctrl.selectedFile()).toBeNull();
    expect(ctrl.importError()).toContain('CSV (.csv)');
    expect(ctrl.canPreviewImport()).toBe(false);

    // Mới chọn 1 tệp CLO .csv -> vẫn disable nút submit
    const closCsv = new File(['cloCode,cloDescription,bloomLevel,defaultPassThreshold\nCLO1,Mô tả,2,0.5'], 'clos.csv', { type: 'text/csv' });
    ctrl.onSyllabusFilePicked(closCsv);
    fixture.detectChanges();
    expect(ctrl.selectedFile()).toBe(closCsv);
    expect(ctrl.canPreviewImport()).toBe(false);
    expect((document.getElementById('btn-preview-syllabus-import') as HTMLButtonElement | null)?.disabled).toBe(true);

    // Chọn thêm tệp Chương .csv -> đủ điều kiện submit
    const chaptersCsv = new File(['code,title,description,cloCodes\nCH1,Chương 1,,CLO1'], 'chapters.csv', { type: 'text/csv' });
    ctrl.onChaptersFilePicked(chaptersCsv);
    fixture.detectChanges();
    expect(ctrl.selectedChaptersFile()).toBe(chaptersCsv);
    expect(ctrl.canPreviewImport()).toBe(true);
    expect((document.getElementById('btn-preview-syllabus-import') as HTMLButtonElement | null)?.disabled).toBe(false);
  });

  it('xem trước và xác nhận thành công ở chế độ Excel (1 tệp) hiển thị số lượng CLO & Chương và gọi onImported()', () => {
    const ctrl = createCtrl();
    ctrl.openImportModal();
    ctrl.importVersion.set('2026-v1');
    const xlsxFile = new File(['xlsx-data'], 'syllabus.xlsx', {
      type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    });
    ctrl.onSyllabusFilePicked(xlsxFile);
    fixture.componentRef.setInput('ctrl', ctrl);
    fixture.detectChanges();

    ctrl.previewImportStep();
    fixture.detectChanges();

    expect(syllabusSvcMock.previewImportSyllabusCsv).toHaveBeenCalledWith(
      'course-1',
      '2026-v1',
      xlsxFile,
      undefined,
      undefined,
    );
    expect(ctrl.importStep()).toBe(2);
    expect(document.body.textContent).toContain('CH1');
    expect(document.body.textContent).toContain('Chương 1: Mở đầu');
    expect(document.body.textContent).toContain('CLO1');

    ctrl.confirmImportStep();
    fixture.detectChanges();

    expect(syllabusSvcMock.importSyllabusCsv).toHaveBeenCalledWith(
      'course-1',
      '2026-v1',
      xlsxFile,
      null,
      undefined,
    );
    expect(ctrl.importResult()?.chapterCount).toBe(2);
    expect(alertMock.success).toHaveBeenCalledWith(
      'Import đề cương [2026-v1] thành công: 2 CLO và 2 chương.',
    );
    expect(onImportedMock).toHaveBeenCalledTimes(1);
    expect(document.body.textContent).toContain('2 CLO và 2 chương');
  });

  it('hiển thị rõ lỗi 422 (kèm tên sheet/tệp và dòng lỗi từ fieldErrors) khi preview hoặc confirm thất bại', () => {
    const ctrl = createCtrl();
    ctrl.openImportModal();
    ctrl.importVersion.set('2026-v1');
    const xlsxFile = new File(['xlsx-data'], 'syllabus.xlsx', {
      type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    });
    ctrl.onSyllabusFilePicked(xlsxFile);
    fixture.componentRef.setInput('ctrl', ctrl);
    fixture.detectChanges();

    syllabusSvcMock.previewImportSyllabusCsv.mockReturnValueOnce(throwError(() => new HttpErrorResponse({
      status: 422,
      error: {
        status: 422,
        code: 'BUSINESS_RULE_VIOLATION',
        message: 'Sheet Chapters dòng 3: CLO99 không tồn tại trong sheet CLOs.',
        fieldErrors: [{ field: 'Sheet Chapters (dòng 3)', message: 'Mã CLO99 chưa được khai báo.' }],
      },
    })));

    ctrl.previewImportStep();
    fixture.detectChanges();

    expect(ctrl.importStep()).toBe(1);
    expect(ctrl.importError()).toBe('Sheet Chapters dòng 3: CLO99 không tồn tại trong sheet CLOs.');
    expect(ctrl.importFieldErrors()).toEqual([
      { field: 'Sheet Chapters (dòng 3)', message: 'Mã CLO99 chưa được khai báo.' },
    ]);
    expect(alertMock.error).toHaveBeenCalledWith('Sheet Chapters dòng 3: CLO99 không tồn tại trong sheet CLOs.');
    expect(document.body.textContent).toContain('Sheet Chapters (dòng 3)');
    expect(document.body.textContent).toContain('Mã CLO99 chưa được khai báo.');
  });
});
