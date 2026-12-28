import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { SystemConstant } from '@constants/system.constant';
import { UrlConstant } from '@constants/url.constant';
import { AuthService } from '@services/auth/auth.service';
import { PageHeaderComponent } from '@widget/page-header/page-header.component';
import { LecturerDashboardComponent } from './lecturer-dashboard/lecturer-dashboard.component';
import { ProgramDashboardComponent } from './program-dashboard/program-dashboard.component';

export interface IQuickLink {
  title: string;
  hint: string;
  icon: string;
  link: string;
  roles: readonly string[];
}

const ROLE = SystemConstant.MNG_ROLE;
const ROUTE = UrlConstant.ROUTE.MANAGEMENT;

/** Lối tắt theo vai trò; chỉ để tiện điều hướng, quyền thật do backend kiểm tra. */
export const QUICK_LINKS: readonly IQuickLink[] = [
  { title: 'Lớp học phần', hint: 'Danh sách lớp, ghi danh, bài đánh giá', icon: 'fa-users', link: ROUTE.SECTIONS,
    roles: [ROLE.ADMIN, ROLE.DEAN, ROLE.VICE_DEAN, ROLE.LECTURER] },
  { title: 'Đo lường', hint: 'Chạy tính và xem kết quả CLO, PI, PLO', icon: 'fa-calculator', link: ROUTE.CALCULATIONS,
    roles: [ROLE.ADMIN, ROLE.DEAN, ROLE.VICE_DEAN, ROLE.LECTURER] },
  { title: 'Báo cáo & truy vết', hint: 'Lập báo cáo, xuất CSV, truy về điểm gốc', icon: 'fa-chart-pie', link: ROUTE.REPORTS,
    roles: [ROLE.ADMIN, ROLE.DEAN, ROLE.VICE_DEAN, ROLE.LECTURER] },
  { title: 'Phân tích đa chiều', hint: 'So sánh theo học kỳ, lớp, khóa, giảng viên…', icon: 'fa-chart-column',
    link: ROUTE.ANALYTICS, roles: [ROLE.ADMIN, ROLE.DEAN, ROLE.VICE_DEAN, ROLE.LECTURER] },
  { title: 'Chương trình đào tạo', hint: 'Phiên bản CTĐT, PLO, PI', icon: 'fa-book-open', link: ROUTE.CURRICULUM,
    roles: [ROLE.ADMIN, ROLE.DEAN, ROLE.VICE_DEAN] },
  { title: 'Người dùng', hint: 'Tài khoản, vai trò, phạm vi', icon: 'fa-user-shield', link: ROUTE.USERS, roles: [ROLE.ADMIN] },
  { title: 'Nhật ký thao tác', hint: 'Ai đã làm gì, khi nào', icon: 'fa-clock-rotate-left', link: ROUTE.AUDIT_LOGS,
    roles: [ROLE.ADMIN, ROLE.DEAN, ROLE.VICE_DEAN] },
];

/**
 * Trang Tổng quan. Giảng viên xem lần tính gần nhất của lớp mình; ADMIN, DEAN, VICE_DEAN phải chọn
 * CTĐT và phiên bản trước (ADMIN chọn thêm Khoa) rồi mới thấy số liệu.
 */
@Component({
  selector: 'app-dashboard',
  templateUrl: './dashboard.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink, PageHeaderComponent, LecturerDashboardComponent, ProgramDashboardComponent],
})
export class DashboardComponent {
  private readonly authSvc = inject(AuthService);

  readonly isLecturerOnly = this.authSvc.isLecturerOnly();
  readonly quickLinks = QUICK_LINKS.filter(l => this.authSvc.hasAnyRole(l.roles));
  readonly subtitle = `Xin chào ${this.authSvc.getUsername() || 'bạn'}. ${this.isLecturerOnly
    ? 'Số liệu dưới đây chỉ thuộc phạm vi bạn được phân công.'
    : 'Kết quả đo lường được xem theo từng phiên bản chương trình đào tạo.'}`;
}
