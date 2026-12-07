import { ChangeDetectionStrategy, Component, input } from '@angular/core';

/**
 * Khung căn giữa dùng chung cho các trang xác thực (Đăng nhập, Đăng ký, Đặt lại mật khẩu, Đổi mật khẩu lần đầu).
 */
@Component({
  selector: 'app-auth-page-shell',
  templateUrl: './auth-page-shell.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AuthPageShellComponent {
  readonly title = input.required<string>();
  readonly headingTag = input<'h1' | 'h2'>('h1');
  readonly subtitle = input<string | null>(null);
  readonly containerClass = input<string>('py-2');
  readonly ready = input<boolean>(true);
}
