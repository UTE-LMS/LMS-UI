import { ComponentFixture, TestBed } from '@angular/core/testing';
import { IAssessment, IAssessmentAttainmentPageResponse } from '@models/assessment/assessment.model';
import { AssessmentService } from '@services/assessment/assessment.service';
import { ReportService } from '@services/measurement/report.service';
import { of, throwError } from 'rxjs';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { AssessmentAttainmentSectionComponent } from './assessment-attainment-section.component';

/** DỮ LIỆU THỬ NGHIỆM: ID, MSSV, họ tên và số liệu CLO giả. */
describe('AssessmentAttainmentSectionComponent (ADR 0024)', () => {
  let fixture: ComponentFixture<AssessmentAttainmentSectionComponent>;
  let component: AssessmentAttainmentSectionComponent;
  let assessmentSvc: { getSectionAssessmentAttainment: ReturnType<typeof vi.fn>; };

  const baseAssessment: IAssessment = {
    id: 'a1',
    syllabusId: 'syl1',
    sectionId: 'sec1',
    code: 'GK',
    name: 'Giữa kỳ',
    scope: 'SECTION',
    status: 'SCORE_ENTERED',
    locked: true,
    cloWeights: [{ cloId: 'clo1', cloCode: 'CLO1', weight: 0.4 }],
    items: [],
    attainmentSummary: {
      calculatedAt: '2026-12-16T06:00:00Z',
      enrolledCount: 25,
      byClo: [
        {
          cloId: 'clo1',
          cloCode: 'CLO1',
          passed: 20,
          failed: 3,
          insufficientData: 2,
          mean: 0.75,
          passRate: 0.87,
          passThreshold: 0.5,
          dataCompleteness: 0.92,
        },
      ],
    },
  };

  const samplePage: IAssessmentAttainmentPageResponse = {
    assessmentId: 'a1',
    assessmentCode: 'GK',
    assessmentName: 'Giữa kỳ',
    sectionId: 'sec1',
    attainmentSummary: baseAssessment.attainmentSummary ?? null,
    studentResults: {
      content: [
        {
          id: 'acr-1',
          studentId: 'st-1',
          studentCode: 'SV001',
          studentName: 'Nguyễn Văn A',
          cloId: 'clo1',
          cloCode: 'CLO1',
          status: 'COMPUTED',
          value: 0.82,
          passThreshold: 0.5,
          passed: true,
          inputs: [{ refId: 'sc-1', normalizedValue: 0.82, weight: 1 }],
        },
        {
          id: 'acr-2',
          studentId: 'st-2',
          studentCode: 'SV002',
          studentName: 'Trần Thị B',
          cloId: 'clo1',
          cloCode: 'CLO1',
          status: 'INSUFFICIENT_DATA',
          value: null,
          passThreshold: 0.5,
          passed: null,
          inputs: [],
        },
      ],
      page: 0,
      size: 20,
      totalElements: 2,
      totalPages: 1,
      last: true,
    },
  };

  beforeEach(async () => {
    assessmentSvc = {
      getSectionAssessmentAttainment: vi.fn(() => of(samplePage)),
    };

    await TestBed.configureTestingModule({
      imports: [AssessmentAttainmentSectionComponent],
      providers: [
        { provide: AssessmentService, useValue: assessmentSvc },
        {
          provide: ReportService,
          useValue: { traceStudentResult: vi.fn(), traceAssessmentCloResult: vi.fn(), traceScore: vi.fn() },
        },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(AssessmentAttainmentSectionComponent);
    component = fixture.componentInstance;
    fixture.componentRef.setInput('assessment', baseAssessment);
    fixture.componentRef.setInput('clos', [{ id: 'clo1', syllabusId: 'syl1', courseId: 'c1', code: 'CLO1', bloomLevel: 2 }]);
    fixture.componentRef.setInput('active', true);
    fixture.detectChanges();
  });

  it('gọi API attainment khi active=true và hiển thị tóm tắt cùng chi tiết sinh viên (không hiện 0% cho INSUFFICIENT_DATA)', () => {
    expect(assessmentSvc.getSectionAssessmentAttainment).toHaveBeenCalledWith('sec1', 'a1', {
      cloId: undefined,
      passed: undefined,
      search: undefined,
      page: 0,
      size: 20,
    });
    const text = (fixture.nativeElement as HTMLElement).textContent ?? '';
    expect(text).toContain('CLO1');
    expect(text).toContain('75.0%');
    expect(text).toContain('87.0%');
    expect(text).toContain('92.0%');
    expect(text).toContain('SV001');
    expect(text).toContain('82.0%');
    expect(text).toContain('Thiếu dữ liệu');
    expect(text).not.toContain('0.0%');
  });

  it('lọc theo cloId, passed và search reset về trang 0 và gọi lại API', () => {
    component.page.set(2);
    component.selectedCloId.set('clo1');
    component.passedFilter.set('true');
    component.searchText.set('  SV001 ');
    component.onFilterChange();

    expect(component.page()).toBe(0);
    expect(assessmentSvc.getSectionAssessmentAttainment).toHaveBeenLastCalledWith('sec1', 'a1', {
      cloId: 'clo1',
      passed: true,
      search: 'SV001',
      page: 0,
      size: 20,
    });
  });

  it('mở TraceModal với assessmentCloResultId khi bấm truy vết ngược', () => {
    component.openTrace('acr-1');
    expect(component.traceAssessmentCloResultId()).toBe('acr-1');
    expect(component.traceVisible()).toBe(true);
  });

  it('hiển thị thông báo lỗi khi API /attainment thất bại', () => {
    assessmentSvc.getSectionAssessmentAttainment.mockReturnValue(throwError(() => ({ status: 500 })));
    component.loadAttainment();
    fixture.detectChanges();

    expect(component.loadError()).not.toBeNull();
    expect((fixture.nativeElement as HTMLElement).textContent ?? '').toContain('thử lại');
  });

  it('hiển thị trạng thái rỗng hướng dẫn khi bài chưa có điểm (attainmentSummary = null)', () => {
    const emptyAssessment: IAssessment = { ...baseAssessment, id: 'a2', attainmentSummary: null };
    assessmentSvc.getSectionAssessmentAttainment.mockReturnValue(of({
      ...samplePage,
      assessmentId: 'a2',
      attainmentSummary: null,
      studentResults: { content: [], page: 0, size: 20, totalElements: 0, totalPages: 0, last: true },
    }));
    fixture.componentRef.setInput('assessment', emptyAssessment);
    fixture.detectChanges();

    expect((fixture.nativeElement as HTMLElement).textContent ?? '').toContain('Bài kiểm tra chưa có điểm để tính mức đạt CLO');
  });
});
