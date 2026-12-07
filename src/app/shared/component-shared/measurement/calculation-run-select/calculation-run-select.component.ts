import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { CalculationRunOptionView } from '@services/measurement/calculation-run-display.util';
import { NzSelectModule } from 'ng-zorro-antd/select';

/**
 * Dropdown chọn lượt tính toán đo lường dùng chung với nội dung tùy biến
 * (trạng thái chính thức/thử nghiệm, cảnh báo cần tính lại, ngữ cảnh và thời gian).
 */
@Component({
  selector: 'app-calculation-run-select',
  imports: [FormsModule, NzSelectModule],
  templateUrl: './calculation-run-select.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class CalculationRunSelectComponent {
  readonly options = input.required<readonly CalculationRunOptionView[]>();
  readonly value = input<string | null>(null);
  readonly loading = input<boolean>(false);
  readonly selectId = input<string | null>(null);
  readonly placeholder = input<string>('Chọn lượt tính');
  readonly notFoundContent = input<string>('Không có lượt tính phù hợp');
  readonly disabled = input<boolean>(false);

  readonly valueChange = output<string | null>();

  onModelChange(nextValue: string | null): void {
    this.valueChange.emit(nextValue);
  }
}
