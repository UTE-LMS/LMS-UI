import { DecimalPipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, input, output } from '@angular/core';
import { PLACEHOLDER } from '@constants/measurement-display.constant';
import {
  IAssessmentCloPassFailSummary,
  IAssessmentScoreBucket,
  IAssessmentScoreSummaryResponse,
} from '@models/assessment/assessment.model';
import { NzButtonModule } from 'ng-zorro-antd/button';
import { formatNumber } from '../../assessments.util';

export interface IDonutSegment {
  readonly key: 'passed' | 'failed' | 'insufficient';
  readonly label: string;
  readonly count: number;
  readonly color: string;
  readonly dashArray: string;
  readonly dashOffset: number;
}

export interface IScoreBucketBar {
  readonly label: string;
  readonly count: number;
  readonly heightPercent: number;
  readonly ratioHint: string;
}

export interface ICloBarView {
  readonly cloId: string;
  readonly cloCode: string;
  readonly passThreshold: number | null;
  readonly evaluated: number;
  readonly passed: number;
  readonly failed: number;
  readonly insufficientData: number;
  readonly passRate: number | null;
  readonly passRateOfEnrolled: number | null;
  readonly passedWidth: number;
  readonly failedWidth: number;
  readonly insufficientWidth: number;
}

const DONUT_RADIUS = 54;
const DONUT_CIRCUMFERENCE = 2 * Math.PI * DONUT_RADIUS;

/**
 * Biểu đồ Đạt / Chưa đạt (Donut + phân rã theo CLO) và biểu đồ Phổ điểm (Column Bar) cho trang Điểm bài kiểm tra.
 * Toàn bộ số đếm, tỷ lệ và khoảng điểm lấy nguyên từ backend `GET /api/v1/assessments/{id}/scores/summary`;
 * component chỉ quy đổi độ dài/chiều cao thuần hiển thị để vẽ SVG/CSS.
 */
@Component({
  selector: 'app-assessment-score-charts',
  templateUrl: './assessment-score-charts.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [DecimalPipe, NzButtonModule],
})
export class AssessmentScoreChartsComponent {
  readonly summary = input<IAssessmentScoreSummaryResponse | null>(null);
  readonly loading = input<boolean>(false);
  readonly error = input<boolean>(false);
  readonly retry = output<void>();

  protected readonly placeholder = PLACEHOLDER;
  protected readonly formatNumber = formatNumber;
  protected readonly donutRadius = DONUT_RADIUS;
  protected readonly donutCircumference = DONUT_CIRCUMFERENCE;

  readonly passFail = computed(() => this.summary()?.passFail ?? null);
  readonly scoreDistribution = computed(() => this.summary()?.scoreDistribution ?? null);

  readonly donutSegments = computed<IDonutSegment[]>(() => {
    const pf = this.passFail();
    if (!pf) {
      return [];
    }
    const total = pf.passed + pf.failed + pf.insufficientData;
    if (total <= 0) {
      return [];
    }
    const raw: { key: IDonutSegment['key']; label: string; count: number; color: string; }[] = [
      { key: 'passed', label: 'Đạt', count: pf.passed, color: '#10b981' },
      { key: 'failed', label: 'Chưa đạt', count: pf.failed, color: '#f43f5e' },
      { key: 'insufficient', label: 'Thiếu dữ liệu', count: pf.insufficientData, color: '#f59e0b' },
    ];

    let accumulated = 0;
    return raw
      .filter(seg => seg.count > 0)
      .map(seg => {
        const length = (seg.count / total) * DONUT_CIRCUMFERENCE;
        const offset = -accumulated;
        accumulated += length;
        return {
          ...seg,
          dashArray: `${length} ${DONUT_CIRCUMFERENCE - length}`,
          dashOffset: offset,
        };
      });
  });

  readonly cloBars = computed<ICloBarView[]>(() => {
    const pf = this.passFail();
    const list: readonly IAssessmentCloPassFailSummary[] = pf?.byClo ?? [];
    return list.map(item => {
      const total = item.passed + item.failed + item.insufficientData;
      const pct = (n: number): number => (total > 0 ? (n / total) * 100 : 0);
      const trimmedCode = item.cloCode?.trim() ?? '';
      return {
        cloId: item.cloId,
        cloCode: trimmedCode.length > 0 ? trimmedCode : item.cloId,
        passThreshold: item.passThreshold,
        evaluated: item.evaluated,
        passed: item.passed,
        failed: item.failed,
        insufficientData: item.insufficientData,
        passRate: item.passRate,
        passRateOfEnrolled: item.passRateOfEnrolled,
        passedWidth: pct(item.passed),
        failedWidth: pct(item.failed),
        insufficientWidth: pct(item.insufficientData),
      };
    });
  });

  readonly bucketBars = computed<IScoreBucketBar[]>(() => {
    const dist = this.scoreDistribution();
    const buckets: readonly IAssessmentScoreBucket[] = dist?.buckets ?? [];
    if (buckets.length === 0) {
      return [];
    }
    const maxCount = buckets.reduce((acc, b) => Math.max(acc, b.count), 0);
    return buckets.map(b => {
      const heightPercent = maxCount > 0 && b.count > 0 ? Math.max(6, (b.count / maxCount) * 100) : 0;
      const minPct = Math.round(b.minRatio * 100);
      const maxPct = Math.round(b.maxRatio * 100);
      const ratioHint = `${minPct}% - ${b.inclusiveMax ? '' : '<'}${maxPct}%`;
      return {
        label: b.label,
        count: b.count,
        heightPercent,
        ratioHint,
      };
    });
  });
}
