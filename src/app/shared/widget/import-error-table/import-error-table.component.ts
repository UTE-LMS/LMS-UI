import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { ICsvImportRowError } from '@models/common/response-data.model';
import { NzTableModule } from 'ng-zorro-antd/table';

/**
 * Bảng hiển thị chi tiết các dòng bị lỗi sau khi import tệp CSV/XLSX.
 */
@Component({
  selector: 'app-import-error-table',
  imports: [NzTableModule],
  templateUrl: './import-error-table.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ImportErrorTableComponent {
  readonly errors = input.required<readonly ICsvImportRowError[]>();
  readonly failureCount = input<number | null>(null);
  readonly totalErrorCount = input<number | null>(null);
  readonly errorsTruncated = input<boolean>(false);
  readonly keyColumnLabel = input<string>('Mã');
  readonly title = input<string | null>(null);
  readonly note = input<string | null>(null);

  protected readonly resolvedTotalCount = computed(
    () => this.totalErrorCount() ?? this.failureCount() ?? this.errors().length,
  );

  protected readonly resolvedTitle = computed(() => {
    const custom = this.title();
    if (custom) {
      return custom;
    }
    return `Chi tiết các dòng lỗi (${this.resolvedTotalCount()})`;
  });
}
