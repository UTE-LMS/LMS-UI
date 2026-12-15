import { ComponentFixture, TestBed } from '@angular/core/testing';
import { beforeEach, describe, expect, it } from 'vitest';
import {
  AggregateResultsTableComponent,
  fromAggregateResultResponse,
  fromReportSummaryRow,
  IAggregateResultRow,
} from './aggregate-results-table.component';

describe('AggregateResultsTableComponent', () => {
  let fixture: ComponentFixture<AggregateResultsTableComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [AggregateResultsTableComponent],
    }).compileComponents();

    fixture = TestBed.createComponent(AggregateResultsTableComponent);
  });

  it('hiển thị đầy đủ cột ngữ cảnh, tỷ lệ phần trăm và fallback PLACEHOLDER.INSUFFICIENT khi null', () => {
    const aggRow = fromAggregateResultResponse(
      {
        id: 'agg1',
        runId: 'run1',
        level: 'CLO',
        subjectId: 'clo1',
        subjectCode: 'CLO1',
        evaluated: 18,
        insufficientData: 2,
        mean: 0.833,
        passRate: undefined,
        passRateOfEnrolled: 0.75,
        counts: { enrolled: 20, passed: 15, failed: 3 },
      },
      'CS101-01 · HK1-2526',
    );
    fixture.componentRef.setInput('rows', [aggRow]);
    fixture.componentRef.setInput('showContext', true);
    fixture.detectChanges();

    const text = (fixture.nativeElement as HTMLElement).textContent ?? '';
    expect(text).toContain('CLO1');
    expect(text).toContain('CS101-01 · HK1-2526');
    expect(text).toContain('83.3%');
    expect(text).toContain('Chưa đủ dữ liệu');
    expect(text).toContain('75.0%');
  });

  it('map IReportSummaryRow sang IAggregateResultRow và hiển thị cột Độ đầy đủ', () => {
    const row: IAggregateResultRow = fromReportSummaryRow({
      level: 'PI',
      subjectId: 'pi1',
      subjectCode: 'PI1.1',
      enrolled: 30,
      evaluated: 27,
      passed: 24,
      failed: 3,
      insufficientData: 3,
      mean: 0.9,
      passRate: 0.889,
      passRateOfEnrolled: 0.8,
      dataCompleteness: 0.9,
    });

    fixture.componentRef.setInput('rows', [row]);
    fixture.componentRef.setInput('showDataCompleteness', true);
    fixture.componentRef.setInput('frontPagination', true);
    fixture.detectChanges();

    const text = (fixture.nativeElement as HTMLElement).textContent ?? '';
    expect(text).toContain('PI1.1');
    expect(text).toContain('90.0%');
    expect(text).toContain('88.9%');
  });
});
