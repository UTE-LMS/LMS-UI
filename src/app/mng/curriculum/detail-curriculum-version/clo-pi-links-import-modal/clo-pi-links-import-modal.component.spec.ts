import { HttpErrorResponse } from '@angular/common/http';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { IClo, ICloPiLinkImportResponse } from '@models/course/clo.model';
import { CloService } from '@services/course/clo.service';
import { ToastrService } from 'ngx-toastr';
import { of, throwError } from 'rxjs';
import { CloPiLinksImportModalComponent } from './clo-pi-links-import-modal.component';

describe('CloPiLinksImportModalComponent (ADR 0017: Import liên kết CLO-PI liên khoa)', () => {
  let fixture: ComponentFixture<CloPiLinksImportModalComponent>;
  let component: CloPiLinksImportModalComponent;

  const mockClos: IClo[] = [
    {
      id: 'clo_1',
      syllabusId: 'syl_1',
      courseId: 'course_1',
      code: 'CLO1',
      bloomLevel: 3,
      contentOriginal: 'Áp dụng cấu trúc dữ liệu',
    },
  ];

  const mockImportRes: ICloPiLinkImportResponse = {
    syllabusId: 'syl_1',
    programVersionId: 'pv_1',
    linkCount: 1,
    preview: true,
    warnings: ['Cảnh báo thử nghiệm 1'],
    links: [
      {
        id: 'link_1',
        programVersionId: 'pv_1',
        syllabusId: 'syl_1',
        cloId: 'clo_1',
        piId: 'pi_1',
        piCode: 'PI1.1',
        weight: 0.5,
      },
    ],
  };

  const cloSvc = {
    downloadCloPiLinksImportTemplate: vi.fn(() => of(new Blob(['cloCode,piCode,weight\n']))),
    previewImportCloPiLinks: vi.fn(() => of(mockImportRes)),
    importCloPiLinks: vi.fn(() => of(mockImportRes)),
  };

  const alertSvc = {
    success: vi.fn(),
    error: vi.fn(),
    warning: vi.fn(),
  };

  beforeEach(async () => {
    vi.clearAllMocks();
    await TestBed.configureTestingModule({
      imports: [CloPiLinksImportModalComponent],
      providers: [
        { provide: CloService, useValue: cloSvc },
        { provide: ToastrService, useValue: alertSvc },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(CloPiLinksImportModalComponent);
    fixture.componentRef.setInput('visible', true);
    fixture.componentRef.setInput('syllabusId', 'syl_1');
    fixture.componentRef.setInput('programVersionId', 'pv_1');
    fixture.componentRef.setInput('syllabusLabel', 'CS101 - v1');
    fixture.componentRef.setInput('programVersionLabel', 'CNTT - 2026');
    fixture.componentRef.setInput('clos', mockClos);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('tải tệp mẫu theo cả hai định dạng csv và xlsx', () => {
    component.downloadTemplate('csv');
    expect(cloSvc.downloadCloPiLinksImportTemplate).toHaveBeenCalledWith('syl_1', 'pv_1', 'csv');

    component.downloadTemplate('xlsx');
    expect(cloSvc.downloadCloPiLinksImportTemplate).toHaveBeenCalledWith('syl_1', 'pv_1', 'xlsx');
  });

  it('báo lỗi khi thiếu phiên bản CTĐT và không gọi tải mẫu', () => {
    fixture.componentRef.setInput('programVersionId', '');
    fixture.detectChanges();
    component.downloadTemplate('csv');
    expect(cloSvc.downloadCloPiLinksImportTemplate).not.toHaveBeenCalled();
    expect(component.errorMessage()).toContain('phiên bản CTĐT');
  });

  it('hiển thị lỗi backend dạng Blob khi tải mẫu cho phiên bản không phù hợp', async () => {
    const message = 'Học phần của đề cương không thuộc phiên bản CTĐT';
    const body = new Blob([JSON.stringify({ status: 422, message })], { type: 'application/json' });
    cloSvc.downloadCloPiLinksImportTemplate.mockReturnValueOnce(
      throwError(() => new HttpErrorResponse({ status: 422, error: body })),
    );
    component.downloadTemplate('xlsx');
    await vi.waitFor(() => expect(component.errorMessage()).toBe(message));
    expect(alertSvc.error).toHaveBeenCalledWith(message);
  });

  it('hiển thị hướng dẫn PI tham khảo và các cột cần điền', () => {
    const text = document.body.textContent ?? '';
    expect(text).toContain('PI tham khao - khong sua');
    expect(text).toContain('PI_hop_le_tham_khao');
    expect(text).toContain('piCode');
    expect(text).toContain('linkWeight');
    expect(text).toContain('toàn bộ PI');
    expect(text).toContain('tự động cập nhật danh sách học phần đóng góp cho từng PI');
  });

  it('hiển thị lỗi PI không hợp lệ khi xem trước và khi xác nhận import', () => {
    const message = 'PI PI1.1 không được khai báo cho học phần trong phiên bản CTĐT';
    const error = new HttpErrorResponse({ status: 422, error: { status: 422, message } });
    component.selectedFile.set(new File(['test'], 'links.csv'));
    cloSvc.previewImportCloPiLinks.mockReturnValueOnce(throwError(() => error));
    component.previewLinks();
    expect(component.errorMessage()).toBe(message);
    expect(component.step()).toBe(1);
    cloSvc.importCloPiLinks.mockReturnValueOnce(throwError(() => error));
    component.submitImport();
    expect(component.errorMessage()).toBe(message);
    expect(component.isImporting()).toBe(false);
  });

  it('kiểm tra định dạng tệp hợp lệ (.csv/.xlsx) và từ chối .pdf/.xls', () => {
    const pdfFile = new File(['abc'], 'links.pdf', { type: 'application/pdf' });
    component.onFileSelected({ target: { files: [pdfFile] } } as unknown as Event);
    expect(component.selectedFile()).toBeNull();
    expect(component.errorMessage()).toBeTruthy();

    const xlsxFile = new File(['xlsx'], 'links.xlsx', { type: 'application/octet-stream' });
    component.onFileSelected({ target: { files: [xlsxFile] } } as unknown as Event);
    expect(component.selectedFile()).toBe(xlsxFile);
    expect(component.errorMessage()).toBeNull();
  });

  it('chạy Bước 1 -> Bước 2 xem trước và ánh xạ cloId sang mã CLO từ clos input', () => {
    const csvFile = new File(['cloCode,piCode,weight\nCLO1,PI1.1,0.5'], 'links.csv', { type: 'text/csv' });
    component.selectedFile.set(csvFile);

    component.previewLinks();
    expect(cloSvc.previewImportCloPiLinks).toHaveBeenCalledWith('syl_1', 'pv_1', csvFile);
    expect(component.step()).toBe(2);
    expect(component.previewResult()?.linkCount).toBe(1);
    expect(component.resolveCloCode('clo_1')).toBe('CLO1');
    expect(component.resolveCloCode('clo_unknown')).toBe('clo_unknown');
  });

  it('xác nhận Import gọi importCloPiLinks, phát sự kiện imported và đóng modal', () => {
    const csvFile = new File(['cloCode,piCode,weight\nCLO1,PI1.1,0.5'], 'links.csv', { type: 'text/csv' });
    component.selectedFile.set(csvFile);
    const importedSpy = vi.spyOn(component.imported, 'emit');
    const closedSpy = vi.spyOn(component.closed, 'emit');

    component.submitImport();
    expect(cloSvc.importCloPiLinks).toHaveBeenCalledWith('syl_1', 'pv_1', csvFile);
    expect(alertSvc.success).toHaveBeenCalledWith(expect.stringContaining('1 liên kết CLO-PI'));
    expect(importedSpy).toHaveBeenCalledWith(mockImportRes);
    expect(closedSpy).toHaveBeenCalled();
  });

  it('hiển thị thông báo lỗi HTTP 422 khi xem trước thất bại', () => {
    const csvFile = new File(['cloCode,piCode\n'], 'links.csv', { type: 'text/csv' });
    component.selectedFile.set(csvFile);
    cloSvc.previewImportCloPiLinks.mockReturnValueOnce(
      throwError(() => new HttpErrorResponse({
        status: 422,
        error: { status: 422, code: 'VALIDATION_ERROR', message: 'Tổng trọng số vượt quá 1.0' },
      })),
    );

    component.previewLinks();
    expect(component.isPreviewLoading()).toBe(false);
    expect(component.step()).toBe(1);
    expect(component.errorMessage()).toBe('Tổng trọng số vượt quá 1.0');
  });

  it('hiển thị rõ thông báo lỗi 422 CLO_PI_LINK_LOCKED từ backend khi preview hoặc submit import', () => {
    const csvFile = new File(['cloCode,piCode,linkWeight\nCLO1,PI1.1,0.5'], 'links.csv', { type: 'text/csv' });
    component.selectedFile.set(csvFile);

    cloSvc.previewImportCloPiLinks.mockReturnValueOnce(
      throwError(() => new HttpErrorResponse({
        status: 422,
        error: {
          status: 422,
          code: 'CLO_PI_LINK_LOCKED',
          message: 'Liên kết CLO-PI đã bị khóa, không thể import đè.',
        },
      })),
    );
    component.previewLinks();
    expect(component.errorMessage()).toBe('Liên kết CLO-PI đã bị khóa, không thể import đè.');
    expect(alertSvc.error).toHaveBeenCalledWith('Liên kết CLO-PI đã bị khóa, không thể import đè.');

    cloSvc.importCloPiLinks.mockReturnValueOnce(
      throwError(() => new HttpErrorResponse({
        status: 422,
        error: {
          status: 422,
          code: 'CLO_PI_LINK_LOCKED',
          message: 'Liên kết CLO-PI đã được thiết lập trước đó.',
        },
      })),
    );
    component.submitImport();
    expect(component.isImporting()).toBe(false);
    expect(component.errorMessage()).toBe('Liên kết CLO-PI đã được thiết lập trước đó.');
    expect(alertSvc.error).toHaveBeenCalledWith('Liên kết CLO-PI đã được thiết lập trước đó.');
  });
});
