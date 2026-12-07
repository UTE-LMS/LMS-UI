import { HttpErrorResponse } from '@angular/common/http';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { SystemConstant } from '@constants/system.constant';
import { IAssessment } from '@models/assessment/assessment.model';
import { IImportBatch } from '@models/assessment/score-import.model';
import { ISection } from '@models/course/section.model';
import { ITerm } from '@models/course/term.model';
import { AssessmentService } from '@services/assessment/assessment.service';
import { ScoreImportService } from '@services/assessment/score-import.service';
import { AuthService } from '@services/auth/auth.service';
import { SectionService } from '@services/course/section.service';
import { TermService } from '@services/course/term.service';
import { ToastrService } from 'ngx-toastr';
import { of, throwError } from 'rxjs';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { OVERWRITE_REASON_MAX_LENGTH, ScoreImportComponent } from './score-import.component';

describe('ScoreImportComponent', () => {
  let component: ScoreImportComponent;
  let fixture: ComponentFixture<ScoreImportComponent>;
  let assessmentSvc: {
    getAssessment: ReturnType<typeof vi.fn>;
  };
  let sectionSvc: {
    getSection: ReturnType<typeof vi.fn>;
  };
  let termSvc: {
    getTermById: ReturnType<typeof vi.fn>;
  };
  let authSvc: {
    getRoles: ReturnType<typeof vi.fn>;
    getUserId: ReturnType<typeof vi.fn>;
  };
  let scoreImportSvc: {
    createBatch: ReturnType<typeof vi.fn>;
    validateBatch: ReturnType<typeof vi.fn>;
    confirmBatch: ReturnType<typeof vi.fn>;
    rollbackBatch: ReturnType<typeof vi.fn>;
    getErrors: ReturnType<typeof vi.fn>;
    downloadTemplateCsv: ReturnType<typeof vi.fn>;
    previewFile: ReturnType<typeof vi.fn>;
  };
  let router: Router;
  let toastr: {
    success: ReturnType<typeof vi.fn>;
    info: ReturnType<typeof vi.fn>;
    error: ReturnType<typeof vi.fn>;
  };

  const mockSection: ISection = {
    id: 'sec_1',
    code: 'CS101-01',
    courseId: 'c_1',
    syllabusId: 'syl_1',
    syllabusStatus: 'CONFIRMED',
    termId: 'term_1',
    lecturerIds: ['gv_1'],
    status: 'OPEN',
  };

  const mockTerm: ITerm = {
    id: 'term_1',
    code: '2025-2026-HK1',
    academicYear: '2025-2026',
    semester: 1,
    sortOrder: 20251,
    status: 'OPEN',
  };

  const mockAssessment: IAssessment = {
    id: 'ass_1',
    syllabusId: 'syl_1',
    sectionId: 'sec_1',
    code: 'GK',
    scope: 'SECTION',
    name: 'Bài thi giữa kỳ',
    type: 'MIDTERM',
    status: 'LOCKED',
    locked: true,
    cloWeights: [{ cloId: 'clo_1', weight: 1.0 }],
    items: [
      { id: 'item_1', code: 'Q1', bloomLevel: 3, outcomeMappings: [{ cloId: 'clo_1', maxScore: 5 }] },
      { id: 'item_2', code: 'Q2', bloomLevel: 4, outcomeMappings: [{ cloId: 'clo_1', maxScore: 5 }] },
    ],
  };

  const mockBatch: IImportBatch = {
    id: 'batch_1',
    sectionId: 'sec_1',
    assessmentId: 'ass_1',
    fileName: 'diem.csv',
    status: 'VALIDATED',
    stats: {
      totalRows: 40,
      validRows: 40,
      errorRows: 0,
      scoreCount: 80,
    },
    uploadedBy: 'gv1',
    createdAt: '2026-11-13T00:00:00Z',
  };

  beforeEach(async () => {
    assessmentSvc = {
      getAssessment: vi.fn(() => of(mockAssessment)),
    };
    sectionSvc = {
      getSection: vi.fn(() => of(mockSection)),
    };
    termSvc = {
      getTermById: vi.fn(() => of(mockTerm)),
    };
    authSvc = {
      getRoles: vi.fn(() => [SystemConstant.ROLE.LECTURER]),
      getUserId: vi.fn(() => 'gv_1'),
    };
    scoreImportSvc = {
      createBatch: vi.fn(() => of({ ...mockBatch, status: 'UPLOADED' })),
      validateBatch: vi.fn(() => of(mockBatch)),
      confirmBatch: vi.fn(() => of({ ...mockBatch, status: 'CONFIRMED' })),
      rollbackBatch: vi.fn(() => of({ ...mockBatch, status: 'ROLLED_BACK' })),
      getErrors: vi.fn(() => of({ content: [], page: 0, size: 50, totalElements: 0, totalPages: 0, last: true })),
      downloadTemplateCsv: vi.fn(() => of(new Blob(['MaSV,HoTen\r\n'], { type: 'text/csv' }))),
      previewFile: vi.fn(() => of({ headers: ['MSSV', 'Q1', 'Q2'], rowCount: 1 })),
    };
    toastr = {
      success: vi.fn(),
      info: vi.fn(),
      error: vi.fn(),
    };

    await TestBed.configureTestingModule({
      imports: [ScoreImportComponent],
      providers: [
        provideRouter([]),
        { provide: AssessmentService, useValue: assessmentSvc },
        { provide: SectionService, useValue: sectionSvc },
        { provide: TermService, useValue: termSvc },
        { provide: AuthService, useValue: authSvc },
        { provide: ScoreImportService, useValue: scoreImportSvc },
        { provide: ToastrService, useValue: toastr },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(ScoreImportComponent);
    component = fixture.componentInstance;
    fixture.componentRef.setInput('id', 'ass_1');
    router = TestBed.inject(Router);
    vi.spyOn(router, 'navigate').mockResolvedValue(true);
    fixture.detectChanges();
  });

  it('khởi tạo và nạp thông tin bài đánh giá cùng cấu trúc câu hỏi', () => {
    expect(assessmentSvc.getAssessment).toHaveBeenCalledWith('ass_1');
    expect(component.assessment()).toEqual(mockAssessment);
    expect(component.itemMappings().length).toBe(2);
    expect(component.itemMappings()[0].itemCode).toBe('Q1');
  });

  it('báo lỗi nếu chọn tệp không phải .csv hoặc .xlsx', () => {
    const event = {
      target: {
        files: [new File(['foo'], 'test.pdf', { type: 'application/pdf' })],
      },
    } as unknown as Event;

    component.onFileChange(event);
    expect(component.errorMessage()).toContain('.csv hoặc .xlsx');
    expect(component.file()).toBeNull();
  });

  it('ADR 0015: tệp .xlsx được API đọc tiêu đề để ánh xạ cột, nguồn là EXCEL', () => {
    const xlsx = new File(['PK'], 'diem.xlsx', { type: 'application/octet-stream' });

    component.onFileChange({ target: { files: [xlsx] } } as unknown as Event);

    expect(scoreImportSvc.previewFile).toHaveBeenCalledWith('sec_1', 'ass_1', xlsx);
    expect(component.file()).toBe(xlsx);
    expect(component.csvHeaders()).toEqual(['MSSV', 'Q1', 'Q2']);
    expect(component.sourceSystem()).toBe('EXCEL');
    expect(component.itemMappings().map(m => m.column)).toEqual(['Q1', 'Q2']);
    expect(component.isReadingHeaders()).toBe(false);
  });

  it('ADR 0015: API không đọc được tệp .xlsx thì báo lỗi và bỏ tệp đã chọn', () => {
    scoreImportSvc.previewFile.mockReturnValue(throwError(() => new HttpErrorResponse({
      status: 400,
      error: { timestamp: 't', status: 400, code: 'VALIDATION_ERROR', message: 'Không đọc được tệp .xlsx', path: '/x' },
    })));

    component.onFileChange({ target: { files: [new File(['PK'], 'hong.xlsx')] } } as unknown as Event);

    expect(component.file()).toBeNull();
    expect(component.csvHeaders()).toEqual([]);
    expect(component.errorMessage()).toContain('Không đọc được tệp .xlsx');
    expect(component.isReadingHeaders()).toBe(false);
  });

  it('ADR 0015: chọn lại tệp .csv sau .xlsx thì nguồn trở về CSV', () => {
    component.onFileChange({ target: { files: [new File(['PK'], 'diem.xlsx')] } } as unknown as Event);
    expect(component.sourceSystem()).toBe('EXCEL');

    component.onFileChange({ target: { files: [new File(['MSSV,Q1,Q2\n1,4,4'], 'diem.csv', { type: 'text/csv' })] } } as unknown as Event);

    expect(component.sourceSystem()).toBe('CSV');
  });

  it('ADR 0015: tải tệp Excel mẫu gọi API với format xlsx và lưu tên .xlsx', () => {
    const created = vi.spyOn(URL, 'createObjectURL').mockReturnValue('blob:mock');
    const revoked = vi.spyOn(URL, 'revokeObjectURL').mockImplementation(() => undefined);
    const click = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => undefined);
    const names: string[] = [];
    const realSet = HTMLAnchorElement.prototype.setAttribute;
    vi.spyOn(HTMLAnchorElement.prototype, 'setAttribute').mockImplementation(function (this: HTMLAnchorElement, name: string, value: string) {
      if (name === 'download') {
        names.push(value);
      }
      realSet.call(this, name, value);
    });

    component.downloadTemplateCsv('xlsx');

    expect(scoreImportSvc.downloadTemplateCsv).toHaveBeenCalledWith('ass_1', 'xlsx');
    expect(names[0]).toMatch(/-scores-template\.xlsx$/);
    click.mockRestore();
    created.mockRestore();
    revoked.mockRestore();
  });

  it('uploadAndValidate kiểm tra hợp lệ các cột ánh xạ trước khi gửi API', () => {
    component.file.set(new File(['MSSV,Q1,Q2\n20110001,4,4'], 'diem.csv', { type: 'text/csv' }));
    // Chưa ánh xạ câu hỏi
    component.uploadAndValidate();
    expect(component.errorMessage()).toContain('Vui lòng chọn cột');

    // Gán ánh xạ hợp lệ
    component.itemMappings.set([
      { column: 'Q1', itemId: 'item_1', itemCode: 'Q1' },
      { column: 'Q2', itemId: 'item_2', itemCode: 'Q2' },
    ]);

    component.uploadAndValidate();
    expect(scoreImportSvc.createBatch).toHaveBeenCalled();
    expect(scoreImportSvc.validateBatch).toHaveBeenCalledWith('batch_1');
    expect(component.step()).toBe('PREVIEW');
    expect(component.currentBatch()).toEqual(mockBatch);
  });

  it('xác nhận lô nhập gọi confirmBatch và điều hướng về trang chi tiết', () => {
    component.currentBatch.set(mockBatch);
    component.confirmImport();

    expect(scoreImportSvc.confirmBatch).toHaveBeenCalledWith('batch_1');
    expect(toastr.success).toHaveBeenCalled();
    expect(router.navigate).toHaveBeenCalledWith(['/mng/assessments/ass_1']);
  });

  it('hủy bỏ lô nhập gọi rollbackBatch và quay về bước UPLOAD', () => {
    component.currentBatch.set(mockBatch);
    component.cancelBatch();

    expect(scoreImportSvc.rollbackBatch).toHaveBeenCalledWith('batch_1');
    expect(component.step()).toBe('UPLOAD');
    expect(component.currentBatch()).toBeNull();
  });

  it('hiển thị danh sách lỗi nếu batch có trạng thái HAS_ERRORS', () => {
    scoreImportSvc.validateBatch.mockReturnValue(of({ ...mockBatch, status: 'HAS_ERRORS' }));
    scoreImportSvc.getErrors.mockReturnValue(of({
      content: [
        { rowNumber: 2, column: 'Q1', errorType: 'SCORE_EXCEEDS_MAX', rawValue: '12', message: 'Điểm vượt quá tối đa' },
      ],
      page: 0,
      size: 50,
      totalElements: 1,
      totalPages: 1,
      last: true,
    }));

    component.file.set(new File(['MSSV,Q1,Q2\n20110001,12,4'], 'diem.csv', { type: 'text/csv' }));
    component.itemMappings.set([
      { column: 'Q1', itemId: 'item_1', itemCode: 'Q1' },
      { column: 'Q2', itemId: 'item_2', itemCode: 'Q2' },
    ]);

    component.uploadAndValidate();
    expect(scoreImportSvc.getErrors).toHaveBeenCalledWith('batch_1', 0, 100);
    expect(component.errors().length).toBe(1);
  });

  it('xử lý lỗi tải dữ liệu bài đánh giá ban đầu', () => {
    assessmentSvc.getAssessment.mockReturnValue(throwError(() => ({ status: 404 })));
    component.loadAssessment();
    expect(component.errorMessage()).toBeTruthy();
  });

  it('downloadTemplateCsv gọi API tải tệp CSV mẫu', () => {
    const createObjectUrlSpy = vi.spyOn(URL, 'createObjectURL').mockReturnValue('blob:mock');
    const revokeObjectUrlSpy = vi.spyOn(URL, 'revokeObjectURL').mockImplementation(() => undefined);
    const clickSpy = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => undefined);

    component.downloadTemplateCsv();
    expect(scoreImportSvc.downloadTemplateCsv).toHaveBeenCalledWith('ass_1', 'csv');

    clickSpy.mockRestore();
    createObjectUrlSpy.mockRestore();
    revokeObjectUrlSpy.mockRestore();
  });

  it('không còn tùy chọn UPDATE_BLANK_ONLY và chính sách mặc định là REJECT_ON_CONFLICT không gửi reason', () => {
    const html = (fixture.nativeElement as HTMLElement).innerHTML;
    expect(html).not.toContain('UPDATE_BLANK_ONLY');

    component.file.set(new File(['MSSV,Q1,Q2\n20110001,4,4'], 'diem.csv', { type: 'text/csv' }));
    component.itemMappings.set([
      { column: 'Q1', itemId: 'item_1', itemCode: 'Q1' },
      { column: 'Q2', itemId: 'item_2', itemCode: 'Q2' },
    ]);
    component.uploadAndValidate();

    expect(scoreImportSvc.createBatch).toHaveBeenCalledWith(
      'sec_1',
      'ass_1',
      expect.any(File),
      expect.any(Object),
      'REJECT_ON_CONFLICT',
      'CSV',
      undefined,
    );
  });

  it('chính sách OVERWRITE bắt buộc reason (khác rỗng, <= 500 ký tự) và hiện cảnh báo vàng + toast kiểm toán', () => {
    component.onReimportPolicyChange('OVERWRITE');
    component.file.set(new File(['MSSV,Q1,Q2\n20110001,4,4'], 'diem.csv', { type: 'text/csv' }));
    component.itemMappings.set([
      { column: 'Q1', itemId: 'item_1', itemCode: 'Q1' },
      { column: 'Q2', itemId: 'item_2', itemCode: 'Q2' },
    ]);
    fixture.detectChanges();

    const warningEl = (fixture.nativeElement as HTMLElement).querySelector('#overwrite-policy-warning');
    expect(warningEl?.textContent).toContain('SCORE_UPDATE');

    // Khoảng trắng không hợp lệ
    component.overwriteReason.set('   ');
    expect(component.isReasonValid()).toBe(false);
    expect(component.canUploadAndValidate()).toBe(false);
    component.uploadAndValidate();
    expect(scoreImportSvc.createBatch).not.toHaveBeenCalled();
    expect(component.errorMessage()).toContain('lý do ghi đè');

    // Quá 500 ký tự không hợp lệ
    component.overwriteReason.set('a'.repeat(OVERWRITE_REASON_MAX_LENGTH + 1));
    expect(component.isReasonValid()).toBe(false);
    component.uploadAndValidate();
    expect(scoreImportSvc.createBatch).not.toHaveBeenCalled();

    // Lý do hợp lệ -> gửi reason đã trim
    const overwriteBatch: IImportBatch = { ...mockBatch, reimportPolicy: 'OVERWRITE', reason: 'Phúc khảo giữa kỳ' };
    scoreImportSvc.validateBatch.mockReturnValue(of(overwriteBatch));
    scoreImportSvc.confirmBatch.mockReturnValue(of({ ...overwriteBatch, status: 'CONFIRMED' }));
    component.overwriteReason.set('  Phúc khảo giữa kỳ  ');
    expect(component.isReasonValid()).toBe(true);
    expect(component.canUploadAndValidate()).toBe(true);

    component.uploadAndValidate();
    expect(scoreImportSvc.createBatch).toHaveBeenCalledWith(
      'sec_1',
      'ass_1',
      expect.any(File),
      expect.any(Object),
      'OVERWRITE',
      'CSV',
      'Phúc khảo giữa kỳ',
    );

    component.confirmImport();
    expect(toastr.success).toHaveBeenCalledWith(expect.stringContaining('nhật ký kiểm toán'));
    expect(toastr.success).toHaveBeenCalledWith(expect.stringContaining('dữ liệu cũ'));
  });

  it('cho phép nhập/ghi đè điểm khi Section CLOSED và Term OPEN', () => {
    sectionSvc.getSection.mockReturnValue(of({ ...mockSection, status: 'CLOSED' }));
    termSvc.getTermById.mockReturnValue(of({
      ...mockTerm,
      status: 'OPEN',
    }));

    component.loadAssessment();
    fixture.detectChanges();

    expect(component.importBlockReason()).toBeNull();
    expect(component.canImportScores()).toBe(true);
  });

  it('chặn nhập điểm khi vai trò là DEAN/VICE_DEAN hoặc LECTURER không phụ trách lớp; cho phép ADMIN', () => {
    component.roles.set([SystemConstant.ROLE.ADMIN]);
    fixture.detectChanges();
    expect(component.importBlockReason()).toBeNull();
    expect(component.canImportScores()).toBe(true);

    component.roles.set([SystemConstant.ROLE.DEAN]);
    fixture.detectChanges();
    expect(component.importBlockReason()).toContain('giảng viên phụ trách');
    expect(component.canImportScores()).toBe(false);

    component.roles.set([SystemConstant.ROLE.LECTURER]);
    component.currentUserId.set('gv_khac');
    fixture.detectChanges();
    expect(component.importBlockReason()).toContain('trực tiếp phụ trách');
  });

  it('chặn nhập điểm theo khóa Section LOCKED, Term SCORE_LOCKED/CLOSED, Assessment DRAFT và Syllabus ARCHIVED', () => {
    sectionSvc.getSection.mockReturnValue(of({ ...mockSection, status: 'LOCKED' }));
    component.loadAssessment();
    expect(component.importBlockReason()).toContain('Lớp học phần đã khóa điểm (LOCKED)');

    sectionSvc.getSection.mockReturnValue(of(mockSection));
    termSvc.getTermById.mockReturnValue(of({ ...mockTerm, status: 'SCORE_LOCKED' }));
    component.loadAssessment();
    expect(component.importBlockReason()).toContain('SCORE_LOCKED');

    termSvc.getTermById.mockReturnValue(of({ ...mockTerm, status: 'CLOSED' }));
    component.loadAssessment();
    expect(component.importBlockReason()).toContain('CLOSED');

    termSvc.getTermById.mockReturnValue(of(mockTerm));
    assessmentSvc.getAssessment.mockReturnValue(of({ ...mockAssessment, status: 'DRAFT', locked: false }));
    component.loadAssessment();
    expect(component.importBlockReason()).toContain('khóa cấu trúc');

    assessmentSvc.getAssessment.mockReturnValue(of(mockAssessment));
    sectionSvc.getSection.mockReturnValue(of({ ...mockSection, syllabusStatus: 'ARCHIVED' }));
    component.loadAssessment();
    expect(component.importBlockReason()).toContain('ARCHIVED');
  });

  it('hiển thị trực tiếp message lỗi từ Backend khi gặp 403 / 409 / 422', () => {
    component.file.set(new File(['MSSV,Q1,Q2\n20110001,4,4'], 'diem.csv', { type: 'text/csv' }));
    component.itemMappings.set([
      { column: 'Q1', itemId: 'item_1', itemCode: 'Q1' },
      { column: 'Q2', itemId: 'item_2', itemCode: 'Q2' },
    ]);

    scoreImportSvc.createBatch.mockReturnValue(throwError(() => new HttpErrorResponse({
      status: 403,
      error: { status: 403, code: 'FORBIDDEN', message: 'Giảng viên không được phân công lớp này' },
    })));
    component.uploadAndValidate();
    expect(component.errorMessage()).toBe('Giảng viên không được phân công lớp này');

    scoreImportSvc.createBatch.mockReturnValue(throwError(() => new HttpErrorResponse({
      status: 422,
      error: { status: 422, code: 'BUSINESS_RULE', message: 'Thiếu lý do giải trình khi ghi đè điểm' },
    })));
    component.uploadAndValidate();
    expect(component.errorMessage()).toBe('Thiếu lý do giải trình khi ghi đè điểm');
  });

  it('DEAN / VICE_DEAN kiêm LECTURER được nhập điểm lớp mình phụ trách, bị chặn trên lớp GV khác hoặc khi gỡ role LECTURER', () => {
    component.roles.set([SystemConstant.ROLE.DEAN, SystemConstant.ROLE.LECTURER]);
    component.currentUserId.set('gv_1');
    component.section.set({ ...mockSection, lecturerIds: ['gv_1'] });
    expect(component.importBlockReason()).toBeNull();

    component.section.set({ ...mockSection, lecturerIds: ['gv_other'] });
    expect(component.importBlockReason()).toContain('giảng viên trực tiếp phụ trách');

    component.roles.set([SystemConstant.ROLE.VICE_DEAN]);
    component.section.set({ ...mockSection, lecturerIds: ['gv_1'] });
    expect(component.importBlockReason()).toContain('quản trị viên hoặc giảng viên');
  });
});
