import { DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { createListManagerNoFilter } from '@builder/list-mng-no-filter.builder';
import { USER_STATUS_DISPLAY } from '@constants/academic-display.constant';
import { SystemConstant } from '@constants/system.constant';
import { UrlConstant } from '@constants/url.constant';
import { IUser, UserStatus } from '@models/user/user.model';
import { AuthService } from '@services/auth/auth.service';
import { buildReadError, toUserError } from '@services/common/api-error.util';
import { UserService } from '@services/user/user.service';
import { ImportTemplateFormat } from '@services/common/import-file.util';
import { CsvImportModalComponent } from '@widget/csv-import-modal/csv-import-modal.component';
import { DisplayChipComponent } from '@widget/display-chip/display-chip.component';
import { EmptyStateComponent } from '@widget/empty-state/empty-state.component';
import { ErrorStateComponent } from '@widget/error-state/error-state.component';
import { PageHeaderComponent } from '@widget/page-header/page-header.component';
import { TablePaginateComponent } from '@widget/paginate/paginate.component';
import { SearchInputComponent } from '@widget/search-input/search-input.component';
import { NzButtonModule } from 'ng-zorro-antd/button';
import { NzModalModule, NzModalService } from 'ng-zorro-antd/modal';
import { NzTableModule } from 'ng-zorro-antd/table';
import { ToastrService } from 'ngx-toastr';
import { describeRoleScope, isFacultyRequiredRole, roleLabel } from '../users.util';

@Component({
  selector: 'app-list-users',
  imports: [
    RouterLink,
    DatePipe,
    NzModalModule,
    NzTableModule,
    NzButtonModule,
    CsvImportModalComponent,
    DisplayChipComponent,
    EmptyStateComponent,
    ErrorStateComponent,
    PageHeaderComponent,
    SearchInputComponent,
    TablePaginateComponent,
  ],
  templateUrl: './list-users.component.html',
  styleUrl: './list-users.component.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ListUsersComponent {
  private readonly userSvc = inject(UserService);
  private readonly authSvc = inject(AuthService);
  private readonly alert = inject(ToastrService);
  private readonly nzModalSvc = inject(NzModalService);

  protected readonly urlConst = UrlConstant;
  protected readonly userStatusDisplay = USER_STATUS_DISPLAY;
  protected readonly roleLabel = roleLabel;
  protected readonly isFacultyRequiredRole = isFacultyRequiredRole;
  protected readonly describeRoleScope = describeRoleScope;
  protected readonly currentUserId = this.authSvc.getUserId();
  readonly isAdmin = computed(() => (this.authSvc.getRoles?.() ?? []).includes(SystemConstant.ROLE.ADMIN));
  readonly isImportModalVisible = signal(false);

  readonly downloadUserTemplate = (format: ImportTemplateFormat) => this.userSvc.downloadImportTemplate(format);
  readonly importUserCsv = (file: File) => this.userSvc.importUsers(file);

  /** Dòng đang chờ backend xử lý khóa/mở khóa, để hiện vòng quay trên đúng công tắc. */
  readonly selectedSwitcherId = signal('');

  /** Từ khóa tìm kiếm người dùng (tên đăng nhập, họ tên, email) */
  readonly searchKeyword = signal('');

  // Backend chỉ nhận page/size (API-CONTRACT.md §5.3.1) nên bỏ tham số tìm kiếm của builder.
  readonly manager = createListManagerNoFilter<IUser>(
    (page, size) => this.userSvc.filter(page - 1, size),
  );
  protected readonly usersReadError = computed(() => buildReadError('Không tải được danh sách người dùng.', {
    kind: this.manager.loadError()?.kind ?? 'SERVER',
    retryable: true,
    correlationId: this.manager.loadError()?.correlationId ?? null,
  }));

  /** Lọc danh sách người dùng hiển thị theo từ khóa tìm kiếm (UI.pdf trang 33) */
  readonly displayUsers = computed(() => {
    const list = this.manager.listData().data || [];
    const kw = this.searchKeyword().toLowerCase().trim();
    if (!kw) {
      return list;
    }
    return list.filter(u => {
      const usernameMatch = u.username.toLowerCase().includes(kw);
      const nameMatch = u.fullName?.toLowerCase().includes(kw);
      const emailMatch = u.email?.toLowerCase().includes(kw);
      return usernameMatch || nameMatch || emailMatch;
    });
  });

  hasAssignedFaculty(user: IUser): boolean {
    return Boolean(user.facultyId) || Boolean(user.facultyCode) || Boolean(user.facultyName);
  }

  clearSearch(): void {
    this.searchKeyword.set('');
  }

  openImportModal(): void {
    this.isImportModalVisible.set(true);
  }

  onImportSuccess(): void {
    this.manager.triggerReload();
  }

  /** Bấm công tắc "Cho phép đăng nhập": hỏi xác nhận rồi đổi trạng thái ACTIVE ↔ LOCKED. */
  changeStatus(user: IUser): void {
    const target: UserStatus = user.status === 'ACTIVE' ? 'LOCKED' : 'ACTIVE';
    const isLocking = target === 'LOCKED';

    // Chặn sớm để người dùng hiểu lý do; backend vẫn kiểm tra và trả 422 (US-02/AC-5).
    if (isLocking && user.id === this.currentUserId) {
      this.nzModalSvc.info({
        nzTitle: 'Không thể khóa tài khoản của bạn',
        nzContent: 'Nhờ một quản trị viên khác thực hiện.',
        nzOkText: 'Đã hiểu',
        nzWidth: 420,
      });
      return;
    }

    this.nzModalSvc.confirm({
      nzWidth: 420,
      nzTitle: isLocking ? `Khóa ${user.username}?` : `Mở khóa ${user.username}?`,
      nzContent: isLocking
        ? 'Người này không đăng nhập được nữa. Dữ liệu và lịch sử vẫn giữ. Bạn có thể mở khóa lại.'
        : 'Người này đăng nhập lại được với vai trò hiện có.',
      nzCancelText: 'Hủy',
      nzOkText: isLocking ? 'Khóa tài khoản' : 'Mở khóa',
      nzOkDanger: isLocking,
      nzOnOk: () => this.applyStatus(user, target),
    });
  }

  private applyStatus(user: IUser, target: UserStatus): void {
    const isLocking = target === 'LOCKED';
    this.selectedSwitcherId.set(user.id);
    this.userSvc.updateStatus(user.id, target).subscribe({
      next: () => {
        this.alert.success(isLocking ? 'Đã khóa tài khoản.' : 'Đã mở khóa tài khoản.');
        this.selectedSwitcherId.set('');
        this.manager.triggerReload();
      },
      error: (err: unknown) => {
        this.selectedSwitcherId.set('');
        const userErr = toUserError(err);
        if (userErr.status === 422) {
          // Quy tắc nghiệp vụ, ví dụ quản trị viên ACTIVE cuối cùng: giải thích đúng theo thông điệp an toàn của backend.
          this.nzModalSvc.info({
            nzTitle: isLocking ? `Không khóa được ${user.username}` : `Không mở khóa được ${user.username}`,
            nzContent: userErr.serverMessage ?? userErr.message,
            nzOkText: 'Đã hiểu',
            nzWidth: 420,
          });
        } else if (userErr.status >= 400 && userErr.status < 500 && userErr.status !== 403) {
          this.alert.warning(userErr.status === 404 ? 'Không tìm thấy người dùng này nữa.' : (userErr.serverMessage ?? userErr.message));
        }
        // Công tắc là điều khiển có kiểm soát nên giữ nguyên trạng thái cũ; tải lại để khớp dữ liệu mới nhất.
        this.manager.triggerReload();
      },
    });
  }
}
