import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { UrlConstant } from '@constants/url.constant';
import { AuthService } from '@services/auth/auth.service';
import { DotStoryComponent } from './components/dot-story/dot-story.component';

/**
 * Trang giới thiệu công khai ở `/`, tràn toàn màn hình nên có thanh trên và chân trang riêng. Không gọi API.
 * Người đã đăng nhập vẫn xem được trang này; khi đó nút chính dẫn thẳng tới trang chọn CTĐT.
 */
@Component({
  selector: 'app-landing',
  templateUrl: './landing.component.html',
  styleUrl: './landing.component.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink, DotStoryComponent],
})
export class LandingComponent {
  protected readonly cta = inject(AuthService).isAuthenticated()
    ? { label: 'Chọn chương trình đào tạo', shortLabel: 'Chọn CTĐT', link: UrlConstant.ROUTE.MAIN.PROGRAMS }
    : { label: 'Đăng nhập', shortLabel: 'Đăng nhập', link: UrlConstant.ROUTE.AUTH.LOGIN };

  protected readonly year = new Date().getFullYear();
}
