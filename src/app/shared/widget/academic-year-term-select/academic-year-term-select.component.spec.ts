import { ComponentFixture, TestBed } from '@angular/core/testing';
import { IAcademicYearGroup } from '@models/course/term.model';
import { TermService } from '@services/course/term.service';
import { of } from 'rxjs';
import { AcademicYearTermSelectComponent } from './academic-year-term-select.component';

describe('AcademicYearTermSelectComponent (ADR 0018)', () => {
  let fixture: ComponentFixture<AcademicYearTermSelectComponent>;
  let component: AcademicYearTermSelectComponent;

  const mockGroups: IAcademicYearGroup[] = [
    {
      academicYear: '2025-2026',
      terms: [
        { id: 't1', code: '2025-2026-HK1', academicYear: '2025-2026', semester: 1, sortOrder: 20251, status: 'OPEN' },
        { id: 't2', code: '2025-2026-HK2', academicYear: '2025-2026', semester: 2, sortOrder: 20252, status: 'SCORE_LOCKED' },
      ],
    },
    {
      academicYear: '2024-2025',
      terms: [
        { id: 't3', code: '2024-2025-HK1', academicYear: '2024-2025', semester: 1, sortOrder: 20241, status: 'CLOSED' },
      ],
    },
  ];

  const termSvc = {
    getGroupedTerms: vi.fn(() => of(mockGroups)),
  };

  beforeEach(async () => {
    vi.clearAllMocks();
    termSvc.getGroupedTerms.mockReturnValue(of(mockGroups));

    await TestBed.configureTestingModule({
      imports: [AcademicYearTermSelectComponent],
      providers: [
        { provide: TermService, useValue: termSvc },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(AcademicYearTermSelectComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('lazy-load getGroupedTerms khi mở dropdown (không gọi lúc khởi tạo)', () => {
    expect(termSvc.getGroupedTerms).not.toHaveBeenCalled();

    fixture.componentRef.setInput('statusFilter', 'OPEN');
    component.onDropdownOpenChange(true);

    expect(termSvc.getGroupedTerms).toHaveBeenCalledTimes(1);
    expect(termSvc.getGroupedTerms).toHaveBeenCalledWith(undefined, 'OPEN');
    expect(component.yearOptions()).toEqual(['2025-2026', '2024-2025']);
  });

  it('chế độ filter: chọn năm học trả academicYear (termId=null); chọn kỳ tự đồng bộ năm học', () => {
    fixture.componentRef.setInput('mode', 'filter');
    component.loadGroups();
    const emitted: unknown[] = [];
    component.selectionChange.subscribe(v => emitted.push(v));

    component.onYearModelChange('2025-2026');
    expect(emitted[0]).toEqual({ academicYear: '2025-2026', termId: null, termIds: [] });

    component.onSingleTermModelChange('t3');
    expect(emitted[1]).toEqual({ academicYear: '2024-2025', termId: 't3', termIds: ['t3'] });
  });

  it('chế độ multiple (Analytics): chọn năm học tự chọn toàn bộ termIds của năm đó (tôn trọng allowedTermIds)', () => {
    fixture.componentRef.setInput('mode', 'multiple');
    component.loadGroups();
    const emitted: unknown[] = [];
    component.selectionChange.subscribe(v => emitted.push(v));

    component.onYearModelChange('2025-2026');
    expect(emitted[0]).toEqual({ academicYear: '2025-2026', termId: null, termIds: ['t1', 't2'] });

    fixture.componentRef.setInput('allowedTermIds', ['t2']);
    fixture.detectChanges();
    component.onYearModelChange('2025-2026');
    expect(emitted[1]).toEqual({ academicYear: '2025-2026', termId: null, termIds: ['t2'] });
  });

  it('chế độ single với disableNonOpen: vô hiệu hóa học kỳ không còn OPEN', () => {
    fixture.componentRef.setInput('mode', 'single');
    fixture.componentRef.setInput('disableNonOpen', true);
    component.loadGroups();

    const terms = component.effectiveGroups()[0].terms;
    expect(terms[0].status).toBe('OPEN');
    expect(terms[1].status).toBe('SCORE_LOCKED');
    expect(component.yearOptions()).toEqual(['2025-2026', '2024-2025']);
  });
});
