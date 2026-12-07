import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';
import { ImportTemplateFormat } from '@services/common/import-file.util';

/**
 * Khung hướng dẫn quy cách tệp import kèm cặp nút tải file mẫu CSV và Excel (.xlsx).
 */
@Component({
  selector: 'app-import-guide-banner',
  templateUrl: './import-guide-banner.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ImportGuideBannerComponent {
  readonly title = input<string>('Quy cách tệp nhập (.csv hoặc .xlsx)');
  readonly text = input<string>('');
  readonly csvButtonId = input<string | null>('btn-template-csv');
  readonly xlsxButtonId = input<string | null>('btn-template-xlsx');
  readonly csvTestId = input<string | null>(null);
  readonly xlsxTestId = input<string | null>(null);
  readonly csvLabel = input<string>('Tải file mẫu CSV');
  readonly xlsxLabel = input<string>('Tải file mẫu Excel');
  readonly loading = input<boolean>(false);
  readonly disabled = input<boolean>(false);
  readonly layout = input<'stacked' | 'inline'>('stacked');

  readonly downloadTemplate = output<ImportTemplateFormat>();
}
