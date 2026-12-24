import { DatePipe } from '@angular/common';
import {
  ChangeDetectionStrategy, Component, computed, DestroyRef, inject, OnInit, signal,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { CALCULATION_SCOPE_LABEL } from '@constants/analytics-display.constant';
import { PLACEHOLDER } from '@constants/measurement-display.constant';
import { SystemConstant } from '@constants/system.constant';
import { UrlConstant } from '@constants/url.constant';
import { IFaculty } from '@models/faculty/faculty.model';
import {
  IAggregateResultResponse, ICalculationRunResponse,
} from '@models/measurement/measurement.model';
import { IProgramVersion } from '@models/program/program-version.model';
import { IProgram } from '@models/program/program.model';
import { AuthService } from '@services/auth/auth.service';
import { buildReadError } from '@services/common/api-error.util';
import { FacultyService } from '@services/faculty/faculty.service';
import { CalculationService } from '@services/measurement/calculation.service';
import { formatMeasurementResultContext } from '@services/measurement/calculation-run-display.util';
import { ProgramVersionService } from '@services/program/program-version.service';
import { ProgramService } from '@services/program/program.service';
import {
  AggregateResultsTableComponent, fromAggregateResultResponse, IAggregateResultRow,
} from '@component-shared/measurement/aggregate-results-table/aggregate-results-table.component';
import { EmptyStateComponent } from '@widget/empty-state/empty-state.component';
import { ErrorStateComponent } from '@widget/error-state/error-state.component';
import { PageHeaderComponent } from '@widget/page-header/page-header.component';
import { StaleWarningComponent } from '@widget/stale-warning/stale-warning.component';
import { StatCardComponent } from '@widget/stat-card/stat-card.component';
import { UnofficialLabelComponent } from '@widget/unofficial-label/unofficial-label.component';
import { NzButtonModule } from 'ng-zorro-antd/button';
import { NzSelectModule } from 'ng-zorro-antd/select';
import { NzTagModule } from 'ng-zorro-antd/tag';
import { catchError, finalize, forkJoin, map, of, Subject, switchMap } from 'rxjs';

export interface IQuickLink {
  title: string;
  hint: string;
  icon: string;
  link: string;
  roles: readonly string[];
}

export interface IDashboardRunClassification {
  readonly facultyId: string | null;
  readonly facultyLabel: string;
  readonly programId: string | null;
  readonly programLabel: string;
  readonly programVersionLabel: string | null;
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

function nonEmptyString(value?: string | null): string | null {
  const trimmed = value?.trim() ?? '';
  return trimmed.length > 0 ? trimmed : null;
}

function formatCodeAndName(code?: string | null, name?: string | null): string | null {
  const cleanCode = nonEmptyString(code);
  const cleanName = nonEmptyString(name);
  if (cleanCode && cleanName) {
    return `${cleanCode} - ${cleanName}`;
  }
  return cleanName ?? cleanCode ?? null;
}

/**
 * Chọn lần chạy thành công (SUCCESS) mới nhất trong danh sách.
 * Dùng cho lọc theo khoa/ngành và giữ tương thích ngược với test cũ.
 */
export function latestSuccessfulRun(runs: readonly ICalculationRunResponse[]): ICalculationRunResponse | null {
  const done = runs.filter(r => r.status === 'SUCCESS');
  done.sort((a, b) => (b.finishedAt ?? b.startedAt ?? '').localeCompare(a.finishedAt ?? a.startedAt ?? ''));
  return done[0] ?? null;
}

/**
 * Xác định Khoa và Ngành / Chương trình đào tạo cho một lần tính toán từ danh mục tham chiếu.
 * Không tự suy diễn khi thiếu dữ liệu: trả về `Chưa có` (`PLACEHOLDER.NONE`).
 */
export function resolveRunClassification(
  run: ICalculationRunResponse,
  faculties: readonly IFaculty[],
  programs: readonly IProgram[],
  programVersions: readonly IProgramVersion[],
): IDashboardRunClassification {
  const pv = run.programVersionId
    ? programVersions.find(item => item.id === run.programVersionId)
    : undefined;
  const runCodeLower = run.programCode?.trim().toLowerCase() ?? '';
  const program = (pv?.programId ? programs.find(item => item.id === pv.programId) : undefined)
    ?? (runCodeLower ? programs.find(item => item.code.trim().toLowerCase() === runCodeLower) : undefined);

  const facultyId = pv?.facultyId ?? program?.facultyId ?? null;
  const faculty = facultyId ? faculties.find(item => item.id === facultyId) : undefined;

  const facultyLabel = formatCodeAndName(
    faculty?.code ?? pv?.facultyCode ?? program?.facultyCode,
    faculty?.name ?? pv?.facultyName ?? program?.facultyName,
  ) ?? PLACEHOLDER.NONE;

  const programLabel = formatCodeAndName(
    run.programCode ?? pv?.programCode ?? program?.code,
    run.programName ?? pv?.programName ?? program?.name,
  ) ?? PLACEHOLDER.NONE;

  const programVersionLabel = nonEmptyString(run.programVersion) ?? nonEmptyString(pv?.version);

  return {
    facultyId,
    facultyLabel,
    programId: program?.id ?? pv?.programId ?? null,
    programLabel,
    programVersionLabel,
  };
}

/** Kiểm tra một lần tính có khớp bộ lọc Khoa và/hoặc Ngành (CTĐT) đang chọn hay không. */
export function matchesRunScopeFilter(
  run: ICalculationRunResponse,
  selectedFacultyId: string | null,
  selectedProgramId: string | null,
  faculties: readonly IFaculty[],
  programs: readonly IProgram[],
  programVersions: readonly IProgramVersion[],
): boolean {
  if (!selectedFacultyId && !selectedProgramId) {
    return true;
  }
  const info = resolveRunClassification(run, faculties, programs, programVersions);
  if (selectedProgramId && info.programId !== selectedProgramId) {
    return false;
  }
  if (selectedFacultyId && info.facultyId !== selectedFacultyId) {
    return false;
  }
  return true;
}

interface IFilteredDashboardResult {
  readonly run: ICalculationRunResponse | null;
  readonly aggregates: IAggregateResultResponse[];
}

/**
 * Tổng quan: hiển thị lần tính gần nhất kèm Khoa và Ngành (CTĐT), cho phép lọc theo Khoa/Ngành,
 * và trình bày các mức đạt CLO/PI/PLO dưới dạng bảng số liệu chi tiết kèm mẫu số.
 * Mọi số liệu lấy nguyên từ API (rule 02); không có số thì hiện "Chưa có", không hiện 0.
 */
@Component({
  selector: 'app-dashboard',
  templateUrl: './dashboard.component.html',
  styleUrl: './dashboard.component.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    DatePipe,
    FormsModule,
    RouterLink,
    NzButtonModule,
    NzSelectModule,
    NzTagModule,
    AggregateResultsTableComponent,
    EmptyStateComponent,
    ErrorStateComponent,
    PageHeaderComponent,
    StaleWarningComponent,
    StatCardComponent,
    UnofficialLabelComponent,
  ],
})
export class DashboardComponent implements OnInit {
  private readonly destroyRef = inject(DestroyRef);
  private readonly authSvc = inject(AuthService);
  private readonly calcSvc = inject(CalculationService);
  private readonly facultySvc = inject(FacultyService);
  private readonly programSvc = inject(ProgramService);
  private readonly programVersionSvc = inject(ProgramVersionService);

  protected readonly route = ROUTE;
  protected readonly placeholder = PLACEHOLDER;
  protected readonly scopeLabel = CALCULATION_SCOPE_LABEL;

  readonly username = this.authSvc.getUsername();
  readonly isLecturerOnly = this.authSvc.isLecturerOnly();
  readonly scopedFacultyId = this.authSvc.getScopedFacultyId?.() ?? null;
  readonly isFacultyLocked = Boolean(this.scopedFacultyId);
  readonly quickLinks = QUICK_LINKS.filter(l => this.authSvc.hasAnyRole(l.roles));

  readonly faculties = signal<IFaculty[]>([]);
  readonly programs = signal<IProgram[]>([]);
  readonly programVersions = signal<IProgramVersion[]>([]);

  readonly selectedFacultyId = signal<string | null>(this.scopedFacultyId);
  readonly selectedProgramId = signal<string | null>(null);

  readonly filteredPrograms = computed(() => {
    const facultyId = this.selectedFacultyId();
    const list = this.programs();
    if (!facultyId) {
      return list;
    }
    return list.filter(p => p.facultyId === facultyId);
  });

  readonly hasCustomFilter = computed(() => {
    return Boolean(this.selectedProgramId()) || (!this.isFacultyLocked && Boolean(this.selectedFacultyId()));
  });

  readonly loading = signal(false);
  readonly loadFailed = signal(false);
  readonly filterLoadFailed = signal(false);

  protected readonly dashboardError = buildReadError(
    'Không tải được dữ liệu tổng quan. Kiểm tra kết nối rồi thử lại.',
  );
  protected readonly filterError = buildReadError(
    'Không tải được dữ liệu theo khoa/ngành đã chọn. Vui lòng thử lại.',
  );

  readonly sectionsTotal = signal<number | null>(null);
  readonly totalRuns = signal<number | null>(null);
  readonly failedRuns = signal<number | null>(null);
  readonly runningRuns = signal<number | null>(null);

  private readonly summaryLatestRun = signal<ICalculationRunResponse | null>(null);
  private readonly summaryCloResults = signal<IAggregateResultResponse[]>([]);
  private readonly summaryPiResults = signal<IAggregateResultResponse[]>([]);
  private readonly summaryPloResults = signal<IAggregateResultResponse[]>([]);

  readonly latestRun = signal<ICalculationRunResponse | null>(null);
  readonly cloResults = signal<IAggregateResultResponse[]>([]);
  readonly piResults = signal<IAggregateResultResponse[]>([]);
  readonly ploResults = signal<IAggregateResultResponse[]>([]);

  readonly latestRunClassification = computed<IDashboardRunClassification | null>(() => {
    const run = this.latestRun();
    if (!run) {
      return null;
    }
    return resolveRunClassification(run, this.faculties(), this.programs(), this.programVersions());
  });

  readonly cloRows = computed<IAggregateResultRow[]>(() => {
    return this.cloResults().map(r => fromAggregateResultResponse(r, formatMeasurementResultContext(r)));
  });
  readonly piRows = computed<IAggregateResultRow[]>(() => {
    return this.piResults().map(r => fromAggregateResultResponse(r, formatMeasurementResultContext(r)));
  });
  readonly ploRows = computed<IAggregateResultRow[]>(() => {
    return this.ploResults().map(r => fromAggregateResultResponse(r, formatMeasurementResultContext(r)));
  });

  private readonly filterTrigger$ = new Subject<void>();

  ngOnInit(): void {
    this.setupFilterStream();
    this.loadCatalogs();
    this.load();
  }

  /** Đúng 1 lần gọi dashboard-summary; mọi số liệu lấy nguyên từ backend. */
  load(): void {
    this.loading.set(true);
    this.loadFailed.set(false);
    this.filterLoadFailed.set(false);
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
      this.summaryLatestRun.set(summary.latestSuccessfulRun ?? null);
      this.summaryCloResults.set(summary.aggregatesByClo ?? []);
      this.summaryPiResults.set(summary.aggregatesByPi ?? []);
      this.summaryPloResults.set(summary.aggregatesByPlo ?? []);

      if (!this.hasCustomFilter()) {
        this.restoreSummaryView();
      }
    });
  }

  onFacultyChange(facultyId: string | null): void {
    const normalized = nonEmptyString(facultyId);
    this.selectedFacultyId.set(normalized);
    const currentProgramId = this.selectedProgramId();
    if (currentProgramId && normalized) {
      const stillValid = this.programs().some(
        p => p.id === currentProgramId && p.facultyId === normalized,
      );
      if (!stillValid) {
        this.selectedProgramId.set(null);
      }
    }
    this.applyFilter();
  }

  onProgramChange(programId: string | null): void {
    this.selectedProgramId.set(nonEmptyString(programId));
    this.applyFilter();
  }

  resetFilters(): void {
    this.selectedFacultyId.set(this.scopedFacultyId);
    this.selectedProgramId.set(null);
    this.filterLoadFailed.set(false);
    this.restoreSummaryView();
  }

  applyFilter(): void {
    this.filterTrigger$.next();
  }

  private loadCatalogs(): void {
    const scopedFaculty = this.scopedFacultyId ?? undefined;
    forkJoin({
      faculties: this.facultySvc.getFaculties(0, 100).pipe(catchError(() => of(null))),
      programs: this.programSvc.getPrograms(0, 100, scopedFaculty).pipe(catchError(() => of(null))),
      programVersions: this.programVersionSvc
        .getProgramVersions(0, 100, undefined, scopedFaculty)
        .pipe(catchError(() => of(null))),
    }).pipe(
      takeUntilDestroyed(this.destroyRef),
    ).subscribe(({ faculties, programs, programVersions }) => {
      const facultyList = faculties?.content ?? [];
      this.faculties.set(
        this.scopedFacultyId
          ? facultyList.filter(f => f.id === this.scopedFacultyId)
          : facultyList,
      );
      this.programs.set(programs?.content ?? []);
      this.programVersions.set(programVersions?.content ?? []);
    });
  }

  private setupFilterStream(): void {
    this.filterTrigger$.pipe(
      switchMap(() => {
        if (!this.hasCustomFilter()) {
          this.filterLoadFailed.set(false);
          this.restoreSummaryView();
          return of<IFilteredDashboardResult | null>(null);
        }

        this.loading.set(true);
        this.filterLoadFailed.set(false);
        const facultyId = this.selectedFacultyId();
        const programId = this.selectedProgramId();
        const matchingPvIds = this.resolveMatchingProgramVersionIds(facultyId, programId);
        const singlePvId = matchingPvIds.length === 1 ? matchingPvIds[0] : undefined;

        return this.calcSvc.getCalculationRuns(singlePvId, 0, 100).pipe(
          switchMap(page => {
            const runs = (page.content ?? []).filter(r => {
              return matchesRunScopeFilter(
                r,
                facultyId,
                programId,
                this.faculties(),
                this.programs(),
                this.programVersions(),
              );
            });
            const matchedRun = latestSuccessfulRun(runs);
            if (!matchedRun) {
              return of<IFilteredDashboardResult>({ run: null, aggregates: [] });
            }
            return this.calcSvc.getAggregateResults(matchedRun.id, undefined, undefined, 0, 100).pipe(
              map(aggPage => ({ run: matchedRun, aggregates: aggPage.content ?? [] })),
            );
          }),
          catchError(() => {
            this.filterLoadFailed.set(true);
            return of<IFilteredDashboardResult | null>(null);
          }),
          finalize(() => this.loading.set(false)),
        );
      }),
      takeUntilDestroyed(this.destroyRef),
    ).subscribe(result => {
      if (!result) {
        return;
      }
      this.latestRun.set(result.run);
      this.cloResults.set(result.aggregates.filter(a => a.level === 'CLO'));
      this.piResults.set(this.isLecturerOnly ? [] : result.aggregates.filter(a => a.level === 'PI'));
      this.ploResults.set(this.isLecturerOnly ? [] : result.aggregates.filter(a => a.level === 'PLO'));
    });
  }

  private resolveMatchingProgramVersionIds(
    facultyId: string | null,
    programId: string | null,
  ): string[] {
    return this.programVersions()
      .filter(pv => {
        if (programId && pv.programId !== programId) {
          return false;
        }
        if (facultyId) {
          const pvFacultyId = pv.facultyId
            ?? this.programs().find(p => p.id === pv.programId)?.facultyId;
          if (pvFacultyId !== facultyId) {
            return false;
          }
        }
        return true;
      })
      .map(pv => pv.id);
  }

  private restoreSummaryView(): void {
    this.latestRun.set(this.summaryLatestRun());
    this.cloResults.set(this.summaryCloResults());
    this.piResults.set(this.summaryPiResults());
    this.ploResults.set(this.summaryPloResults());
  }
}
