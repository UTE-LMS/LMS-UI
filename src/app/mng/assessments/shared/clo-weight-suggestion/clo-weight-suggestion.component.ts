import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';
import { ICloWeightSuggestion } from '@models/assessment/assessment.model';
import { NzButtonModule } from 'ng-zorro-antd/button';
import { formatWeightPercent } from '../../assessments.util';

/**
 * Gợi ý trọng số một CLO do backend tính (phần còn lại để đủ 100%, ADR 0028).
 * Chỉ phát sự kiện khi giảng viên bấm "Áp dụng"; không tự điền và không tự lưu.
 */
@Component({
  selector: 'app-clo-weight-suggestion',
  imports: [NzButtonModule],
  templateUrl: './clo-weight-suggestion.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class CloWeightSuggestionComponent {
  readonly suggestion = input.required<ICloWeightSuggestion>();
  /** Trọng số đang có trên form, để ẩn nút khi đã bằng gợi ý. */
  readonly currentWeight = input.required<number>();
  readonly cloLabel = input.required<string>();

  readonly apply = output<number>();

  protected readonly formatWeightPercent = formatWeightPercent;
}
