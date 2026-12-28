import { DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, DestroyRef, inject, input, OnInit, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { IMPORT_BATCH_STATUS_DISPLAY, REIMPORT_POLICY_DISPLAY } from '@constants/assessment-display.constant';
import { SystemConstant } from '@constants/system.constant';
import { UrlConstant } from '@constants/url.constant';
import { IAssessment } from '@models/assessment/assessment.model';
import { IImportBatch, IImportRowError, ImportBatchStatus } from '@models/assessment/score-import.model';
import { IUserError } from '@models/common/user-error.model';
import { ISection } from '@models/course/section.model';
import { AssessmentService } from '@services/assessment/assessment.service';
import { ScoreImportService } from '@services/assessment/score-import.service';
import { AuthService } from '@services/auth/auth.service';
import { toUserError } from '@services/common/api-error.util';
import { BreadcrumbService, buildAssessmentBreadcrumbParents } from '@services/common/breadcrumb.service';
import { SectionService } from '@services/course/section.service';
import { AlertBannerComponent } from '@widget/alert-banner/alert-banner.component';
import { DisplayChipComponent } from '@widget/display-chip/display-chip.component';
import { EmptyStateComponent } from '@widget/empty-state/empty-state.component';
import { ErrorStateComponent } from '@widget/error-state/error-state.component';
import { PageHeaderComponent } from '@widget/page-header/page-header.component';
import { TablePaginateComponent } from '@widget/paginate/paginate.component';
import { Paginate } from '@widget/paginate/paginate.model';
import { NzButtonModule } from 'ng-zorro-antd/button';
import { NzModalModule, NzModalService } from 'ng-zorro-antd/modal';
import { NzTableModule } from 'ng-zorro-antd/table';
import { ToastrService } from 'ngx-toastr';
import { catchError, finalize, of, switchMap } from 'rxjs';

/** Trạng thái hủy được không cần lý do, khớp rollbackBatch() của backend; CONFIRMED đi theo luồng gỡ riêng. */
export const ROLLBACKABLE_STATUSES: readonly ImportBatchStatus[] = ['UPLOADED', 'VALIDATED', 'HAS_ERRORS'];

export const ERRORS_PAGE_SIZE = 50;

/** Khớp MAX_REASON_LENGTH của ImportBatchServiceImpl. */
export const UNDO_REASON_MAX_LENGTH = 500;

/**
 * F05b - Lịch sử và chi tiết các lần nhập điểm của một bài đánh giá.
 * Danh sách bên trên; chọn một lần nhập để xem thống kê, lỗi theo dòng/cột, hủy khi chưa lưu hoặc
 * gỡ khi đã lưu (US-24/AC-4, ADR 0027).
 */
@Component({
  selector: 'app-import-batches',
  imports: [
    DatePipe, FormsModule, RouterLink, NzButtonModule, NzModalModule, NzTableModule,
    AlertBannerComponent, DisplayChipComponent, EmptyStateComponent, ErrorStateComponent, PageHeaderComponent, TablePaginateComponent,
  ],
  templateUrl: './import-batches.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ImportBatchesComponent implements OnInit {
  private readonly destroyRef = inject(DestroyRef);
  private readonly assessmentSvc = inject(AssessmentService);
  private readonly sectionSvc = inject(SectionService, { optional: true });
  private readonly importSvc = inject(ScoreImportService);
  private readonly authSvc = inject(AuthService);
  private readonly modal = inject(NzModalService);
  private readonly toastr = inject(ToastrService);
  private readonly breadcrumbSvc = inject(BreadcrumbService);

  /** ID bài đánh giá, lấy từ route `:id`. */
  readonly id = input.required<string>();

  protected readonly urlConst = UrlConstant.ROUTE.MANAGEMENT;
  protected readonly statusDisplay = IMPORT_BATCH_STATUS_DISPLAY;
  protected readonly policyDisplay = REIMPORT_POLICY_DISPLAY;
  protected readonly errorsPageSize = ERRORS_PAGE_SIZE;

  readonly roles = signal<string[]>([]);
  readonly currentUserId = signal('');
  readonly section = signal<ISection | null>(null);
  readonly sectionLoading = signal(false);
  readonly canManageBatches = computed(() => {
    const roles = this.roles();
    if (roles.includes(SystemConstant.ROLE.ADMIN)) {
      return true;
    }
    if (!roles.includes(SystemConstant.ROLE.LECTURER)) {
      return false;
    }
    if (this.sectionLoading()) {
      return false;
    }
    const sec = this.section();
    const uid = this.currentUserId();
    return sec && uid ? sec.lecturerIds.includes(uid) : true;
  });
  readonly isLecturer = computed(() => this.roles().includes(SystemConstant.ROLE.LECTURER));
  readonly assessment = signal<IAssessment | null>(null);
  readonly batches = signal<IImportBatch[]>([]);
  readonly loading = signal(false);
  readonly error = signal<IUserError | null>(null);

  readonly selected = signal<IImportBatch | null>(null);
  readonly rowErrors = signal<IImportRowError[]>([]);
  readonly errorsTotal = signal(0);
  readonly errorsPage = signal(1);
  readonly errorsLimit = signal(ERRORS_PAGE_SIZE);
  readonly errorsPageConfig = computed(() => {
    const total = this.errorsTotal();
    const limit = this.errorsLimit();
    return new Paginate<IImportRowError>(
      this.errorsPage(),
      Math.max(1, Math.ceil(total / limit)),
      total,
      limit,
      this.visibleErrors(),
    );
  });
  readonly errorsLoading = signal(false);
  readonly errorTypeFilter = signal<string | null>(null);
  readonly rollingBack = signal(false);

  /** Lần nhập đã lưu đang mở hộp thoại gỡ; null là hộp thoại đóng. */
  readonly undoTarget = signal<IImportBatch | null>(null);
  readonly undoReason = signal('');
  readonly undoError = signal<IUserError | null>(null);
  protected readonly undoReasonMaxLength = UNDO_REASON_MAX_LENGTH;
  readonly isUndoReasonValid = computed(() => {
    const reason = this.undoReason().trim();
    return reason.length > 0 && reason.length <= UNDO_REASON_MAX_LENGTH;
  });
  readonly sectionLocked = computed(() => this.section()?.status === 'LOCKED');

  /** Mới nhất lên đầu (sắp xếp thuần hiển thị). */
  readonly sortedBatches = computed(() => [...this.batches()].sort((a, b) => (b.createdAt ?? '').localeCompare(a.createdAt ?? '')));

  readonly errorTypes = computed(() => [...new Set(this.rowErrors().map(e => e.errorType))]);

  readonly visibleErrors = computed(() => {
    const type = this.errorTypeFilter();
    return type ? this.rowErrors().filter(e => e.errorType === type) : this.rowErrors();
  });

  ngOnInit(): void {
    this.roles.set(this.authSvc.getRoles());
    this.currentUserId.set(this.authSvc.getUserId?.() ?? '');
    this.load();
  }

  load(): void {
    this.loading.set(true);
    this.error.set(null);
    this.section.set(null);
    this.assessmentSvc.getAssessment(this.id()).pipe(
      switchMap(a => {
        this.assessment.set(a);
        if (a) {
          this.breadcrumbSvc.setParents(buildAssessmentBreadcrumbParents(a, true));
        }
        if (a.sectionId && this.sectionSvc && typeof this.sectionSvc.getSection === 'function') {
          this.sectionLoading.set(true);
          this.sectionSvc.getSection(a.sectionId).pipe(
            catchError(() => of(null)),
            finalize(() => this.sectionLoading.set(false)),
            takeUntilDestroyed(this.destroyRef),
          ).subscribe(sec => this.section.set(sec));
        }
        return this.importSvc.listBatches(a.sectionId ?? '', a.id);
      }),
      finalize(() => this.loading.set(false)),
      takeUntilDestroyed(this.destroyRef),
    ).subscribe({
      next: list => {
        this.batches.set(list);
        const current = this.selected();
        if (current) {
          this.selected.set(list.find(b => b.id === current.id) ?? null);
        }
      },
      error: (err: unknown) => this.error.set(toUserError(err)),
    });
  }

  select(batch: IImportBatch): void {
    if (this.selected()?.id === batch.id) {
      this.selected.set(null);
      return;
    }
    this.selected.set(batch);
    this.errorTypeFilter.set(null);
    this.loadErrors(1);
  }

  loadErrors(page: number): void {
    const batch = this.selected();
    if (!batch) {
      return;
    }
    this.errorsLoading.set(true);
    this.errorsPage.set(page);
    this.importSvc.getErrors(batch.id, page - 1, this.errorsLimit()).pipe(
      finalize(() => this.errorsLoading.set(false)),
      takeUntilDestroyed(this.destroyRef),
    ).subscribe({
      next: res => {
        this.rowErrors.set(res.content);
        this.errorsTotal.set(res.totalElements);
      },
      error: () => {
        this.rowErrors.set([]);
        this.errorsTotal.set(0);
        this.toastr.error('Không tải được danh sách lỗi của lần nhập này');
      },
    });
  }

  onErrorsPageChange(cfg: Paginate<IImportRowError>): void {
    if (cfg.limit !== this.errorsLimit()) {
      this.errorsLimit.set(cfg.limit);
      this.loadErrors(1);
      return;
    }
    this.loadErrors(cfg.currentPage);
  }

  canRollback(batch: IImportBatch): boolean {
    return this.canManageBatches() && ROLLBACKABLE_STATUSES.includes(batch.status);
  }

  confirmRollback(batch: IImportBatch): void {
    if (!this.canRollback(batch) || this.rollingBack()) {
      return;
    }
    this.modal.confirm({
      nzTitle: `Hủy lần nhập ${batch.fileName}?`,
      nzContent: 'Lần nhập chuyển sang Đã hủy và không lưu được nữa. Chưa có điểm nào được ghi nên điểm hiện có không đổi.',
      nzOkText: 'Hủy lần nhập',
      nzOkDanger: true,
      nzCancelText: 'Giữ lại',
      nzOnOk: () => this.rollback(batch),
    });
  }

  /** Chỉ ẩn/hiện nút; điều kiện gỡ (lượt tính chính thức, lô ghi đè sau…) do backend quyết định. */
  canUndo(batch: IImportBatch): boolean {
    return this.canManageBatches() && batch.status === 'CONFIRMED';
  }

  openUndo(batch: IImportBatch): void {
    if (!this.canUndo(batch) || this.sectionLocked()) {
      return;
    }
    this.undoReason.set('');
    this.undoError.set(null);
    this.undoTarget.set(batch);
  }

  closeUndo(): void {
    if (!this.rollingBack()) {
      this.undoTarget.set(null);
    }
  }

  submitUndo(): void {
    const batch = this.undoTarget();
    if (!batch || !this.isUndoReasonValid() || this.rollingBack()) {
      return;
    }
    this.rollingBack.set(true);
    this.undoError.set(null);
    this.importSvc.rollbackBatch(batch.id, this.undoReason().trim()).pipe(
      finalize(() => this.rollingBack.set(false)),
      takeUntilDestroyed(this.destroyRef),
    ).subscribe({
      next: updated => {
        this.applyUpdated(updated);
        this.undoTarget.set(null);
        this.toastr.success('Đã gỡ lần nhập điểm');
      },
      error: (err: unknown) => this.undoError.set(toUserError(err)),
    });
  }

  /** Phản hồi rollback không kèm tên người tải/lưu nên giữ lại tên đã có trong danh sách. */
  private applyUpdated(updated: IImportBatch): void {
    const merged = { ...this.batches().find(b => b.id === updated.id), ...updated };
    this.batches.update(list => list.map(b => (b.id === updated.id ? merged : b)));
    this.selected.set(merged);
  }

  private rollback(batch: IImportBatch): void {
    this.rollingBack.set(true);
    this.importSvc.rollbackBatch(batch.id).pipe(
      finalize(() => this.rollingBack.set(false)),
      takeUntilDestroyed(this.destroyRef),
    ).subscribe({
      next: updated => {
        this.applyUpdated(updated);
        this.toastr.success('Đã hủy lần nhập');
      },
      error: (err: unknown) => {
        const userErr = toUserError(err);
        this.toastr.error(userErr.serverMessage ?? userErr.message);
      },
    });
  }
}
