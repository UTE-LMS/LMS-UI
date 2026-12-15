import { DecimalPipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { PLACEHOLDER } from '@constants/measurement-display.constant';
import { IAggregateResultResponse } from '@models/measurement/measurement.model';
import { clampRatioPercent } from '@services/measurement/calculation-run-display.util';

/**
 * Danh sách thanh mức đạt CLO hoặc PI dùng trên Dashboard (hiển thị tỷ lệ sẵn có và mẫu số kèm theo).
 */
@Component({
  selector: 'app-attainment-meter-list',
  imports: [DecimalPipe, RouterLink],
  templateUrl: './attainment-meter-list.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AttainmentMeterListComponent {
  readonly heading = input.required<string>();
  readonly headingId = input.required<string>();
  readonly subtitle = input<string>('');
  readonly items = input.required<readonly IAggregateResultResponse[]>();
  readonly emptyText = input.required<string>();
  readonly codeWidthClass = input<string>('w-24');
  readonly detailLink = input<string | null>(null);
  readonly detailLabel = input<string>('Xem chi tiết đo lường');

  protected readonly placeholder = PLACEHOLDER;
  protected readonly clampPercent = clampRatioPercent;
}
