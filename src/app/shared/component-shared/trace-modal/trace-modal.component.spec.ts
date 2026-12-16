import { HttpErrorResponse } from '@angular/common/http';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ReportService } from '@services/measurement/report.service';
import { of, throwError } from 'rxjs';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { TraceModalComponent } from './trace-modal.component';

describe('TraceModalComponent', () => {
  let fixture: ComponentFixture<TraceModalComponent>;
  let component: TraceModalComponent;
  let reportSvc: {
    traceStudentResult: ReturnType<typeof vi.fn>;
    traceAssessmentCloResult: ReturnType<typeof vi.fn>;
    traceScore: ReturnType<typeof vi.fn>;
  };

  beforeEach(async () => {
    reportSvc = {
      traceStudentResult: vi.fn(),
      traceAssessmentCloResult: vi.fn(),
      traceScore: vi.fn(),
    };

    await TestBed.configureTestingModule({
      imports: [TraceModalComponent],
      providers: [
        { provide: ReportService, useValue: reportSvc },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(TraceModalComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('truy vết thành công từ kết quả sinh viên tới điểm gốc', () => {
    reportSvc.traceStudentResult.mockReturnValue(of({
      id: 'sr-1',
      runId: 'run-1',
      level: 'CLO',
      subjectId: 'clo-1',
      subjectCode: 'CLO1',
      studentId: 'st-1',
      studentCode: 'SV01',
      status: 'COMPUTED',
      value: 0.85,
      inputs: [{ sourceType: 'SCORE', refId: 'sc-1', label: 'Câu 1', normalizedValue: 0.85, weight: 1 }],
    }));
    reportSvc.traceScore.mockReturnValue(of({
      scoreId: 'sc-1',
      sectionId: 'sec-1',
      assessmentId: 'as-1',
      itemId: 'it-1',
      itemCode: 'Q1',
      cloId: 'clo-1',
      cloCode: 'CLO1',
      studentId: 'st-1',
      studentCode: 'SV01',
      rawScore: 8.5,
      maxScore: 10,
      sourceRow: 3,
      fileName: 'diem.csv',
    }));

    component.drillDownStudentResult('sr-1');
    expect(component.loading()).toBe(false);
    expect(component.isForbidden()).toBe(false);
    expect(component.traceChain().length).toBe(1);

    component.drillDownScore('sc-1');
    expect(component.loading()).toBe(false);
    expect(component.scoreTrace()?.fileName).toBe('diem.csv');
  });

  it('hiển thị thông báo không có quyền truy vết rõ ràng khi traceStudentResult trả 403 Forbidden', () => {
    reportSvc.traceStudentResult.mockReturnValue(throwError(() => new HttpErrorResponse({ status: 403 })));

    component.drillDownStudentResult('sr-pi-1');

    expect(component.loading()).toBe(false);
    expect(component.isForbidden()).toBe(true);
    expect(component.error()).toContain('Bạn không có quyền truy vết kết quả đo lường này');
  });

  it('hiển thị thông báo không có quyền truy vết rõ ràng khi traceScore trả 403 Forbidden', () => {
    reportSvc.traceScore.mockReturnValue(throwError(() => new HttpErrorResponse({
      status: 403,
      error: { status: 403, message: 'Không có quyền truy vết điểm ngoài lớp phụ trách.' },
    })));

    component.drillDownScore('sc-other');

    expect(component.loading()).toBe(false);
    expect(component.isForbidden()).toBe(true);
    expect(component.error()).toBe('Không có quyền truy vết điểm ngoài lớp phụ trách.');
  });

  it('ADR 0024: truy vết từ CLO qua ASSESSMENT_CLO_RESULT đến điểm câu hỏi gốc', () => {
    reportSvc.traceStudentResult.mockReturnValue(of({
      id: 'sr-clo-1',
      runId: 'run-1',
      level: 'CLO',
      subjectId: 'clo-1',
      subjectCode: 'CLO1',
      studentId: 'st-1',
      studentCode: 'SV01',
      status: 'COMPUTED',
      value: 0.78,
      inputs: [{
        sourceType: 'ASSESSMENT_CLO_RESULT',
        refId: 'acr-1',
        label: 'Giữa kỳ - CLO1',
        normalizedValue: 0.8,
        weight: 0.4,
      }],
    }));
    reportSvc.traceAssessmentCloResult.mockReturnValue(of({
      id: 'acr-1',
      assessmentId: 'as-1',
      assessmentCode: 'GK',
      cloId: 'clo-1',
      cloCode: 'CLO1',
      studentId: 'st-1',
      studentCode: 'SV01',
      status: 'COMPUTED',
      value: 0.8,
      passThreshold: 0.5,
      passed: true,
      inputs: [{ refId: 'sc-1', label: 'Câu 1', normalizedValue: 0.8, weight: 1 }],
    }));
    reportSvc.traceScore.mockReturnValue(of({
      scoreId: 'sc-1',
      sectionId: 'sec-1',
      assessmentId: 'as-1',
      itemId: 'it-1',
      itemCode: 'Q1',
      cloId: 'clo-1',
      cloCode: 'CLO1',
      studentId: 'st-1',
      studentCode: 'SV01',
      rawScore: 8,
      maxScore: 10,
      sourceRow: 2,
      fileName: 'gk.csv',
    }));

    component.drillDownStudentResult('sr-clo-1');
    expect(component.traceChain().length).toBe(1);
    expect(component.assessmentCloTrace()).toBeNull();

    component.drillDownAssessmentCloResult('acr-1');
    expect(component.assessmentCloTrace()?.assessmentCode).toBe('GK');
    expect(component.assessmentCloTrace()?.inputs.length).toBe(1);

    component.drillDownScore('sc-1');
    expect(component.scoreTrace()?.fileName).toBe('gk.csv');
  });

  it('ADR 0024: mở modal trực tiếp bằng assessmentCloResultId và xử lý lỗi 403', () => {
    reportSvc.traceAssessmentCloResult.mockReturnValue(throwError(() => new HttpErrorResponse({ status: 403 })));
    fixture.componentRef.setInput('assessmentCloResultId', 'acr-forbidden');
    fixture.componentRef.setInput('visible', true);
    fixture.detectChanges();

    expect(reportSvc.traceAssessmentCloResult).toHaveBeenCalledWith('acr-forbidden');
    expect(component.loading()).toBe(false);
    expect(component.isForbidden()).toBe(true);
    expect(component.error()).toContain('Bạn không có quyền truy vết kết quả CLO bài kiểm tra này');
  });
});
