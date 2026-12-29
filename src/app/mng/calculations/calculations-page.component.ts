import { CommonModule } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { ChangeDetectionStrategy, Component, computed, DestroyRef, inject, OnInit, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { AbstractControl, FormBuilder, FormsModule, ReactiveFormsModule, ValidationErrors, Validators } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { createPaginatedSelect } from '@builder/paginated-select.builder';
import {
  CALCULATION_RUN_STATUS_DISPLAY,
  STALE_BADGE_DISPLAY,
  STUDENT_STATUS_DISPLAY,
} from '@constants/academic-display.constant';
import {
  CALCULATION_SCOPE_LABEL,
  RESULT_LEVEL_LABEL,
  RESULT_STATUS_LABEL,
} from '@constants/analytics-display.constant';
import { UrlConstant } from '@constants/url.constant';
import { IUserError } from '@models/common/user-error.model';
import { ISection } from '@models/course/section.model';
import { IAcademicYearGroup } from '@models/course/term.model';
import {
  CalculationScope,
  ExcludedStudentStatusFilter,
  IAggregateResultResponse,
  ICalculationRunRequest,
  ICalculationRunResponse,
  IExcludedStudentResponse,
  IStudentResultResponse,
  ResultLevel,
} from '@models/measurement/measurement.model';
import { IProgramVersion, formatProgramVersionLabel } from '@models/program/program-version.model';
import {
  AggregateResultsTableComponent,
  fromAggregateResultResponse,
} from '@component-shared/measurement/aggregate-results-table/aggregate-results-table.component';
import { TraceModalComponent } from '@component-shared/trace-modal/trace-modal.component';
import { AuthService } from '@services/auth/auth.service';
import { buildReadError, toUserError } from '@services/common/api-error.util';
import { invalidatePaginatedSelect } from '@services/course/program-course-select.util';
import { SectionService } from '@services/course/section.service';
import {
  AcademicYearTermSelectComponent,
  IAcademicYearTermSelection,
} from '@widget/academic-year-term-select/academic-year-term-select.component';
import {
  formatCalculationRunOption,
  formatMeasurementResultContext,
} from '@services/measurement/calculation-run-display.util';
import { CalculationService } from '@services/measurement/calculation.service';
import { ProgramVersionService } from '@services/program/program-version.service';
import { AlertBannerComponent } from '@widget/alert-banner/alert-banner.component';
import { DisplayChipComponent } from '@widget/display-chip/display-chip.component';
import { EmptyStateComponent } from '@widget/empty-state/empty-state.component';
import { ErrorStateComponent } from '@widget/error-state/error-state.component';
import { FieldErrorDisplayComponent } from '@widget/field-error-display/field-error-display.component';
import { PageHeaderComponent } from '@widget/page-header/page-header.component';
import { PaginatedSelectComponent } from '@widget/paginated-select/paginated-select.component';
import { TablePaginateComponent } from '@widget/paginate/paginate.component';
import { Paginate } from '@widget/paginate/paginate.model';
import { StaleWarningComponent } from '@widget/stale-warning/stale-warning.component';
import { UnofficialLabelComponent } from '@widget/unofficial-label/unofficial-label.component';
import { resolveStatusDisplay } from '@widget/status-chip/status-display.util';
import { NzButtonModule } from 'ng-zorro-antd/button';
import { NzCardModule } from 'ng-zorro-antd/card';
import { NzCheckboxModule } from 'ng-zorro-antd/checkbox';
import { NzInputModule } from 'ng-zorro-antd/input';
import { NzSelectModule } from 'ng-zorro-antd/select';
import { NzSpinModule } from 'ng-zorro-antd/spin';
import { NzTableModule } from 'ng-zorro-antd/table';
import { NzTabsModule } from 'ng-zorro-antd/tabs';
import { NzTagModule } from 'ng-zorro-antd/tag';
import { NzTooltipModule } from 'ng-zorro-antd/tooltip';
import { ToastrService } from 'ngx-toastr';
import {
  catchError, EMPTY, map, Subscription, switchMap, timer,
} from 'rxjs';

const TRIGGER_SOFT_WAIT_MS = 5000;
const POLL_INTERVAL_MS = 3000;
const DEFAULT_FAILED_REASON = 'Lượt tính toán thất bại do lỗi xử lý. Vui lòng thử chạy lại hoặc kiểm tra dữ liệu đầu vào.';

export type PassedFilterValue = 'ALL' | 'true' | 'false';

function nonEmptyArrayValidator(control: AbstractControl): ValidationErrors | null {
  const val: unknown = control.value;
  return Array.isArray(val) && val.length > 0 ? null : { required: true };
}

const SCOPE_OPTION_LABEL: Record<CalculationScope, string> = {
  SECTION: 'Theo lớp học phần',
  COHORT: 'Theo khóa',
  PROGRAM: 'Theo toàn CTĐT',
};

@Component({
  selector: 'app-calculations-page',
  imports: [
    CommonModule,
    FormsModule,
    ReactiveFormsModule,
    NzCardModule,
    NzButtonModule,
    NzSelectModule,
    NzSpinModule,
    NzInputModule,
    NzCheckboxModule,
    NzTableModule,
    NzTagModule,
    NzTabsModule,
    NzTooltipModule,
    AlertBannerComponent,
    DisplayChipComponent,
    EmptyStateComponent,
    ErrorStateComponent,
    FieldErrorDisplayComponent,
    PageHeaderComponent,
    PaginatedSelectComponent,
    AcademicYearTermSelectComponent,
    TablePaginateComponent,
    StaleWarningComponent,
    UnofficialLabelComponent,
    AggregateResultsTableComponent,
    TraceModalComponent,
  ],
  templateUrl: './calculations-page.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class CalculationsPageComponent implements OnInit {
  private readonly authSvc = inject(AuthService);
  private readonly fb = inject(FormBuilder);
  private readonly calcSvc = inject(CalculationService);
  private readonly pvSvc = inject(ProgramVersionService);
  private readonly sectionSvc = inject(SectionService);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly toastr = inject(ToastrService);
  private readonly destroyRef = inject(DestroyRef);

  readonly isGlobal = this.authSvc.isGlobalAnalyticsReader();
  readonly isFacultyManager = this.authSvc.isFacultyManager();
  readonly isFacultyScoped = this.authSvc.isFacultyManagerScoped();
  readonly isLecturerOnly = this.authSvc.isLecturerOnly();
  /** ADR 0029: chỉ ADMIN, DEAN, VICE_DEAN được tra cứu danh sách sinh viên bị loại (backend chặn LECTURER 403). */
  readonly canViewExcludedStudents = this.isGlobal || this.isFacultyManager;
  readonly scopedFacultyId = this.authSvc.getScopedFacultyId();
  readonly currentUserId = this.authSvc.getUserId();

  protected readonly calculationsRoute = UrlConstant.ROUTE.MANAGEMENT.CALCULATIONS;
  protected readonly scopeLabel = CALCULATION_SCOPE_LABEL;
  protected readonly scopeOptionLabel = SCOPE_OPTION_LABEL;
  protected readonly staleBadgeDisplay = STALE_BADGE_DISPLAY;
  protected readonly runStatusChip = (status: unknown) => resolveStatusDisplay(CALCULATION_RUN_STATUS_DISPLAY, status).display;
  protected readonly studentStatusChip = (status: unknown) => resolveStatusDisplay(STUDENT_STATUS_DISPLAY, status).display;
  protected readonly excludedStatusOptions: readonly { value: ExcludedStudentStatusFilter | 'ALL'; label: string; }[] = [
    { value: 'ALL', label: 'Tất cả trạng thái' },
    { value: 'ACTIVE', label: `${STUDENT_STATUS_DISPLAY.ACTIVE.label} (ACTIVE)` },
    { value: 'SUSPENDED', label: `${STUDENT_STATUS_DISPLAY.SUSPENDED.label} (SUSPENDED)` },
    { value: 'DROPPED_OUT', label: `${STUDENT_STATUS_DISPLAY.DROPPED_OUT.label} (DROPPED_OUT)` },
  ];
  protected readonly levelLabel = RESULT_LEVEL_LABEL;
  protected readonly resultStatusLabel = RESULT_STATUS_LABEL;
  protected readonly formatProgramVersionLabel = formatProgramVersionLabel;
  protected readonly formatPvStatusLabel = (pv: IProgramVersion): string => {
    return `${formatProgramVersionLabel(pv)} (${this.versionStatusLabel(pv.status)})`;
  };
  protected readonly formatSectionCodeLabel = (s: ISection): string => s.code;
  protected readonly formatRunContext = (run: ICalculationRunResponse): string => formatCalculationRunOption(run).primaryLabel;
  protected readonly formatResultContext = formatMeasurementResultContext;

  readonly availableScopes: readonly CalculationScope[] = this.isLecturerOnly
    ? ['SECTION']
    : ['SECTION', 'PROGRAM'];

  readonly availableLevelOptions: readonly { value: ResultLevel | ''; label: string; }[] = this.isLecturerOnly
    ? [
      { value: 'CLO', label: 'Cấp 1: CLO toàn học phần' },
    ]
    : [
      { value: '', label: 'Tất cả 3 cấp độ' },
      { value: 'CLO', label: 'Cấp 1: CLO toàn học phần' },
      { value: 'PI', label: 'Cấp 2: PI' },
      { value: 'PLO', label: 'Cấp 3: PLO' },
    ];

  readonly runs = signal<ICalculationRunResponse[]>([]);
  readonly loadingRuns = signal<boolean>(false);
  readonly runsError = signal<string | null>(null);
  readonly runsUserError = computed(() => (this.runsError() ? buildReadError(this.runsError()!) : null));
  readonly runsPage = signal<number>(0);
  readonly runsSize = signal<number>(20);
  readonly runsTotalElements = signal<number>(0);
  readonly runsTotalPages = signal<number>(1);
  readonly filterProgramVersionId = signal<string | null>(null);
  readonly runsPageConfig = computed(() => new Paginate<ICalculationRunResponse>(
    this.runsPage() + 1,
    this.runsTotalPages() || 1,
    this.runsTotalElements(),
    this.runsSize(),
    this.runs(),
  ));

  readonly selectedScope = signal<CalculationScope>('SECTION');
  readonly selectedProgramVersionId = signal<string | null>(null);
  readonly selectedSectionIds = signal<string[]>([]);
  readonly selectedAcademicYear = signal<string | null>(null);
  readonly selectedTermId = signal<string | null>(null);
  readonly groupedTerms = signal<IAcademicYearGroup[]>([]);
  readonly isOfficial = signal<boolean>(true);
  readonly running = signal<boolean>(false);
  readonly slowTriggerNotice = signal<boolean>(false);
  readonly pollingRunIds = signal<readonly string[]>([]);
  readonly refreshingSelectedRun = signal<boolean>(false);
  readonly triggerSubmitted = signal<boolean>(false);
  private triggerSoftTimerSub: Subscription | null = null;
  private readonly pollingSubs = new Map<string, Subscription>();

  readonly requiresProgramVersion = computed(
    () => this.isFacultyScoped && this.selectedScope() === 'PROGRAM',
  );
  readonly requiresSectionIds = computed(() => this.selectedScope() === 'SECTION');

  readonly triggerForm = this.fb.group({
    scope: this.fb.nonNullable.control<CalculationScope>('SECTION'),
    programVersionId: this.fb.control<string | null>(null),
    sectionIds: this.fb.nonNullable.control<string[]>([]),
    termId: this.fb.control<string | null>(null),
    official: this.fb.nonNullable.control<boolean>(true),
  });

  readonly pvSelect = createPaginatedSelect<IProgramVersion>({
    fetchPage: ({ page, size, search }) => {
      return this.pvSvc.getProgramVersions(page, size, undefined, this.scopedFacultyId, undefined, undefined, search);
    },
    getId: pv => pv.id,
    fetchById: id => this.pvSvc.getProgramVersionById(id),
  });
  readonly filterPvSelect = createPaginatedSelect<IProgramVersion>({
    fetchPage: ({ page, size, search }) => {
      return this.pvSvc.getProgramVersions(page, size, undefined, this.scopedFacultyId, undefined, undefined, search);
    },
    getId: pv => pv.id,
    fetchById: id => this.pvSvc.getProgramVersionById(id),
  });
  readonly sectionSelect = createPaginatedSelect<ISection>({
    fetchPage: ({ page, size, search }) => {
      const pvId = !this.isLecturerOnly ? (this.selectedProgramVersionId() ?? undefined) : undefined;
      const termId = this.selectedTermId() ?? undefined;
      const academicYear = termId ? undefined : (this.selectedAcademicYear() ?? undefined);
      const req$ = academicYear
        ? this.sectionSvc.getSections(termId, undefined, search, page, size, pvId, academicYear)
        : this.sectionSvc.getSections(termId, undefined, search, page, size, pvId);
      return req$.pipe(
        map(res => (this.isLecturerOnly
          ? { ...res, content: this.filterLecturerSections(res.content ?? []) }
          : res)),
      );
    },
    getId: s => s.id,
    fetchById: id => this.sectionSvc.getSection(id),
  });
  readonly detailSectionSelect = createPaginatedSelect<ISection>({
    fetchPage: ({ page, size, search }) => {
      const run = this.selectedRun();
      const allowedRunSections = run?.scopeRef?.sectionIds ?? [];
      return this.sectionSvc.getSections(
        run?.scopeRef?.termId,
        undefined,
        search,
        page,
        size,
      ).pipe(
        map(res => {
          let list = res.content ?? [];
          if (allowedRunSections.length > 0) {
            list = list.filter(s => allowedRunSections.includes(s.id));
          }
          if (this.isLecturerOnly) {
            list = this.filterLecturerSections(list);
          }
          return { ...res, content: list };
        }),
      );
    },
    getId: s => s.id,
    fetchById: id => this.sectionSvc.getSection(id),
  });

  readonly selectedRun = signal<ICalculationRunResponse | null>(null);
  readonly deepLinkRunId = signal<string | null>(null);
  readonly loadingDeepLinkRun = signal<boolean>(false);
  readonly deepLinkRunError = signal<IUserError | null>(null);

  readonly selectedLevel = signal<ResultLevel | ''>(this.isLecturerOnly ? 'CLO' : '');
  readonly selectedDetailSectionId = signal<string | null>(null);
  readonly activeTabIndex = signal<number>(0);
  private subjectOptionsLoadedForRunId: string | null = null;
  private studentResultsLoadedKey: string | null = null;
  private excludedStudentsLoadedKey: string | null = null;

  // Bộ lọc chi tiết Student Results (B1)
  readonly selectedSubjectId = signal<string | null>(null);
  readonly passedFilter = signal<PassedFilterValue>('ALL');
  readonly studentIdFilter = signal<string>('');
  readonly subjectOptions = signal<{ id: string; label: string; }[]>([]);

  // Aggregate results pagination
  readonly aggregateResults = signal<IAggregateResultResponse[]>([]);
  readonly aggregateRows = computed(() => this.aggregateResults().map(
    agg => fromAggregateResultResponse(agg, this.formatResultContext(agg)),
  ));
  readonly loadingAggregates = signal<boolean>(false);
  readonly aggregatesError = signal<string | null>(null);
  readonly aggregatesUserError = computed(() => (
    this.aggregatesError() ? buildReadError(this.aggregatesError()!) : null
  ));
  readonly aggPage = signal<number>(0);
  readonly aggSize = signal<number>(20);
  readonly aggTotalElements = signal<number>(0);
  readonly aggTotalPages = signal<number>(1);
  readonly aggPageConfig = computed(() => new Paginate<IAggregateResultResponse>(
    this.aggPage() + 1,
    this.aggTotalPages() || 1,
    this.aggTotalElements(),
    this.aggSize(),
    this.aggregateResults(),
  ));

  // Student results pagination
  readonly studentResults = signal<IStudentResultResponse[]>([]);
  readonly loadingStudents = signal<boolean>(false);
  readonly studentsError = signal<string | null>(null);
  readonly studentsUserError = computed(() => (
    this.studentsError() ? buildReadError(this.studentsError()!) : null
  ));
  readonly stuPage = signal<number>(0);
  readonly stuSize = signal<number>(20);
  readonly stuTotalElements = signal<number>(0);
  readonly stuTotalPages = signal<number>(1);
  readonly stuPageConfig = computed(() => new Paginate<IStudentResultResponse>(
    this.stuPage() + 1,
    this.stuTotalPages() || 1,
    this.stuTotalElements(),
    this.stuSize(),
    this.studentResults(),
  ));

  // Excluded students pagination (ADR 0029 — chỉ ADMIN, DEAN, VICE_DEAN)
  readonly excludedStudents = signal<IExcludedStudentResponse[]>([]);
  readonly loadingExcludedStudents = signal<boolean>(false);
  readonly excludedStudentsError = signal<string | null>(null);
  readonly excludedStudentsUserError = computed(() => (
    this.excludedStudentsError() ? buildReadError(this.excludedStudentsError()!) : null
  ));
  readonly excludedStatusFilter = signal<ExcludedStudentStatusFilter | 'ALL'>('ALL');
  readonly excludedPage = signal<number>(0);
  readonly excludedSize = signal<number>(20);
  readonly excludedTotalElements = signal<number>(0);
  readonly excludedTotalPages = signal<number>(1);
  readonly excludedPageConfig = computed(() => new Paginate<IExcludedStudentResponse>(
    this.excludedPage() + 1,
    this.excludedTotalPages() || 1,
    this.excludedTotalElements(),
    this.excludedSize(),
    this.excludedStudents(),
  ));

  readonly traceVisible = signal<boolean>(false);
  readonly traceStudentResultId = signal<string | null>(null);

  constructor() {
    this.updateTriggerValidators('SECTION');
    this.destroyRef.onDestroy(() => {
      this.clearTriggerSoftTimer();
      this.stopAllPolling();
    });
  }

  ngOnInit(): void {
    const qp = this.route.snapshot.queryParamMap;
    const p = Number(qp.get('page'));
    const s = Number(qp.get('size'));
    if (Number.isInteger(p) && p >= 0) {
      this.runsPage.set(p);
    }
    if (Number.isInteger(s) && s >= 1 && s <= 100) {
      this.runsSize.set(s);
    }

    const routeId = this.route.snapshot.paramMap?.get('id') ?? qp.get('runId');
    if (routeId) {
      this.deepLinkRunId.set(routeId);
      this.loadDeepLinkRun(routeId);
    }

    this.loadInitialData();
  }

  private filterLecturerSections(sections: readonly ISection[]): ISection[] {
    if (!this.currentUserId) {
      return [];
    }
    return sections.filter(s => Array.isArray(s.lecturerIds) && s.lecturerIds.includes(this.currentUserId));
  }

  private updateTriggerValidators(scope: CalculationScope): void {
    const pvCtrl = this.triggerForm.controls.programVersionId;
    const secCtrl = this.triggerForm.controls.sectionIds;

    if (this.isFacultyScoped && scope === 'PROGRAM') {
      pvCtrl.setValidators([Validators.required]);
    } else {
      pvCtrl.clearValidators();
    }
    pvCtrl.updateValueAndValidity({ emitEvent: false });

    if (scope === 'SECTION') {
      secCtrl.setValidators([nonEmptyArrayValidator]);
    } else {
      secCtrl.clearValidators();
    }
    secCtrl.updateValueAndValidity({ emitEvent: false });
  }

  loadInitialData(): void {
    this.loadRuns();
  }

  loadDeepLinkRun(id: string): void {
    this.loadingDeepLinkRun.set(true);
    this.deepLinkRunError.set(null);
    this.calcSvc.getCalculationRun(id).subscribe({
      next: run => {
        this.loadingDeepLinkRun.set(false);
        this.selectRun(run);
      },
      error: (err: unknown) => {
        this.loadingDeepLinkRun.set(false);
        const userErr = toUserError(err);
        if (err instanceof HttpErrorResponse && err.status === 403) {
          this.deepLinkRunError.set({
            ...userErr,
            title: 'Không có quyền truy cập',
            message: 'Bạn không có quyền truy cập lượt tính toán này hoặc lượt tính nằm ngoài phạm vi phụ trách của bạn.',
          });
        } else {
          this.deepLinkRunError.set(userErr);
        }
      },
    });
  }

  clearDeepLinkAndBack(): void {
    this.deepLinkRunId.set(null);
    this.deepLinkRunError.set(null);
    void this.router.navigate([this.calculationsRoute]);
  }

  onScopeChange(scope: CalculationScope): void {
    const nextScope: CalculationScope = this.availableScopes.includes(scope) ? scope : 'SECTION';
    this.selectedScope.set(nextScope);
    this.triggerForm.controls.scope.setValue(nextScope, { emitEvent: false });
    this.updateTriggerValidators(nextScope);
  }

  onProgramVersionChange(pvId: string | null): void {
    if (this.isLecturerOnly) {
      this.selectedProgramVersionId.set(null);
      this.triggerForm.controls.programVersionId.setValue(null, { emitEvent: false });
      return;
    }
    this.selectedProgramVersionId.set(pvId);
    this.triggerForm.controls.programVersionId.setValue(pvId);
    this.triggerForm.controls.programVersionId.markAsTouched();
    this.pvSelect.syncSelected(pvId);
    invalidatePaginatedSelect(this.sectionSelect);
    this.sectionSelect.syncSelected(this.selectedSectionIds());
  }

  onSectionIdsChange(sectionIds: string[]): void {
    const ids = sectionIds ?? [];
    this.selectedSectionIds.set(ids);
    this.triggerForm.controls.sectionIds.setValue(ids);
    this.triggerForm.controls.sectionIds.markAsTouched();
    this.sectionSelect.syncSelected(ids);
  }

  onTermChange(termId: string | null): void {
    this.selectedTermId.set(termId);
    this.triggerForm.controls.termId.setValue(termId, { emitEvent: false });
    this.sectionSelect.reload(true);
    this.sectionSelect.syncSelected(this.selectedSectionIds());
  }

  onTermSelectionChange(sel: IAcademicYearTermSelection): void {
    this.selectedAcademicYear.set(sel.academicYear);
    this.onTermChange(sel.termId);
  }

  onOfficialChange(official: boolean): void {
    this.isOfficial.set(official);
    this.triggerForm.controls.official.setValue(official, { emitEvent: false });
  }

  onRunsFilterProgramVersionChange(pvId: string | null): void {
    if (this.isLecturerOnly) {
      return;
    }
    this.filterProgramVersionId.set(pvId);
    this.filterPvSelect.syncSelected(pvId);
    this.runsPage.set(0);
    this.syncRunsQueryParams();
    this.loadRuns();
  }

  loadRuns(): void {
    this.loadingRuns.set(true);
    this.runsError.set(null);
    const pvFilter = this.isLecturerOnly ? undefined : (this.filterProgramVersionId() ?? undefined);
    this.calcSvc.getCalculationRuns(pvFilter, this.runsPage(), this.runsSize()).subscribe({
      next: res => {
        const list = res.content ?? [];
        this.runs.set(list);
        this.runsTotalElements.set(res.totalElements ?? list.length);
        this.runsTotalPages.set(res.totalPages || 1);
        this.loadingRuns.set(false);
        for (const r of list) {
          if (this.isRunInProgress(r)) {
            this.startPollingRun(r.id);
          }
        }
        if (list.length > 0 && !this.selectedRun() && !this.deepLinkRunId() && !this.deepLinkRunError()) {
          this.selectRun(list[0]);
        }
      },
      error: err => {
        this.loadingRuns.set(false);
        this.runsError.set(toUserError(err).message);
      },
    });
  }

  onRunsPageChange(cfg: Paginate<ICalculationRunResponse>): void {
    this.runsPage.set(Math.max(0, cfg.currentPage - 1));
    this.syncRunsQueryParams();
    this.loadRuns();
  }

  onRunsSizeChange(cfg: Paginate<ICalculationRunResponse>): void {
    this.runsSize.set(cfg.limit);
    this.runsPage.set(0);
    this.syncRunsQueryParams();
    this.loadRuns();
  }

  private syncRunsQueryParams(): void {
    void this.router.navigate([], {
      relativeTo: this.route,
      queryParams: { page: this.runsPage(), size: this.runsSize() },
      queryParamsHandling: 'merge',
    });
  }

  triggerRun(): void {
    const scope: CalculationScope = this.isLecturerOnly ? 'SECTION' : this.selectedScope();
    this.triggerSubmitted.set(true);
    this.updateTriggerValidators(scope);
    this.triggerForm.markAllAsTouched();

    if (scope === 'SECTION' && this.selectedSectionIds().length === 0) {
      this.toastr.warning('Vui lòng chọn ít nhất một lớp học phần cho phạm vi lớp học phần');
      return;
    }

    const pvId = this.selectedProgramVersionId()?.trim() ?? '';
    if (this.isFacultyScoped && scope === 'PROGRAM' && !pvId) {
      this.toastr.warning('Vui lòng chọn phiên bản CTĐT thuộc Khoa của bạn cho phạm vi này');
      return;
    }

    const termId = this.selectedTermId()?.trim() ?? '';
    let request: ICalculationRunRequest;
    if (this.isLecturerOnly) {
      request = {
        scope: 'SECTION',
        sectionIds: [...this.selectedSectionIds()],
        official: this.isOfficial(),
        ...(termId ? { termId } : {}),
      };
    } else {
      request = {
        scope,
        official: this.isOfficial(),
        ...(pvId ? { programVersionId: pvId } : {}),
        ...(this.selectedSectionIds().length > 0 ? { sectionIds: [...this.selectedSectionIds()] } : {}),
        ...(termId ? { termId } : {}),
      };
    }

    this.running.set(true);
    this.slowTriggerNotice.set(false);
    this.clearTriggerSoftTimer();
    this.triggerSoftTimerSub = timer(TRIGGER_SOFT_WAIT_MS)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe(() => {
        if (this.running()) {
          this.running.set(false);
          this.slowTriggerNotice.set(true);
          this.toastr.info('Lượt đo lường đang chạy nền, vui lòng chờ kết quả.');
        }
      });

    this.calcSvc.triggerCalculation(request)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: run => {
          this.clearTriggerSoftTimer();
          this.running.set(false);
          this.slowTriggerNotice.set(false);
          this.triggerSubmitted.set(false);
          this.upsertRunInList(run);
          this.selectRun(run);
          if (this.isRunInProgress(run)) {
            this.toastr.info('Lượt đo lường đang chạy nền, vui lòng chờ. Kết quả sẽ tự động cập nhật khi hoàn tất.');
            this.startPollingRun(run.id);
          } else if (run.status === 'FAILED') {
            this.toastr.error(this.getRunErrorMessage(run));
            if (this.selectedRun()?.id === run.id && this.canViewExcludedStudents) {
              this.loadExcludedStudents();
            }
          } else {
            this.toastr.success('Đã tính toán đo lường thành công.');
          }
        },
        error: (err: unknown) => {
          this.clearTriggerSoftTimer();
          this.running.set(false);
          this.slowTriggerNotice.set(false);
          this.toastr.error(toUserError(err).message);
        },
      });
  }

  isRunInProgress(run: ICalculationRunResponse | null | undefined): boolean {
    return run?.status === 'PENDING' || run?.status === 'PROCESSING';
  }

  getRunErrorMessage(run: ICalculationRunResponse | null | undefined): string {
    const msg = run?.errorMessage?.trim();
    return msg && msg.length > 0 ? msg : DEFAULT_FAILED_REASON;
  }

  refreshSelectedRun(): void {
    const run = this.selectedRun();
    if (!run) {
      return;
    }
    this.refreshingSelectedRun.set(true);
    this.calcSvc.getCalculationRun(run.id)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: updated => {
          this.refreshingSelectedRun.set(false);
          this.upsertRunInList(updated);
          if (updated.status === 'SUCCESS') {
            this.stopPollingRun(updated.id);
            this.loadRunDetails();
            this.toastr.success('Đã hoàn tất tính toán đo lường.');
          } else if (updated.status === 'FAILED') {
            this.stopPollingRun(updated.id);
            if (this.canViewExcludedStudents) {
              this.loadExcludedStudents();
            }
            this.toastr.error(this.getRunErrorMessage(updated));
          }
        },
        error: (err: unknown) => {
          this.refreshingSelectedRun.set(false);
          this.toastr.error(toUserError(err).message);
        },
      });
  }

  private clearTriggerSoftTimer(): void {
    if (this.triggerSoftTimerSub) {
      this.triggerSoftTimerSub.unsubscribe();
      this.triggerSoftTimerSub = null;
    }
  }

  private upsertRunInList(updated: ICalculationRunResponse): void {
    this.runs.update(prev => {
      const idx = prev.findIndex(r => r.id === updated.id);
      if (idx === -1) {
        return [updated, ...prev];
      }
      const next = [...prev];
      next[idx] = updated;
      return next;
    });
    if (this.selectedRun()?.id === updated.id) {
      this.selectedRun.set(updated);
    }
  }

  private startPollingRun(runId: string): void {
    if (this.pollingSubs.has(runId)) {
      return;
    }
    this.pollingRunIds.update(ids => (ids.includes(runId) ? ids : [...ids, runId]));
    const sub = timer(POLL_INTERVAL_MS, POLL_INTERVAL_MS)
      .pipe(
        switchMap(() => this.calcSvc.getCalculationRun(runId, { silent: true }).pipe(catchError(() => EMPTY))),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe(run => {
        this.upsertRunInList(run);
        if (!this.isRunInProgress(run)) {
          this.stopPollingRun(runId);
          if (run.status === 'SUCCESS') {
            this.toastr.success('Đã hoàn tất tính toán đo lường.');
            if (this.selectedRun()?.id === run.id) {
              this.loadRunDetails();
            }
          } else if (run.status === 'FAILED') {
            this.toastr.error(this.getRunErrorMessage(run));
            if (this.selectedRun()?.id === run.id && this.canViewExcludedStudents) {
              this.loadExcludedStudents();
            }
          }
        }
      });
    this.pollingSubs.set(runId, sub);
  }

  private stopPollingRun(runId: string): void {
    const sub = this.pollingSubs.get(runId);
    if (sub) {
      sub.unsubscribe();
      this.pollingSubs.delete(runId);
    }
    this.pollingRunIds.update(ids => ids.filter(id => id !== runId));
  }

  private stopAllPolling(): void {
    for (const sub of this.pollingSubs.values()) {
      sub.unsubscribe();
    }
    this.pollingSubs.clear();
    this.pollingRunIds.set([]);
  }

  selectRun(run: ICalculationRunResponse): void {
    this.selectedRun.set(run);
    this.deepLinkRunError.set(null);
    this.aggPage.set(0);
    this.stuPage.set(0);
    this.excludedPage.set(0);
    this.excludedStatusFilter.set('ALL');
    this.selectedSubjectId.set(null);
    this.selectedDetailSectionId.set(null);
    this.detailSectionSelect.reset();
    this.subjectOptions.set([]);
    this.subjectOptionsLoadedForRunId = null;
    this.studentResultsLoadedKey = null;
    this.excludedStudentsLoadedKey = null;
    if (this.isLecturerOnly && this.selectedLevel() !== 'CLO') {
      this.selectedLevel.set('CLO');
    }
    if (this.isRunInProgress(run)) {
      this.clearRunDetailResults();
      this.startPollingRun(run.id);
      return;
    }
    if (run.status === 'FAILED') {
      this.clearRunDetailResults();
      if (this.canViewExcludedStudents) {
        this.loadExcludedStudents();
      }
      return;
    }
    this.loadRunDetails();
  }

  private clearRunDetailResults(): void {
    this.aggregateResults.set([]);
    this.studentResults.set([]);
    this.excludedStudents.set([]);
    this.aggregatesError.set(null);
    this.studentsError.set(null);
    this.excludedStudentsError.set(null);
    this.loadingAggregates.set(false);
    this.loadingStudents.set(false);
    this.loadingExcludedStudents.set(false);
  }

  onTabChange(index: number): void {
    this.activeTabIndex.set(index);
    const run = this.selectedRun();
    if (!run) {
      return;
    }
    if (index === 1) {
      if (this.subjectOptionsLoadedForRunId !== run.id) {
        this.loadSubjectOptions(run.id);
      }
      const key = `${run.id}:${this.selectedLevel()}:${this.selectedDetailSectionId() ?? ''}`;
      if (this.studentResultsLoadedKey !== key) {
        this.loadStudentResults();
      }
      return;
    }
    if (index === 2 && this.canViewExcludedStudents) {
      const key = `${run.id}:${this.excludedStatusFilter()}:${this.excludedPage()}:${this.excludedSize()}`;
      if (this.excludedStudentsLoadedKey !== key) {
        this.loadExcludedStudents();
      }
    }
  }

  onLevelFilterChange(level: ResultLevel | ''): void {
    const normalized = this.isLecturerOnly && level !== 'CLO'
      ? 'CLO'
      : level;
    this.selectedLevel.set(normalized);
    this.aggPage.set(0);
    this.stuPage.set(0);
    this.studentResultsLoadedKey = null;
    this.loadRunDetails();
  }

  onDetailSectionChange(sectionId: string | null): void {
    this.selectedDetailSectionId.set(sectionId);
    this.detailSectionSelect.syncSelected(sectionId);
    this.aggPage.set(0);
    this.stuPage.set(0);
    this.studentResultsLoadedKey = null;
    this.loadRunDetails();
  }

  onStudentFilterChange(): void {
    this.stuPage.set(0);
    this.loadStudentResults();
  }

  loadRunDetails(): void {
    this.loadAggregateResults();
    if (this.activeTabIndex() === 1) {
      this.loadStudentResults();
    } else if (this.activeTabIndex() === 2 && this.canViewExcludedStudents) {
      this.loadExcludedStudents();
    }
  }

  private effectiveQueryLevel(): ResultLevel | undefined {
    const level = this.selectedLevel();
    if (this.isLecturerOnly) {
      return 'CLO';
    }
    return level || undefined;
  }

  loadAggregateResults(): void {
    const run = this.selectedRun();
    if (!run) return;
    const level = this.effectiveQueryLevel();
    const sectionId = this.selectedDetailSectionId() ?? undefined;
    this.loadingAggregates.set(true);
    this.aggregatesError.set(null);

    this.calcSvc.getAggregateResults(run.id, level, sectionId, this.aggPage(), this.aggSize()).subscribe({
      next: res => {
        const list = res.content ?? [];
        this.aggregateResults.set(list);
        this.aggTotalElements.set(res.totalElements ?? list.length);
        this.aggTotalPages.set(res.totalPages || 1);
        this.loadingAggregates.set(false);
        if ((!level || (this.isLecturerOnly && !sectionId)) && this.aggPage() === 0) {
          const seen = new Set<string>();
          const opts: { id: string; label: string; }[] = [];
          for (const item of list) {
            if (this.isLecturerOnly && (item.level === 'PI' || item.level === 'PLO')) {
              continue;
            }
            if (!seen.has(item.subjectId)) {
              seen.add(item.subjectId);
              opts.push({
                id: item.subjectId,
                label: `${this.levelLabel[item.level] ?? item.level}: ${item.subjectCode ?? item.subjectId}`,
              });
            }
          }
          const isComplete = res.last ?? list.length >= (res.totalElements ?? list.length);
          if (isComplete && !level) {
            this.subjectOptions.set(opts);
            this.subjectOptionsLoadedForRunId = run.id;
          } else if (this.subjectOptionsLoadedForRunId !== run.id) {
            this.subjectOptions.set(opts);
          }
        }
      },
      error: err => {
        this.aggregateResults.set([]);
        this.loadingAggregates.set(false);
        if (err instanceof HttpErrorResponse && err.status === 403) {
          this.aggregatesError.set('Bạn không có quyền xem kết quả tổng hợp ở phạm vi hoặc cấp độ này.');
        } else {
          this.aggregatesError.set(toUserError(err).message);
        }
      },
    });
  }

  loadStudentResults(): void {
    const run = this.selectedRun();
    if (!run) return;
    const level = this.effectiveQueryLevel();
    const sectionId = this.selectedDetailSectionId() ?? undefined;
    const passedVal = this.passedFilter();
    const passed = passedVal === 'ALL' ? undefined : passedVal === 'true';
    const studentId = this.studentIdFilter().trim() || undefined;
    const subjectId = this.selectedSubjectId() ?? undefined;

    this.loadingStudents.set(true);
    this.studentsError.set(null);
    this.studentResultsLoadedKey = `${run.id}:${this.selectedLevel()}:${sectionId ?? ''}`;

    this.calcSvc.getStudentResults(run.id, {
      level,
      sectionId,
      subjectId,
      studentId,
      passed,
      page: this.stuPage(),
      size: this.stuSize(),
    }).subscribe({
      next: res => {
        const list = res.content ?? [];
        this.studentResults.set(list);
        this.stuTotalElements.set(res.totalElements ?? list.length);
        this.stuTotalPages.set(res.totalPages || 1);
        this.loadingStudents.set(false);
      },
      error: err => {
        this.studentResults.set([]);
        this.loadingStudents.set(false);
        if (err instanceof HttpErrorResponse && err.status === 403) {
          this.studentsError.set('Bạn không có quyền xem kết quả sinh viên ở phạm vi hoặc cấp độ này.');
        } else {
          this.studentsError.set(toUserError(err).message);
        }
      },
    });
  }

  onAggPageChange(cfg: Paginate<IAggregateResultResponse>): void {
    this.aggPage.set(Math.max(0, cfg.currentPage - 1));
    this.loadAggregateResults();
  }

  onAggSizeChange(cfg: Paginate<IAggregateResultResponse>): void {
    this.aggSize.set(cfg.limit);
    this.aggPage.set(0);
    this.loadAggregateResults();
  }

  onStuPageChange(cfg: Paginate<IStudentResultResponse>): void {
    this.stuPage.set(Math.max(0, cfg.currentPage - 1));
    this.loadStudentResults();
  }

  onStuSizeChange(cfg: Paginate<IStudentResultResponse>): void {
    this.stuSize.set(cfg.limit);
    this.stuPage.set(0);
    this.loadStudentResults();
  }

  onExcludedStatusFilterChange(status: ExcludedStudentStatusFilter | 'ALL'): void {
    this.excludedStatusFilter.set(status ?? 'ALL');
    this.excludedPage.set(0);
    this.loadExcludedStudents();
  }

  onExcludedPageChange(cfg: Paginate<IExcludedStudentResponse>): void {
    this.excludedPage.set(Math.max(0, cfg.currentPage - 1));
    this.loadExcludedStudents();
  }

  onExcludedSizeChange(cfg: Paginate<IExcludedStudentResponse>): void {
    this.excludedSize.set(cfg.limit);
    this.excludedPage.set(0);
    this.loadExcludedStudents();
  }

  loadExcludedStudents(): void {
    const run = this.selectedRun();
    if (!run || !this.canViewExcludedStudents || typeof this.calcSvc.getExcludedStudents !== 'function') {
      return;
    }
    const filterVal = this.excludedStatusFilter();
    const status = filterVal === 'ALL' ? undefined : filterVal;
    this.loadingExcludedStudents.set(true);
    this.excludedStudentsError.set(null);
    this.excludedStudentsLoadedKey = `${run.id}:${filterVal}:${this.excludedPage()}:${this.excludedSize()}`;

    this.calcSvc.getExcludedStudents(run.id, status, this.excludedPage(), this.excludedSize()).subscribe({
      next: res => {
        const list = res.content ?? [];
        this.excludedStudents.set(list);
        this.excludedTotalElements.set(res.totalElements ?? list.length);
        this.excludedTotalPages.set(res.totalPages || 1);
        this.loadingExcludedStudents.set(false);
      },
      error: err => {
        this.excludedStudents.set([]);
        this.loadingExcludedStudents.set(false);
        if (err instanceof HttpErrorResponse && err.status === 403) {
          this.excludedStudentsError.set('Bạn không có quyền xem danh sách sinh viên bị loại.');
        } else {
          this.excludedStudentsError.set(toUserError(err).message);
        }
      },
    });
  }

  private loadSubjectOptions(runId: string): void {
    this.subjectOptionsLoadedForRunId = runId;
    const level = this.isLecturerOnly ? (this.effectiveQueryLevel() ?? 'CLO') : undefined;
    this.calcSvc.getAggregateResults(runId, level, this.selectedDetailSectionId() ?? undefined, 0, 100).subscribe({
      next: res => {
        const seen = new Set<string>();
        const opts: { id: string; label: string; }[] = [];
        for (const item of res.content ?? []) {
          if (this.isLecturerOnly && (item.level === 'PI' || item.level === 'PLO')) {
            continue;
          }
          if (!seen.has(item.subjectId)) {
            seen.add(item.subjectId);
            opts.push({
              id: item.subjectId,
              label: `${this.levelLabel[item.level] ?? item.level}: ${item.subjectCode ?? item.subjectId}`,
            });
          }
        }
        this.subjectOptions.set(opts);
      },
      error: () => {
        this.subjectOptionsLoadedForRunId = null;
        this.subjectOptions.set([]);
      },
    });
  }

  /** Định dạng % thuần hiển thị từ completeness API trả về (không phải công thức đo lường). */
  formatCompletenessRatio(completeness?: IStudentResultResponse['completeness']): string {
    if (!completeness) return '-';
    if (completeness.requiredCount === 0) return '-';
    const ratio = completeness.ratio;
    if (ratio === undefined || ratio === null || Number.isNaN(ratio)) return '-';
    return `${(ratio * 100).toFixed(1)}%`;
  }

  canTraceResult(level: string): boolean {
    return !this.isLecturerOnly || (level !== 'PI' && level !== 'PLO');
  }

  versionStatusLabel(status: string): string {
    return status === 'ACTIVE' ? 'Đang áp dụng' : 'Lưu trữ';
  }

  openTrace(studentResultId: string, level?: string): void {
    if (level && !this.canTraceResult(level)) {
      return;
    }
    this.traceStudentResultId.set(studentResultId);
    this.traceVisible.set(true);
  }
}
