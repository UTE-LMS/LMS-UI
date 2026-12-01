import { HttpErrorResponse } from '@angular/common/http';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ISyllabusChapterImportResponse } from '@models/course/syllabus.model';
import { SyllabusService } from '@services/course/syllabus.service';
import { ToastrService } from 'ngx-toastr';
import { of, throwError } from 'rxjs';
import { ChapterImportModalComponent } from './chapter-import-modal.component';

describe('ChapterImportModalComponent', () => {
  let fixture: ComponentFixture<ChapterImportModalComponent>;
  let component: ChapterImportModalComponent;

  const syllabusId = 'syl_01';

  const syllabusSvc = {
    downloadChaptersImportTemplate: vi.fn(() => of(new Blob(['code,title,description,cloCodes\n'], { type: 'text/csv' }))),
    importChapters: vi.fn(),
  };

  const alertSvc = {
    success: vi.fn(),
    error: vi.fn(),
    warning: vi.fn(),
  };

  beforeEach(async () => {
    vi.clearAllMocks();
    syllabusSvc.downloadChaptersImportTemplate.mockReturnValue(
      of(new Blob(['code,title,description,cloCodes\n'], { type: 'text/csv' })),
    );

    await TestBed.configureTestingModule({
      imports: [ChapterImportModalComponent],
      providers: [
        { provide: SyllabusService, useValue: syllabusSvc },
        { provide: ToastrService, useValue: alertSvc },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(ChapterImportModalComponent);
    component = fixture.componentInstance;
    fixture.componentRef.setInput('syllabusId', syllabusId);
    fixture.componentRef.setInput('isVisible', true);
    fixture.detectChanges();
  });

  function setFile(file: File): void {
    component.onFileSelected({ target: { files: [file] } } as unknown as Event);
  }

  it('tải file mẫu CSV và Excel (.xlsx) gọi đúng endpoint với định dạng tương ứng', () => {
    const createObjectUrlSpy = vi.spyOn(URL, 'createObjectURL').mockReturnValue('blob:mock');
    const revokeObjectUrlSpy = vi.spyOn(URL, 'revokeObjectURL').mockImplementation(() => undefined);

    component.downloadTemplate('csv');
    expect(syllabusSvc.downloadChaptersImportTemplate).toHaveBeenCalledWith(syllabusId, 'csv');

    component.downloadTemplate('xlsx');
    expect(syllabusSvc.downloadChaptersImportTemplate).toHaveBeenCalledWith(syllabusId, 'xlsx');

    createObjectUrlSpy.mockRestore();
    revokeObjectUrlSpy.mockRestore();
  });

  it('từ chối tệp .xls, định dạng không hợp lệ và tệp rỗng ở phía client', () => {
    setFile(new File(['dummy'], 'chapters.xls', { type: 'application/vnd.ms-excel' }));
    expect(component.selectedFile()).toBeNull();
    expect(component.errorMessage()).toContain('.xls');

    setFile(new File(['dummy'], 'chapters.txt', { type: 'text/plain' }));
    expect(component.selectedFile()).toBeNull();
    expect(component.errorMessage()).toContain('.csv hoặc .xlsx');

    setFile(new File([], 'empty.csv', { type: 'text/csv' }));
    expect(component.selectedFile()).toBeNull();
    expect(component.errorMessage()).toContain('rỗng');
  });

  it('import tệp .csv/.xlsx thành công hiển thị số lượng thêm/cập nhật, warnings và emit imported', () => {
    const response: ISyllabusChapterImportResponse = {
      syllabusId,
      totalRows: 3,
      importedCount: 2,
      updatedCount: 1,
      warnings: ['Chương [CH3] chưa được gán CLO nào.'],
      chapters: [
        {
          id: 'ch1',
          syllabusId,
          code: 'CH1',
          title: 'Chương 1',
          description: 'Mở đầu',
          cloIds: ['clo1'],
          clos: [{ id: 'clo1', code: 'CLO1' }],
        },
      ],
    };
    syllabusSvc.importChapters.mockReturnValue(of(response));
    const emitted: ISyllabusChapterImportResponse[] = [];
    component.imported.subscribe(res => emitted.push(res));

    const xlsxFile = new File(['xlsx-bytes'], 'chapters.xlsx', {
      type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    });
    setFile(xlsxFile);
    component.submitImport();
    fixture.detectChanges();

    expect(syllabusSvc.importChapters).toHaveBeenCalledWith(syllabusId, xlsxFile);
    expect(component.importResult()).toEqual(response);
    expect(emitted).toEqual([response]);
    expect(alertSvc.success).toHaveBeenCalled();

    const text = document.body.textContent ?? '';
    expect(text).toContain('Thêm mới');
    expect(text).toContain('Cập nhật');
    expect(text).toContain('Chương [CH3] chưa được gán CLO nào.');
  });

  it('hiển thị rõ thông báo lỗi và fieldErrors từ API khi tệp lỗi định dạng/trùng mã/CLO không hợp lệ', () => {
    const err = new HttpErrorResponse({
      status: 422,
      error: {
        status: 422,
        code: 'BUSINESS_RULE_VIOLATION',
        message: 'Tệp import chương có dữ liệu không hợp lệ.',
        fieldErrors: [
          { field: 'Dòng 2 (code)', message: 'Mã chương CH1 bị trùng lặp trong tệp.' },
          { field: 'Dòng 3 (cloCodes)', message: 'Không tìm thấy CLO99 trong đề cương.' },
        ],
      },
    });
    syllabusSvc.importChapters.mockReturnValue(throwError(() => err));
    const emitted: ISyllabusChapterImportResponse[] = [];
    component.imported.subscribe(res => emitted.push(res));

    const csvFile = new File(['code,title,description,cloCodes\nCH1,Chương 1,,CLO99'], 'chapters.csv', {
      type: 'text/csv',
    });
    setFile(csvFile);
    component.submitImport();
    fixture.detectChanges();

    expect(emitted).toHaveLength(0);
    expect(component.importResult()).toBeNull();
    expect(component.errorMessage()).toBe('Tệp import chương có dữ liệu không hợp lệ.');
    expect(component.fieldErrors()).toHaveLength(2);
    expect(alertSvc.error).toHaveBeenCalledWith('Tệp import chương có dữ liệu không hợp lệ.');
  });
});
