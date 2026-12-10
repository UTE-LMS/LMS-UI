import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { SectionCloWeightTotalsStatus } from '@models/assessment/assessment.model';
import { formatWeightPercent } from '../../assessments.util';

/**
 * Nhãn trạng thái tổng trọng số CLO của lớp do backend trả (status + totalWeight):
 * vượt / đủ 100% / chưa đủ (chữ + biểu tượng + màu, không chỉ dùng màu).
 * Vượt bao nhiêu chỉ tính để hiển thị từ totalWeight backend trả, không tự cộng tổng từ các bài.
 */
@Component({
  selector: 'app-clo-weight-status-chip',
  templateUrl: './clo-weight-status-chip.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class CloWeightStatusChipComponent {
  readonly status = input.required<SectionCloWeightTotalsStatus>();
  readonly totalWeight = input.required<number>();

  readonly excessWeight = computed(() => Math.max(0, (this.totalWeight() ?? 0) - 1));
  readonly remainingWeight = computed(() => Math.max(0, 1 - (this.totalWeight() ?? 0)));

  protected readonly formatWeightPercent = formatWeightPercent;
}
