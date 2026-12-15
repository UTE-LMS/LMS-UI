import { DatePipe, DecimalPipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, DestroyRef, inject, OnInit, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';
import { CALCULATION_SCOPE_LABEL } from '@constants/analytics-display.constant';
import { PLACEHOLDER } from '@constants/measurement-display.constant';
import { SystemConstant } from '@constants/system.constant';
import { UrlConstant } from '@constants/url.constant';
import { IAggregateResultResponse, ICalculationRunResponse } from '@models/measurement/measurement.model';
import { AuthService } from '@services/auth/auth.service';
import { buildReadError } from '@services/common/api-error.util';
import { CalculationService } from '@services/measurement/calculation.service';
import { clampRatioPercent } from '@services/measurement/calculation-run-display.util';
import { AttainmentMeterListComponent } from '@component-shared/measurement/attainment-meter-list/attainment-meter-list.component';
import { EmptyStateComponent } from '@widget/empty-state/empty-state.component';
import { ErrorStateComponent } from '@widget/error-state/error-state.component';
import { PageHeaderComponent } from '@widget/page-header/page-header.component';
import { StaleWarningComponent } from '@widget/stale-warning/stale-warning.component';
import { StatCardComponent } from '@widget/stat-card/stat-card.component';
import { UnofficialLabelComponent } from '@widget/unofficial-label/unofficial-label.component';
import { catchError, finalize, of } from 'rxjs';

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
 * Lần chạy mới nhất nay do backend chọn trong dashboard-summary.
 * Hàm này chỉ còn được giữ cho test/tương thích ngược, không dùng trong luồng tải chính.
 */
export function latestSuccessfulRun(runs: readonly ICalculationRunResponse[]): ICalculationRunResponse | null {
  const done = runs.filter(r => r.status === 'SUCCESS');
  done.sort((a, b) => (b.finishedAt ?? b.startedAt ?? '').localeCompare(a.finishedAt ?? a.startedAt ?? ''));
  return done[0] ?? null;
}

/**
 * Tổng quan: lần tính gần nhất trong phạm vi người dùng và kết quả tổng hợp PI/PLO của lần đó, kèm mẫu số.
 * Mọi số liệu lấy nguyên từ API (rule 02); không có số thì hiện "Chưa có", không hiện 0.
 */
@Component({
  selector: 'app-dashboard',
  templateUrl: './dashboard.component.html',
  styleUrl: './dashboard.component.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    DatePipe, DecimalPipe, RouterLink, AttainmentMeterListComponent, EmptyStateComponent, ErrorStateComponent,
    PageHeaderComponent, StaleWarningComponent, StatCardComponent, UnofficialLabelComponent,
  ],
})
export class DashboardComponent implements OnInit {
  private readonly destroyRef = inject(DestroyRef);
  private readonly authSvc = inject(AuthService);
  private readonly calcSvc = inject(CalculationService);

  protected readonly route = ROUTE;
  protected readonly placeholder = PLACEHOLDER;
  protected readonly scopeLabel = CALCULATION_SCOPE_LABEL;

  readonly username = this.authSvc.getUsername();
  readonly isLecturerOnly = this.authSvc.isLecturerOnly();
  readonly quickLinks = QUICK_LINKS.filter(l => this.authSvc.hasAnyRole(l.roles));

  readonly loading = signal(false);
  readonly loadFailed = signal(false);
  protected readonly dashboardError = buildReadError('Không tải được dữ liệu tổng quan. Kiểm tra kết nối rồi thử lại.');
  readonly sectionsTotal = signal<number | null>(null);
  readonly totalRuns = signal<number | null>(null);
  readonly failedRuns = signal<number | null>(null);
  readonly runningRuns = signal<number | null>(null);
  readonly latestRun = signal<ICalculationRunResponse | null>(null);
  readonly cloResults = signal<IAggregateResultResponse[]>([]);
  readonly piResults = signal<IAggregateResultResponse[]>([]);
  readonly ploResults = signal<IAggregateResultResponse[]>([]);

  ngOnInit(): void {
    this.load();
  }

  /** Đúng 1 lần gọi dashboard-summary; mọi số liệu lấy nguyên từ backend. */
  load(): void {
    this.loading.set(true);
    this.loadFailed.set(false);
    this.calcSvc.getDashboardSummary().pipe(
      catchError(() => of(null)),
      finalize(() => this.loading.set(false)),
      takeUntilDestroyed(this.destroyRef),
    ).subscribe(summary => {
      if (!summary) {
        this.loadFailed.set(true);
        return;
      }
      this.sectionsTotal.set(summary.sectionCount ?? null);
      this.totalRuns.set(summary.totalRuns ?? null);
      this.failedRuns.set(summary.failedRuns ?? null);
      this.runningRuns.set(summary.runningRuns ?? null);
      this.latestRun.set(summary.latestSuccessfulRun ?? null);
      this.cloResults.set(summary.aggregatesByClo ?? []);
      this.piResults.set(summary.aggregatesByPi ?? []);
      this.ploResults.set(summary.aggregatesByPlo ?? []);
    });
  }

  /** Độ rộng thanh: mean là tỷ lệ 0-1 do backend tính; chỉ nhân 100 để vẽ. */
  meterWidth(mean: number | null | undefined): number {
    return clampRatioPercent(mean);
  }
}
