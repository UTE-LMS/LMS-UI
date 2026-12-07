import { ChangeDetectionStrategy, Component, input } from '@angular/core';

export interface IImportSummaryItem {
  label: string;
  value: number;
  tone?: 'neutral' | 'success' | 'danger' | 'info';
}

/**
 * Lưới thẻ thống kê kết quả sau khi import (Tổng số dòng, Thành công/Thêm mới, Lỗi/Cập nhật).
 */
@Component({
  selector: 'app-import-result-summary',
  templateUrl: './import-result-summary.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ImportResultSummaryComponent {
  readonly items = input.required<readonly IImportSummaryItem[]>();
}
