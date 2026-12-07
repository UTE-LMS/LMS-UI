import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';
import { IAssessmentItem } from '@models/assessment/assessment.model';
import { BloomLevelLabelComponent } from '@widget/level-label/bloom-level-label.component';
import { describeMappings, formatNumber } from '../../assessments.util';

/**
 * Bảng danh sách câu hỏi của bài đánh giá (ma trận câu hỏi - CLO - điểm tối đa),
 * dùng chung giữa màn soạn, xem duyệt và xem trước import.
 */
@Component({
  selector: 'app-assessment-items-table',
  imports: [BloomLevelLabelComponent],
  templateUrl: './assessment-items-table.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AssessmentItemsTableComponent {
  readonly items = input.required<readonly IAssessmentItem[]>();
  readonly cloCodes = input.required<ReadonlyMap<string, string>>();
  readonly compact = input<boolean>(false);
  readonly editable = input<boolean>(false);
  readonly emptyMessage = input<string>('Chưa có câu hỏi nào.');

  readonly editItem = output<number>();
  readonly removeItem = output<number>();

  protected readonly describeMappings = describeMappings;
  protected readonly formatNumber = formatNumber;

  protected totalOf(item: IAssessmentItem): number {
    return item.outcomeMappings.reduce((sum, m) => sum + m.maxScore, 0);
  }
}
