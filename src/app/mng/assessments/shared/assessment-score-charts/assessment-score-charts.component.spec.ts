import { ComponentFixture, TestBed } from '@angular/core/testing';
import { IAssessmentScoreSummaryResponse } from '@models/assessment/assessment.model';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { AssessmentScoreChartsComponent } from './assessment-score-charts.component';

// DỮ LIỆU THỬ NGHIỆM
const MOCK_SUMMARY: IAssessmentScoreSummaryResponse = {
  assessmentId: 'ass1',
  sectionId: 'sec1',
  passFail: {
    enrolled: 60,
    evaluated: 55,
    passed: 42,
    failed: 13,
    insufficientData: 5,
    passRate: 42 / 55,
    passRateOfEnrolled: 42 / 60,
    byClo: [
      {
        cloId: 'c1',
        cloCode: 'CLO1',
        passThreshold: 0.6,
        evaluated: 55,
        passed: 44,
        failed: 11,
        insufficientData: 5,
        passRate: 0.8,
        passRateOfEnrolled: 44 / 60,
      },
    ],
  },
  scoreDistribution: {
    maxTotalScore: 10,
    scoredCount: 55,
    unscoredCount: 5,
    mean: 7.15,
    min: 2.5,
    max: 9.75,
    buckets: [
      { label: '0 - <40%', minRatio: 0, maxRatio: 0.4, inclusiveMax: false, count: 4 },
      { label: '40 - <55%', minRatio: 0.4, maxRatio: 0.55, inclusiveMax: false, count: 9 },
      { label: '55 - <70%', minRatio: 0.55, maxRatio: 0.7, inclusiveMax: false, count: 14 },
      { label: '70 - <85%', minRatio: 0.7, maxRatio: 0.85, inclusiveMax: false, count: 18 },
      { label: '85 - 100%', minRatio: 0.85, maxRatio: 1, inclusiveMax: true, count: 10 },
    ],
  },
};

describe('AssessmentScoreChartsComponent', () => {
  let fixture: ComponentFixture<AssessmentScoreChartsComponent>;
  let component: AssessmentScoreChartsComponent;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [AssessmentScoreChartsComponent],
    }).compileComponents();

    fixture = TestBed.createComponent(AssessmentScoreChartsComponent);
    component = fixture.componentInstance;
  });

  it('US-SCORES-CHART-01/AC-1: hiển thị biểu đồ Đạt/Chưa đạt (tách riêng Thiếu dữ liệu), mẫu số, CLO và 5 cột Phổ điểm', () => {
    fixture.componentRef.setInput('summary', MOCK_SUMMARY);
    fixture.detectChanges();

    const el = fixture.nativeElement as HTMLElement;
    expect(component.donutSegments().map(s => s.key)).toEqual(['passed', 'failed', 'insufficient']);
    expect(el.querySelector('[data-testid="pass-count"]')?.textContent).toContain('42 SV');
    expect(el.querySelector('[data-testid="fail-count"]')?.textContent).toContain('13 SV');
    expect(el.querySelector('[data-testid="insufficient-count"]')?.textContent).toContain('5 SV');
    expect(el.textContent).toContain('55 đủ DL / 60 ghi danh');
    expect(el.textContent).toContain('76.4%');
    expect(el.textContent).toContain('70.0%');

    expect(el.querySelectorAll('[data-testid="clo-pass-fail-row"]').length).toBe(1);
    expect(el.textContent).toContain('CLO1');
    expect(el.textContent).toContain('Ngưỡng 60%');

    expect(el.querySelectorAll('[data-testid="score-bucket-bar"]').length).toBe(5);
    expect(el.querySelector('[data-testid="score-mean"]')?.textContent).toContain('7.15');
    expect(el.textContent).toContain('không quy đổi thành 0 điểm');
  });

  it('US-SCORES-CHART-01/AC-2: bài chưa có điểm hiển thị trạng thái trống và Chưa đủ dữ liệu, không hiển thị 0%', () => {
    const emptySummary: IAssessmentScoreSummaryResponse = {
      assessmentId: 'ass1',
      sectionId: 'sec1',
      passFail: {
        enrolled: 30,
        evaluated: 0,
        passed: 0,
        failed: 0,
        insufficientData: 30,
        passRate: null,
        passRateOfEnrolled: 0,
        byClo: [],
      },
      scoreDistribution: {
        maxTotalScore: 10,
        scoredCount: 0,
        unscoredCount: 30,
        mean: null,
        min: null,
        max: null,
        buckets: [
          { label: '0 - <40%', minRatio: 0, maxRatio: 0.4, inclusiveMax: false, count: 0 },
        ],
      },
    };
    fixture.componentRef.setInput('summary', emptySummary);
    fixture.detectChanges();

    const el = fixture.nativeElement as HTMLElement;
    expect(el.textContent).toContain('Chưa đủ dữ liệu');
    expect(el.textContent).toContain('Chưa có sinh viên nào có điểm hợp lệ để hiển thị phổ điểm');
    expect(el.querySelectorAll('[data-testid="score-bucket-bar"]').length).toBe(0);
  });

  it('US-SCORES-CHART-01/AC-3: hiển thị thông báo lỗi và phát sự kiện retry khi bấm Thử lại', () => {
    const retrySpy = vi.fn();
    component.retry.subscribe(retrySpy);
    fixture.componentRef.setInput('error', true);
    fixture.detectChanges();

    const el = fixture.nativeElement as HTMLElement;
    const errBox = el.querySelector('[data-testid="score-charts-error"]');
    expect(errBox).toBeTruthy();
    errBox?.querySelector<HTMLButtonElement>('button')?.click();
    expect(retrySpy).toHaveBeenCalledTimes(1);
  });
});
