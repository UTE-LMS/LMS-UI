import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { RouterLink } from '@angular/router';

/**
 * Khung tiêu đề trang quản trị dùng chung: liên kết quay lại (tùy chọn), nhãn nhóm (eyebrow),
 * tiêu đề chính `h1`, gạch chân xanh chuẩn UI.pdf, phụ đề, slot `[headerBadges]` và `[headerActions]`.
 */
@Component({
  selector: 'app-page-header',
  imports: [RouterLink],
  templateUrl: './page-header.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PageHeaderComponent {
  readonly title = input.required<string>();
  readonly eyebrow = input<string | null>(null);
  readonly subtitle = input<string | null>(null);
  readonly backLink = input<string | readonly string[] | null>(null);
  readonly backLabel = input<string>('Quay lại');
  readonly showUnderline = input<boolean>(false);
}
