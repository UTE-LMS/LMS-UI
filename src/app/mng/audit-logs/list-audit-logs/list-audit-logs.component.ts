import { DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, DestroyRef, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { createListManagerFilter } from '@builder/list-mng-filter.builder';
import { createPaginatedSelect } from '@builder/paginated-select.builder';
import { AUDIT_ACTION_LABEL, AUDIT_ENTITY_LABEL } from '@constants/analytics-display.constant';
import { toOptions } from '@constants/assessment-display.constant';
import { SystemConstant } from '@constants/system.constant';
import { AuditAction, IAuditLog, IAuditLogFilter } from '@models/common/audit-log.model';
import { IUserError } from '@models/common/user-error.model';
import { IFaculty } from '@models/faculty/faculty.model';
import { IUser } from '@models/user/user.model';
import { AuthService } from '@services/auth/auth.service';
import { buildReadError, toUserError } from '@services/common/api-error.util';
import { FacultyService } from '@services/faculty/faculty.service';
import { AuditLogService } from '@services/user/audit-log.service';
import { UserService } from '@services/user/user.service';
import { EmptyStateComponent } from '@widget/empty-state/empty-state.component';
import { ErrorStateComponent } from '@widget/error-state/error-state.component';
import { PageHeaderComponent } from '@widget/page-header/page-header.component';
import { Paginate } from '@widget/paginate/paginate.model';
import { PaginatedSelectComponent } from '@widget/paginated-select/paginated-select.component';
import { TablePaginateComponent } from '@widget/paginate/paginate.component';
import { NzButtonModule } from 'ng-zorro-antd/button';
import { NzDatePickerModule } from 'ng-zorro-antd/date-picker';
import { NzInputModule } from 'ng-zorro-antd/input';
import { NzSelectModule } from 'ng-zorro-antd/select';
import { NzTableModule } from 'ng-zorro-antd/table';
import { EMPTY, finalize, Subscription } from 'rxjs';
import {
  buildDiff, IAuditDiffRow, IScoreUpdateDetail, IScoreUpdateRow, mapAuditScoreDiffToRow, parseScoreUpdateDetail,
} from './audit-diff.util';

export { buildDiff, parseScoreUpdateDetail };
export type { IAuditDiffRow, IScoreUpdateDetail, IScoreUpdateRow };

/**
 * F01 - Nhật ký thao tác (chỉ ADMIN). Chỉ đọc: backend không có API sửa/xóa nhật ký.
 * Lọc theo hành động, thực thể, người thực hiện và khoảng thời gian (AND).
 */
@Component({
  selector: 'app-list-audit-logs',
  imports: [
    FormsModule, DatePipe, NzButtonModule, NzDatePickerModule, NzInputModule, NzSelectModule,
    NzTableModule, EmptyStateComponent, ErrorStateComponent, PageHeaderComponent, PaginatedSelectComponent, TablePaginateComponent,
  ],
  templateUrl: './list-audit-logs.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ListAuditLogsComponent {
  private readonly destroyRef = inject(DestroyRef);
  private readonly auditLogSvc = inject(AuditLogService);
  private readonly authSvc = inject(AuthService, { optional: true });
  private readonly userSvc = inject(UserService, { optional: true });
  private readonly facultySvc = inject(FacultyService, { optional: true });

  protected readonly actionLabel = AUDIT_ACTION_LABEL;
  protected readonly actionOptions = toOptions(AUDIT_ACTION_LABEL);
  protected readonly entityLabel = AUDIT_ENTITY_LABEL;
  protected readonly entityOptions = Object.entries(AUDIT_ENTITY_LABEL).map(([value, label]) => ({ value, label }));
  protected readonly formatUserLabel = (u: IUser): string => `${u.username}${u.fullName ? ` (${u.fullName})` : ''}`;
  protected readonly formatFacultyLabel = (f: IFaculty): string => `${f.code} - ${f.name}`;

  readonly userRoles = signal<string[]>(this.authSvc?.getRoles?.() ?? []);
  readonly isAdmin = computed(() => {
    const roles = this.userRoles();
    if (roles.length === 0 && !this.authSvc) {
      return true;
    }
    return roles.includes(SystemConstant.ROLE.ADMIN);
  });

  readonly userSelect = createPaginatedSelect<IUser>({
    fetchPage: ({ page, size }) => (this.isAdmin() && this.userSvc ? this.userSvc.filter(page, size) : EMPTY),
    getId: u => u.id,
    fetchById: id => (this.isAdmin() && this.userSvc?.getById ? this.userSvc.getById(id) : EMPTY),
  });

  readonly facultySelect = createPaginatedSelect<IFaculty>({
    fetchPage: ({ page, size, search }) => (
      this.isAdmin() && this.facultySvc
        ? this.facultySvc.getFaculties(page, size, search)
        : EMPTY
    ),
    getId: f => f.id,
    fetchById: id => (
      this.isAdmin() && this.facultySvc?.getFacultyById
        ? this.facultySvc.getFacultyById(id)
        : EMPTY
    ),
  });

  /** Khoảng thời gian giữ dạng Date cho date-picker; chỉ đổi sang ISO khi áp dụng bộ lọc. */
  readonly fromDate = signal<Date | null>(null);
  readonly toDate = signal<Date | null>(null);
  readonly rangeError = signal('');

  readonly selected = signal<IAuditLog | null>(null);
  readonly showOnlyChanged = signal(true);

  readonly scoreDiffRows = signal<IScoreUpdateRow[]>([]);
  readonly scoreDiffLoading = signal(false);
  readonly scoreDiffError = signal<IUserError | null>(null);
  readonly scoreDiffPage = signal(0);
  readonly scoreDiffSize = signal(50);
  readonly scoreDiffTotal = signal(0);
  readonly scoreDiffSearch = signal('');
  readonly scoreDiffCloCode = signal('');
  readonly scoreDiffItemCode = signal('');
  readonly scoreDiffHasActiveFilter = computed(() => Boolean(
    this.scoreDiffSearch().trim()
    || this.scoreDiffCloCode().trim()
    || this.scoreDiffItemCode().trim(),
  ));
  readonly scoreDiffPageConfig = computed(() => {
    const total = this.scoreDiffTotal();
    const limit = this.scoreDiffSize();
    return new Paginate<IScoreUpdateRow>(
      this.scoreDiffPage() + 1,
      Math.max(1, Math.ceil(total / limit)),
      total,
      limit,
      this.scoreDiffRows(),
    );
  });
  private scoreDiffSub: Subscription | null = null;

  constructor() {
    this.destroyRef.onDestroy(() => this.cancelScoreDiffLoad());
  }

  readonly manager = createListManagerFilter<IAuditLog, IAuditLogFilter>(
    (filter, page, size) => this.auditLogSvc.filter(filter, page - 1, size),
  );
  protected readonly auditLogsReadError = computed(() => buildReadError(
    'Không tải được nhật ký. Kiểm tra kết nối hoặc quyền truy cập.',
    {
      kind: this.manager.loadError()?.kind ?? 'SERVER',
      retryable: true,
      correlationId: this.manager.loadError()?.correlationId ?? null,
    },
  ));

  readonly diffRows = computed<IAuditDiffRow[]>(() => buildDiff(this.selected()));
  readonly scoreUpdateDetail = computed<IScoreUpdateDetail | null>(() => parseScoreUpdateDetail(this.selected()));
  readonly hasBothSnapshots = computed(() => Boolean(this.selected()?.before && this.selected()?.after));
  readonly changedDiffCount = computed(() => this.diffRows().filter(r => r.changed).length);
  readonly visibleDiffRows = computed<IAuditDiffRow[]>(() => {
    const rows = this.diffRows();
    if (this.hasBothSnapshots() && this.showOnlyChanged() && this.changedDiffCount() > 0) {
      return rows.filter(r => r.changed);
    }
    return rows;
  });

  setAction(action: AuditAction | null): void {
    this.manager.filter.action = action ?? undefined;
  }

  onUserFilterChange(userId: string | null): void {
    this.manager.filter.userId = userId ?? '';
    this.userSelect.syncSelected(userId);
  }

  onFacultyFilterChange(facultyId: string | null): void {
    this.manager.filter.facultyId = facultyId ?? '';
    this.facultySelect.syncSelected(facultyId);
  }

  search(): void {
    const from = this.fromDate();
    const to = this.toDate();
    if (from && to && from.getTime() > to.getTime()) {
      this.rangeError.set('Thời điểm bắt đầu không được sau thời điểm kết thúc.');
      return;
    }
    this.rangeError.set('');
    this.manager.filter.from = from ? from.toISOString() : undefined;
    this.manager.filter.to = to ? to.toISOString() : undefined;
    this.selected.set(null);
    this.resetScoreDiffState();
    this.manager.applySearch(true);
  }

  reset(): void {
    this.fromDate.set(null);
    this.toDate.set(null);
    this.rangeError.set('');
    this.selected.set(null);
    this.resetScoreDiffState();
    this.manager.resetFilter();
  }

  actorLabel(log: Pick<IAuditLog, 'username' | 'actorFullName' | 'userId'>): string {
    const username = log.username?.trim();
    if (username) {
      return username;
    }
    const fullName = log.actorFullName?.trim();
    if (fullName) {
      return fullName;
    }
    const userId = log.userId?.trim();
    if (userId) {
      return userId;
    }
    return 'Hệ thống';
  }

  toggleDetail(log: IAuditLog): void {
    if (this.selected()?.id === log.id) {
      this.selected.set(null);
      this.resetScoreDiffState();
      return;
    }
    this.showOnlyChanged.set(true);
    this.selected.set(log);
    this.resetScoreDiffState();
    if (parseScoreUpdateDetail(log) !== null) {
      this.loadScoreDiffs(log.id);
    }
  }

  applyScoreDiffFilter(): void {
    const current = this.selected();
    if (!current) {
      return;
    }
    this.scoreDiffPage.set(0);
    this.loadScoreDiffs(current.id);
  }

  resetScoreDiffFilter(): void {
    const current = this.selected();
    this.scoreDiffSearch.set('');
    this.scoreDiffCloCode.set('');
    this.scoreDiffItemCode.set('');
    this.scoreDiffPage.set(0);
    if (current) {
      this.loadScoreDiffs(current.id);
    }
  }

  onScoreDiffPaginateChange(cfg: Paginate<IScoreUpdateRow>): void {
    const current = this.selected();
    if (!current) {
      return;
    }
    if (cfg.limit !== this.scoreDiffSize()) {
      this.scoreDiffSize.set(Math.min(100, Math.max(1, cfg.limit)));
      this.scoreDiffPage.set(0);
    } else {
      this.scoreDiffPage.set(Math.max(0, cfg.currentPage - 1));
    }
    this.loadScoreDiffs(current.id);
  }

  retryScoreDiffs(): void {
    const current = this.selected();
    if (current) {
      this.loadScoreDiffs(current.id);
    }
  }

  private cancelScoreDiffLoad(): void {
    if (this.scoreDiffSub) {
      this.scoreDiffSub.unsubscribe();
      this.scoreDiffSub = null;
    }
  }

  private resetScoreDiffState(): void {
    this.cancelScoreDiffLoad();
    this.scoreDiffRows.set([]);
    this.scoreDiffLoading.set(false);
    this.scoreDiffError.set(null);
    this.scoreDiffPage.set(0);
    this.scoreDiffTotal.set(0);
    this.scoreDiffSearch.set('');
    this.scoreDiffCloCode.set('');
    this.scoreDiffItemCode.set('');
  }

  private loadScoreDiffs(auditLogId: string): void {
    if (typeof this.auditLogSvc?.getScoreDiffs !== 'function') {
      return;
    }
    this.cancelScoreDiffLoad();
    this.scoreDiffLoading.set(true);
    this.scoreDiffError.set(null);
    this.scoreDiffSub = this.auditLogSvc
      .getScoreDiffs(auditLogId, this.scoreDiffPage(), this.scoreDiffSize(), {
        search: this.scoreDiffSearch(),
        cloCode: this.scoreDiffCloCode(),
        itemCode: this.scoreDiffItemCode(),
      })
      .pipe(finalize(() => this.scoreDiffLoading.set(false)))
      .subscribe({
        next: res => {
          this.scoreDiffRows.set((res.content ?? []).map((item, idx) => mapAuditScoreDiffToRow(item, idx)));
          this.scoreDiffPage.set(res.page ?? this.scoreDiffPage());
          this.scoreDiffSize.set(Math.min(100, Math.max(1, res.size ?? this.scoreDiffSize())));
          this.scoreDiffTotal.set(res.totalElements ?? (res.content ?? []).length);
        },
        error: (err: unknown) => {
          this.scoreDiffRows.set([]);
          this.scoreDiffError.set(toUserError(err));
        },
      });
  }
}
