import { CommonModule } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { ChangeDetectionStrategy, Component, computed, OnInit, inject, signal } from '@angular/core';
import { AbstractControl, FormBuilder, FormsModule, ReactiveFormsModule, ValidationErrors, Validators } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { createPaginatedSelect } from '@builder/paginated-select.builder';
import {
  CALCULATION_RUN_STATUS_DISPLAY,
  STALE_BADGE_DISPLAY,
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
  AggregateResultResponse,
  CalculationRunRequest,
  CalculationRunResponse,
  CalculationScope,
  ResultLevel,
  StudentResultResponse,
} from '@models/measurement/measurement.model';
import { IProgramVersion, formatProgramVersionLabel } from '@models/program/program-version.model';
import {
  AggregateResultsTableComponent,
  fromAggregateResultResponse,
} from '@component-shared/measurement/aggregate-results-table/aggregate-results-table.component';
import { TraceModalComponent } from '@component-shared/trace-modal/trace-modal.component';
import { AuthService } from '@services/auth/auth.service';
import { buildReadError, toApiError, toUserError } from '@services/common/api-error.util';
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
import { map } from 'rxjs';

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
  standalone: true,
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

  readonly isGlobal = this.authSvc.isGlobalAnalyticsReader();
  readonly isFacultyManager = this.authSvc.isFacultyManager();
  readonly isFacultyScoped = this.authSvc.isFacultyManagerScoped();
  readonly isLecturerOnly = this.authSvc.isLecturerOnly();
  readonly scopedFacultyId = this.authSvc.getScopedFacultyId();
  readonly currentUserId = this.authSvc.getUserId();

  protected readonly calculationsRoute = UrlConstant.ROUTE.MANAGEMENT.CALCULATIONS;
  protected readonly scopeLabel = CALCULATION_SCOPE_LABEL;
  protected readonly scopeOptionLabel = SCOPE_OPTION_LABEL;
  protected readonly staleBadgeDisplay = STALE_BADGE_DISPLAY;
  protected readonly runStatusChip = (status: unknown) => resolveStatusDisplay(CALCULATION_RUN_STATUS_DISPLAY, status).display;
  protected readonly levelLabel = RESULT_LEVEL_LABEL;
  protected readonly resultStatusLabel = RESULT_STATUS_LABEL;
  protected readonly formatProgramVersionLabel = formatProgramVersionLabel;
  protected readonly formatPvStatusLabel = (pv: IProgramVersion): string => {
    return `${formatProgramVersionLabel(pv)} (${this.versionStatusLabel(pv.status)})`;
  };
  protected readonly formatSectionCodeLabel = (s: ISection): string => s.code;
  protected readonly formatRunContext = (run: CalculationRunResponse): string => formatCalculationRunOption(run).primaryLabel;
  protected readonly formatResultContext = formatMeasurementResultContext;

  readonly availableScopes: readonly CalculationScope[] = this.isLecturerOnly
    ? ['SECTION']
    : ['SECTION', 'COHORT', 'PROGRAM'];

  readonly availableLevelOptions: readonly { value: ResultLevel | ''; label: string; }[] = this.isLecturerOnly
    ? [
      { value: 'CLO', label: 'Cấp 2: CLO toàn học phần' },
      { value: 'ASSESSMENT_CLO', label: 'Cấp 1: CLO theo bài đánh giá' },
    ]
    : [
      { value: '', label: 'Tất cả 4 cấp độ' },
      { value: 'ASSESSMENT_CLO', label: 'Cấp 1: CLO theo bài đánh giá' },
      { value: 'CLO', label: 'Cấp 2: CLO toàn học phần' },
      { value: 'PI', label: 'Cấp 3: PI' },
      { value: 'PLO', label: 'Cấp 4: PLO' },
    ];

  readonly runs = signal<CalculationRunResponse[]>([]);
  readonly loadingRuns = signal<boolean>(false);
  readonly runsError = signal<string | null>(null);
  readonly runsUserError = computed(() => (this.runsError() ? buildReadError(this.runsError()!) : null));
  readonly runsPage = signal<number>(0);
  readonly runsSize = signal<number>(20);
  readonly runsTotalElements = signal<number>(0);
  readonly runsTotalPages = signal<number>(1);
  readonly filterProgramVersionId = signal<string | null>(null);
  readonly runsPageConfig = computed(() => new Paginate<CalculationRunResponse>(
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
  readonly cohortsText = signal<string>('');
  readonly isOfficial = signal<boolean>(true);
  readonly running = signal<boolean>(false);
  readonly triggerSubmitted = signal<boolean>(false);

  readonly requiresProgramVersion = computed(
    () => this.isFacultyScoped && (this.selectedScope() === 'COHORT' || this.selectedScope() === 'PROGRAM'),
  );
  readonly requiresSectionIds = computed(() => this.selectedScope() === 'SECTION');

  readonly triggerForm = this.fb.group({
    scope: this.fb.nonNullable.control<CalculationScope>('SECTION'),
    programVersionId: this.fb.control<string | null>(null),
    sectionIds: this.fb.nonNullable.control<string[]>([]),
    termId: this.fb.control<string | null>(null),
    cohortsText: this.fb.nonNullable.control<string>(''),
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

  readonly selectedRun = signal<CalculationRunResponse | null>(null);
  readonly deepLinkRunId = signal<string | null>(null);
  readonly loadingDeepLinkRun = signal<boolean>(false);
  readonly deepLinkRunError = signal<IUserError | null>(null);

  readonly selectedLevel = signal<ResultLevel | ''>(this.isLecturerOnly ? 'CLO' : '');
  readonly selectedDetailSectionId = signal<string | null>(null);
  readonly activeTabIndex = signal<number>(0);
  private subjectOptionsLoadedForRunId: string | null = null;
  private studentResultsLoadedKey: string | null = null;

  // Bộ lọc chi tiết Student Results (B1)
  readonly selectedSubjectId = signal<string | null>(null);
  readonly passedFilter = signal<PassedFilterValue>('ALL');
  readonly studentIdFilter = signal<string>('');
  readonly subjectOptions = signal<{ id: string; label: string; }[]>([]);

  // Aggregate results pagination
  readonly aggregateResults = signal<AggregateResultResponse[]>([]);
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
  readonly aggPageConfig = computed(() => new Paginate<AggregateResultResponse>(
    this.aggPage() + 1,
    this.aggTotalPages() || 1,
    this.aggTotalElements(),
    this.aggSize(),
    this.aggregateResults(),
  ));

  // Student results pagination
  readonly studentResults = signal<StudentResultResponse[]>([]);
  readonly loadingStudents = signal<boolean>(false);
  readonly studentsError = signal<string | null>(null);
  readonly studentsUserError = computed(() => (
    this.studentsError() ? buildReadError(this.studentsError()!) : null
  ));
  readonly stuPage = signal<number>(0);
  readonly stuSize = signal<number>(20);
  readonly stuTotalElements = signal<number>(0);
  readonly stuTotalPages = signal<number>(1);
  readonly stuPageConfig = computed(() => new Paginate<StudentResultResponse>(
    this.stuPage() + 1,
    this.stuTotalPages() || 1,
    this.stuTotalElements(),
    this.stuSize(),
    this.studentResults(),
  ));

  readonly traceVisible = signal<boolean>(false);
  readonly traceStudentResultId = signal<string | null>(null);

  constructor() {
    this.updateTriggerValidators('SECTION');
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

    if (this.isFacultyScoped && (scope === 'COHORT' || scope === 'PROGRAM')) {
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
    const nextScope = this.isLecturerOnly ? 'SECTION' : scope;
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

  onCohortsChange(text: string): void {
    this.cohortsText.set(text);
    this.triggerForm.controls.cohortsText.setValue(text, { emitEvent: false });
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
        if (list.length > 0 && !this.selectedRun() && !this.deepLinkRunId() && !this.deepLinkRunError()) {
          this.selectRun(list[0]);
        }
      },
      error: err => {
        this.loadingRuns.set(false);
        this.runsError.set(toApiError(err)?.message ?? 'Không thể tải danh sách lượt tính toán');
      },
    });
  }

  onRunsPageChange(cfg: Paginate<CalculationRunResponse>): void {
    this.runsPage.set(Math.max(0, cfg.currentPage - 1));
    this.syncRunsQueryParams();
    this.loadRuns();
  }

  onRunsSizeChange(cfg: Paginate<CalculationRunResponse>): void {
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
    if (this.isFacultyScoped && (scope === 'COHORT' || scope === 'PROGRAM') && !pvId) {
      this.toastr.warning('Vui lòng chọn phiên bản CTĐT thuộc Khoa của bạn cho phạm vi này');
      return;
    }

    const termId = this.selectedTermId()?.trim() ?? '';
    let request: CalculationRunRequest;
    if (this.isLecturerOnly) {
      request = {
        scope: 'SECTION',
        sectionIds: [...this.selectedSectionIds()],
        official: this.isOfficial(),
        ...(termId ? { termId } : {}),
      };
    } else {
      const cohorts = this.cohortsText()
        .split(',')
        .map(s => s.trim())
        .filter(Boolean);

      request = {
        scope,
        official: this.isOfficial(),
        ...(pvId ? { programVersionId: pvId } : {}),
        ...(this.selectedSectionIds().length > 0 ? { sectionIds: [...this.selectedSectionIds()] } : {}),
        ...(termId ? { termId } : {}),
        ...(cohorts.length > 0 ? { cohorts } : {}),
      };
    }

    this.running.set(true);
    this.calcSvc.triggerCalculation(request).subscribe({
      next: run => {
        this.toastr.success('Chạy đo lường 4 cấp độ thành công');
        this.running.set(false);
        this.triggerSubmitted.set(false);
        this.runs.update(prev => [run, ...prev]);
        this.selectRun(run);
      },
      error: (err: HttpErrorResponse) => {
        const msg = (err.error as { message?: string; } | null)?.message;
        this.toastr.error(msg ?? 'Lỗi khi chạy tính toán đo lường');
        this.running.set(false);
      },
    });
  }

  selectRun(run: CalculationRunResponse): void {
    this.selectedRun.set(run);
    this.deepLinkRunError.set(null);
    this.aggPage.set(0);
    this.stuPage.set(0);
    this.selectedSubjectId.set(null);
    this.selectedDetailSectionId.set(null);
    this.detailSectionSelect.reset();
    this.subjectOptions.set([]);
    this.subjectOptionsLoadedForRunId = null;
    this.studentResultsLoadedKey = null;
    if (this.isLecturerOnly && this.selectedLevel() !== 'CLO' && this.selectedLevel() !== 'ASSESSMENT_CLO') {
      this.selectedLevel.set('CLO');
    }
    this.loadRunDetails();
  }

  onTabChange(index: number): void {
    this.activeTabIndex.set(index);
    const run = this.selectedRun();
    if (!run || index !== 1) {
      return;
    }
    if (this.subjectOptionsLoadedForRunId !== run.id) {
      this.loadSubjectOptions(run.id);
    }
    const key = `${run.id}:${this.selectedLevel()}:${this.selectedDetailSectionId() ?? ''}`;
    if (this.studentResultsLoadedKey !== key) {
      this.loadStudentResults();
    }
  }

  onLevelFilterChange(level: ResultLevel | ''): void {
    const normalized = this.isLecturerOnly && level !== 'CLO' && level !== 'ASSESSMENT_CLO'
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
    }
  }

  private effectiveQueryLevel(): ResultLevel | undefined {
    const level = this.selectedLevel();
    if (this.isLecturerOnly) {
      return level === 'ASSESSMENT_CLO' || level === 'CLO' ? level : 'CLO';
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
          this.aggregatesError.set(toApiError(err)?.message ?? 'Không thể tải kết quả tổng hợp');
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
          this.studentsError.set(toApiError(err)?.message ?? 'Không thể tải kết quả sinh viên');
        }
      },
    });
  }

  onAggPageChange(cfg: Paginate<AggregateResultResponse>): void {
    this.aggPage.set(Math.max(0, cfg.currentPage - 1));
    this.loadAggregateResults();
  }

  onAggSizeChange(cfg: Paginate<AggregateResultResponse>): void {
    this.aggSize.set(cfg.limit);
    this.aggPage.set(0);
    this.loadAggregateResults();
  }

  onStuPageChange(cfg: Paginate<StudentResultResponse>): void {
    this.stuPage.set(Math.max(0, cfg.currentPage - 1));
    this.loadStudentResults();
  }

  onStuSizeChange(cfg: Paginate<StudentResultResponse>): void {
    this.stuSize.set(cfg.limit);
    this.stuPage.set(0);
    this.loadStudentResults();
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
  formatCompletenessRatio(completeness?: StudentResultResponse['completeness']): string {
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
