import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { formatWeightPercent, ISectionCloWeightSummary } from '../../assessments.util';

/**
 * Nhãn trạng thái tổng trọng số CLO của lớp: vượt / đủ 100% / còn thiếu (chữ + biểu tượng + màu, không chỉ dùng màu).
 */
@Component({
  selector: 'app-clo-weight-status-chip',
  templateUrl: './clo-weight-status-chip.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class CloWeightStatusChipComponent {
  readonly summary = input.required<ISectionCloWeightSummary>();

  protected readonly formatWeightPercent = formatWeightPercent;
}
