import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';

/**
 * Hộp cảnh báo dạng danh sách sau xem trước hoặc sau khi import (ẩn khi danh sách rỗng).
 */
@Component({
  selector: 'app-import-warnings-box',
  templateUrl: './import-warnings-box.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ImportWarningsBoxComponent {
  readonly warnings = input.required<readonly string[]>();
  readonly title = input<string>('Cảnh báo');
  readonly totalWarningCount = input<number | null>(null);
  readonly warningsTruncated = input<boolean>(false);

  protected readonly resolvedTotalCount = computed(
    () => this.totalWarningCount() ?? this.warnings().length,
  );
}
