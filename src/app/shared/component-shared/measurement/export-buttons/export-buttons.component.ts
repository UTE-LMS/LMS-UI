import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';
import { NzButtonModule } from 'ng-zorro-antd/button';

export type ExportFileFormat = 'csv' | 'xlsx';

/**
 * Cặp nút Xuất Excel / Xuất CSV dùng chung cho phân tích và báo cáo.
 */
@Component({
  selector: 'app-export-buttons',
  imports: [NzButtonModule],
  templateUrl: './export-buttons.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ExportButtonsComponent {
  readonly size = input<'default' | 'small'>('default');
  readonly buttonType = input<'default' | 'link'>('default');
  readonly showIcons = input<boolean>(true);
  readonly csvFirst = input<boolean>(false);
  readonly disabled = input<boolean>(false);
  readonly loadingFormat = input<ExportFileFormat | null>(null);
  readonly excelLabel = input<string>('Xuất Excel');
  readonly csvLabel = input<string>('Xuất CSV');

  readonly exportFormat = output<ExportFileFormat>();
}
