import { DecimalPipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { RESULT_LEVEL_LABEL } from '@constants/analytics-display.constant';
import { PLACEHOLDER } from '@constants/measurement-display.constant';
import {
  IAggregateResultResponse,
  IReportSummaryRow,
  ResultLevel,
} from '@models/measurement/measurement.model';
import { EmptyStateComponent } from '@widget/empty-state/empty-state.component';
import { ScrollFocusDirective } from '@widget/scroll-focus/scroll-focus.directive';
import { NzTableModule } from 'ng-zorro-antd/table';
import { NzTagModule } from 'ng-zorro-antd/tag';

export interface IAggregateResultRow {
  key: string;
  level: ResultLevel;
  subjectCode?: string | null;
  subjectId: string;
  contextText?: string | null;
  enrolled: number;
  evaluated: number;
  passed: number;
  failed: number;
  insufficientData: number;
  mean: number | null;
  passRate: number | null;
  passRateOfEnrolled: number | null;
  dataCompleteness?: number | null;
}

/** Chuyển kết quả tổng hợp từ API đo lường sang dòng chuẩn hóa cho bảng dùng chung. */
export function fromAggregateResultResponse(
  agg: IAggregateResultResponse,
  contextText: string | null = null,
): IAggregateResultRow {
  return {
    key: agg.id,
    level: agg.level,
    subjectCode: agg.subjectCode,
    subjectId: agg.subjectId,
    contextText,
    enrolled: agg.counts?.enrolled ?? 0,
    evaluated: agg.evaluated,
    passed: agg.counts?.passed ?? 0,
    failed: agg.counts?.failed ?? 0,
    insufficientData: agg.insufficientData,
    mean: agg.mean ?? null,
    passRate: agg.passRate ?? null,
    passRateOfEnrolled: agg.passRateOfEnrolled ?? null,
    dataCompleteness: agg.dataCompleteness ?? null,
  };
}

/** Chuyển dòng tóm tắt báo cáo sang dòng chuẩn hóa cho bảng dùng chung. */
export function fromReportSummaryRow(row: IReportSummaryRow): IAggregateResultRow {
  return {
    key: `${row.subjectId}-${row.assessmentId ?? ''}`,
    level: row.level,
    subjectCode: row.subjectCode,
    subjectId: row.subjectId,
    enrolled: row.enrolled,
    evaluated: row.evaluated,
    passed: row.passed,
    failed: row.failed,
    insufficientData: row.insufficientData,
    mean: row.mean ?? null,
    passRate: row.passRate ?? null,
    passRateOfEnrolled: row.passRateOfEnrolled ?? null,
    dataCompleteness: row.dataCompleteness ?? null,
  };
}

/**
 * Bảng kết quả tổng hợp đo lường dùng chung giữa `CalculationsPageComponent` và `ReportsPageComponent`.
 */
@Component({
  selector: 'app-aggregate-results-table',
  imports: [DecimalPipe, NzTableModule, NzTagModule, EmptyStateComponent, ScrollFocusDirective],
  templateUrl: './aggregate-results-table.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AggregateResultsTableComponent {
  readonly rows = input.required<readonly IAggregateResultRow[]>();
  readonly loading = input<boolean>(false);
  /** Ẩn cột "Cấp độ" khi cả bảng chỉ có một cấp và tiêu đề đã nêu rõ. */
  readonly showLevel = input<boolean>(true);
  readonly showContext = input<boolean>(false);
  readonly showDataCompleteness = input<boolean>(false);
  readonly frontPagination = input<boolean>(false);
  readonly pageSize = input<number>(10);
  readonly emptyText = input<string>('Chưa có kết quả tổng hợp.');
  readonly scrollX = input<string | null>('960px');

  protected readonly levelLabel = RESULT_LEVEL_LABEL;
  protected readonly placeholder = PLACEHOLDER;
}
