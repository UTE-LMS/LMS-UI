import { HttpErrorResponse } from '@angular/common/http';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { IAcademicYearGroup } from '@models/course/term.model';
import { TermService } from '@services/course/term.service';
import { ToastrService } from 'ngx-toastr';
import { of, throwError } from 'rxjs';
import { TermModalComponent } from './term-modal.component';

describe('TermModalComponent (ADR 0018 Tạo năm học)', () => {
  let fixture: ComponentFixture<TermModalComponent>;
  let component: TermModalComponent;

  const createdGroup: IAcademicYearGroup = {
    academicYear: '2025-2026',
    terms: [
      { id: 't1', code: '2025-2026-HK1', academicYear: '2025-2026', semester: 1, sortOrder: 20251, status: 'OPEN' },
      { id: 't2', code: '2025-2026-HK2', academicYear: '2025-2026', semester: 2, sortOrder: 20252, status: 'OPEN' },
      { id: 't3', code: '2025-2026-HK3', academicYear: '2025-2026', semester: 3, sortOrder: 20253, status: 'OPEN' },
    ],
  };

  const termSvc = {
    createAcademicYear: vi.fn(() => of(createdGroup)),
  };
  const alertSvc = {
    success: vi.fn(),
    error: vi.fn(),
  };

  beforeEach(async () => {
    vi.clearAllMocks();
    termSvc.createAcademicYear.mockReturnValue(of(createdGroup));

    await TestBed.configureTestingModule({
      imports: [TermModalComponent],
      providers: [
        { provide: TermService, useValue: termSvc },
        { provide: ToastrService, useValue: alertSvc },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(TermModalComponent);
    component = fixture.componentInstance;
    fixture.componentRef.setInput('isVisible', true);
    fixture.detectChanges();
  });

  it('hiển thị preview 3 học kỳ khi nhập năm học hợp lệ YYYY-YYYY', () => {
    component.termForm.controls.academicYear.setValue('2025-2026');
    fixture.detectChanges();

    expect(component.previewTerms().map(t => t.code)).toEqual([
      '2025-2026-HK1',
      '2025-2026-HK2',
      '2025-2026-HK3',
    ]);
    expect(document.body.textContent).toContain('2025-2026-HK1');
    expect(document.body.textContent).toContain('2025-2026-HK3');
  });

  it('chặn submit khi sai định dạng (2025/2026) hoặc năm không liên tiếp (2025-2027)', () => {
    component.termForm.controls.academicYear.setValue('2025/2026');
    component.submitTerm();
    expect(component.academicYearErrorMsg()).toContain('YYYY-YYYY');
    expect(termSvc.createAcademicYear).not.toHaveBeenCalled();

    component.termForm.controls.academicYear.setValue('2025-2027');
    component.submitTerm();
    expect(component.academicYearErrorMsg()).toContain('năm bắt đầu + 1');
    expect(termSvc.createAcademicYear).not.toHaveBeenCalled();
  });

  it('gọi createAcademicYear và emit savedSuccess khi năm học hợp lệ', () => {
    const savedSpy = vi.fn();
    component.savedSuccess.subscribe(savedSpy);

    component.termForm.controls.academicYear.setValue(' 2025-2026 ');
    component.submitTerm();

    expect(termSvc.createAcademicYear).toHaveBeenCalledWith({ academicYear: '2025-2026' });
    expect(alertSvc.success).toHaveBeenCalledWith(expect.stringContaining('2025-2026'));
    expect(savedSpy).toHaveBeenCalledWith(createdGroup);
  });

  it('giữ nguyên dữ liệu và hiển thị lỗi khi backend trả 409 / 422', () => {
    termSvc.createAcademicYear.mockReturnValue(throwError(() => new HttpErrorResponse({
      status: 409,
      error: { status: 409, code: 'CONFLICT', message: 'Năm học 2025-2026 đã tồn tại' },
    })));

    component.termForm.controls.academicYear.setValue('2025-2026');
    component.submitTerm();

    expect(component.submitError()).toContain('đã tồn tại');
    expect(alertSvc.error).toHaveBeenCalledWith(expect.stringContaining('đã tồn tại'));
    expect(component.termForm.controls.academicYear.value).toBe('2025-2026');
  });
});
