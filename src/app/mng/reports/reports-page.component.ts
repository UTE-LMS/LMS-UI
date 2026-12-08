import { CommonModule } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { ChangeDetectionStrategy, Component, computed, DestroyRef, OnInit, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { createPaginatedSelect } from '@builder/paginated-select.builder';
import { STALE_BADGE_DISPLAY } from '@constants/academic-display.constant';
import {
  REPORT_TYPE_LABEL,
  RESULT_LEVEL_LABEL,
} from '@constants/analytics-display.constant';
import { UrlConstant } from '@constants/url.constant';
import { IUserError } from '@models/common/user-error.model';
import { ICourse } from '@models/course/course.model';
import { ISection } from '@models/course/section.model';
import { IAcademicYearGroup } from '@models/course/term.model';
import {
  CalculationRunResponse,
  ReportCreateRequest,
  ReportExportFormat,
  ReportResponse,
  ReportType,
} from '@models/measurement/measurement.model';
import { IReportContext, ReportScopeType } from '@models/measurement/report-context.model';
import { IProgramVersion, formatProgramVersionLabel } from '@models/program/program-version.model';
import { AuthService } from '@services/auth/auth.service';
import { buildReadError, toApiError, toUserError } from '@services/common/api-error.util';
import { saveBlobAs } from '@services/common/import-file.util';
import { CourseService } from '@services/course/course.service';
import {
  extractCoursesFromSections,
  filterLecturerSections,
  formatCourseOptionLabel,
  formatSectionOptionLabel,
  invalidatePaginatedSelect,
  mapProgramCoursesToCoursePage,
} from '@services/course/program-course-select.util';
import { SectionService } from '@services/course/section.service';
import {
  AcademicYearTermSelectComponent,
  IAcademicYearTermSelection,
} from '@widget/academic-year-term-select/academic-year-term-select.component';
import { buildCalculationRunOptions, CalculationRunLookupMaps } from '@services/measurement/calculation-run-display.util';
import { CalculationService } from '@services/measurement/calculation.service';
import { ReportService } from '@services/measurement/report.service';
import { ProgramVersionService } from '@services/program/program-version.service';
import {
  AggregateResultsTableComponent,
  fromReportSummaryRow,
} from '@component-shared/measurement/aggregate-results-table/aggregate-results-table.component';
import { CalculationRunSelectComponent } from '@component-shared/measurement/calculation-run-select/calculation-run-select.component';
import { ExportButtonsComponent } from '@component-shared/measurement/export-buttons/export-buttons.component';
import { DisplayChipComponent } from '@widget/display-chip/display-chip.component';
import { EmptyStateComponent } from '@widget/empty-state/empty-state.component';
import { ErrorStateComponent } from '@widget/error-state/error-state.component';
import { PageHeaderComponent } from '@widget/page-header/page-header.component';
import { PaginatedSelectComponent } from '@widget/paginated-select/paginated-select.component';
import { TablePaginateComponent } from '@widget/paginate/paginate.component';
import { Paginate } from '@widget/paginate/paginate.model';
import { ReportContextBlockComponent } from '@widget/report-context-block/report-context-block.component';
import { NzButtonModule } from 'ng-zorro-antd/button';
import { NzCardModule } from 'ng-zorro-antd/card';
import { NzInputModule } from 'ng-zorro-antd/input';
import { NzSelectModule } from 'ng-zorro-antd/select';
import { NzSpinModule } from 'ng-zorro-antd/spin';
import { NzTableModule } from 'ng-zorro-antd/table';
import { NzTagModule } from 'ng-zorro-antd/tag';
import { ToastrService } from 'ngx-toastr';
import { catchError, finalize, map, of, Subject, switchMap } from 'rxjs';

@Component({
  selector: 'app-reports-page',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    NzCardModule,
    NzButtonModule,
    NzSelectModule,
    NzSpinModule,
    NzInputModule,
    NzTableModule,
    NzTagModule,
    DisplayChipComponent,
    EmptyStateComponent,
    ErrorStateComponent,
    PageHeaderComponent,
    PaginatedSelectComponent,
    AcademicYearTermSelectComponent,
    TablePaginateComponent,
    ReportContextBlockComponent,
    AggregateResultsTableComponent,
    CalculationRunSelectComponent,
    ExportButtonsComponent,
  ],
  templateUrl: './reports-page.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ReportsPageComponent implements OnInit {
  private readonly destroyRef = inject(DestroyRef);
  private readonly authSvc = inject(AuthService);
  private readonly reportSvc = inject(ReportService);
  private readonly calcSvc = inject(CalculationService);
  private readonly programVersionSvc = inject(ProgramVersionService);
  private readonly courseSvc = inject(CourseService);
  private readonly sectionSvc = inject(SectionService);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly toastr = inject(ToastrService);

  readonly isGlobal = this.authSvc.isGlobalAnalyticsReader();
  readonly isFacultyManager = this.authSvc.isFacultyManager();
  readonly isFacultyScoped = this.authSvc.isFacultyManagerScoped();
  readonly isLecturerOnly = this.authSvc.isLecturerOnly();
  readonly canFilterProgramVersion = this.authSvc.canAccessProgramScope();
  readonly scopedFacultyId = this.authSvc.getScopedFacultyId();
  readonly currentUserId = this.authSvc.getUserId();

  protected readonly reportsRoute = UrlConstant.ROUTE.MANAGEMENT.REPORTS;
  protected readonly staleBadgeDisplay = STALE_BADGE_DISPLAY;
  protected readonly reportTypeLabel = REPORT_TYPE_LABEL;
  protected readonly levelLabel = RESULT_LEVEL_LABEL;
  protected readonly formatProgramVersionLabel = formatProgramVersionLabel;
  protected readonly formatCourseOptionLabel = formatCourseOptionLabel;
  protected readonly formatSectionOptionLabel = formatSectionOptionLabel;

  readonly availableReportTypes: readonly ReportType[] = this.isLecturerOnly
    ? ['SECTION_CLO']
    : ['SECTION_CLO', 'COURSE_PI', 'PROGRAM_PLO'];

  readonly reports = signal<ReportResponse[]>([]);
  readonly loadingReports = signal<boolean>(false);
  readonly reportsError = signal<string | null>(null);
  readonly reportsUserError = computed(() => (this.reportsError() ? buildReadError(this.reportsError()!) : null));

  protected reportContextOf(rep: ReportResponse): IReportContext {
    return {
      scope: rep.summary.scope ? { type: rep.summary.scope as ReportScopeType } : null,
      rule: null,
      programVersionId: rep.programVersionId ?? null,
      runId: rep.runId ?? rep.summary.runId ?? null,
      calculatedAt: rep.createdAt ?? null,
      isOfficial: rep.summary.isOfficial ?? null,
      isStale: rep.summary.isStale ?? null,
      limitations: rep.limitations ? [rep.limitations] : null,
    };
  }
  readonly page = signal<number>(0);
  readonly size = signal<number>(20);
  readonly totalElements = signal<number>(0);
  readonly totalPages = signal<number>(1);
  readonly listFilterType = signal<ReportType | null>(null);
  readonly listFilterProgramVersionId = signal<string | null>(null);

  readonly reportPageConfig = computed(() => new Paginate<ReportResponse>(
    this.page() + 1,
    this.totalPages() || 1,
    this.totalElements(),
    this.size(),
    this.reports(),
  ));

  readonly successRuns = signal<CalculationRunResponse[]>([]);
  readonly loadingRuns = signal<boolean>(false);
  readonly pvSelect = createPaginatedSelect<IProgramVersion>({
    fetchPage: ({ page, size, search }) => {
      return this.programVersionSvc.getProgramVersions(page, size, undefined, this.scopedFacultyId, undefined, undefined, search);
    },
    getId: pv => pv.id,
    fetchById: id => this.programVersionSvc.getProgramVersionById(id),
  });
  readonly listPvSelect = createPaginatedSelect<IProgramVersion>({
    fetchPage: ({ page, size, search }) => {
      return this.programVersionSvc.getProgramVersions(page, size, undefined, this.scopedFacultyId, undefined, undefined, search);
    },
    getId: pv => pv.id,
    fetchById: id => this.programVersionSvc.getProgramVersionById(id),
  });
  readonly courseSelect = createPaginatedSelect<ICourse>({
    fetchPage: ({ page, size, search }) => {
      const run = this.selectedRun();
      const runSectionIds = run?.scopeRef?.sectionIds ?? [];
      const runCourseIds = run?.scopeRef?.courseIds ?? [];
      const runTermId = run?.scopeRef?.termId;
      const effectivePvId = this.canFilterProgramVersion
        ? (this.selectedProgramVersionId() ?? run?.programVersionId ?? null)
        : null;

      if (this.isLecturerOnly) {
        return this.sectionSvc.getSections(runTermId, undefined, undefined, 0, 100).pipe(
          map(res => {
            let list = filterLecturerSections(res.content ?? [], this.currentUserId);
            if (runSectionIds.length > 0) {
              list = list.filter(s => runSectionIds.includes(s.id));
            }
            if (runCourseIds.length > 0) {
              list = list.filter(s => runCourseIds.includes(s.courseId));
            }
            return extractCoursesFromSections(list, search);
          }),
        );
      }

      if (runSectionIds.length > 0) {
        return this.sectionSvc
          .getSections(runTermId, undefined, undefined, 0, 100, effectivePvId ?? undefined)
          .pipe(
            map(res => {
              let list = (res.content ?? []).filter(s => runSectionIds.includes(s.id));
              if (runCourseIds.length > 0) {
                list = list.filter(s => runCourseIds.includes(s.courseId));
              }
              return extractCoursesFromSections(list, search);
            }),
          );
      }

      if (runCourseIds.length > 0) {
        const courses$ = effectivePvId
          ? this.courseSvc
            .getProgramCourses(effectivePvId, undefined, undefined, undefined, search, 0, 100)
            .pipe(map(mapProgramCoursesToCoursePage))
          : (this.scopedFacultyId
            ? this.courseSvc.getCourses(0, 100, search, this.scopedFacultyId)
            : this.courseSvc.getCourses(0, 100, search));
        return courses$.pipe(
          map(res => ({
            ...res,
            content: (res.content ?? []).filter(c => runCourseIds.includes(c.id)),
          })),
        );
      }

      if (effectivePvId) {
        return this.courseSvc
          .getProgramCourses(effectivePvId, undefined, undefined, undefined, search, page, size)
          .pipe(map(mapProgramCoursesToCoursePage));
      }
      return this.scopedFacultyId
        ? this.courseSvc.getCourses(page, size, search, this.scopedFacultyId)
        : this.courseSvc.getCourses(page, size, search);
    },
    getId: c => c.id,
    fetchById: id => this.courseSvc.getCourseById(id),
  });
  readonly sectionSelect = createPaginatedSelect<ISection>({
    fetchPage: ({ page, size, search }) => {
      const run = this.selectedRun();
      const runSectionIds = run?.scopeRef?.sectionIds ?? [];
      const runCourseIds = run?.scopeRef?.courseIds ?? [];
      const runTermId = run?.scopeRef?.termId;
      const effectiveTermId = runTermId ?? this.selectedTermId() ?? undefined;
      const effectiveAcademicYear = effectiveTermId ? undefined : (this.selectedAcademicYear() ?? undefined);
      const effectivePvId = this.canFilterProgramVersion
        ? (this.selectedProgramVersionId() ?? run?.programVersionId ?? undefined)
        : undefined;
      const fetchSize = runSectionIds.length > 0 || runCourseIds.length > 0 ? Math.max(size, 100) : size;
      const req$ = effectiveAcademicYear
        ? this.sectionSvc.getSections(effectiveTermId, this.selectedCourseId() ?? undefined, search, page, fetchSize, effectivePvId, effectiveAcademicYear)
        : this.sectionSvc.getSections(effectiveTermId, this.selectedCourseId() ?? undefined, search, page, fetchSize, effectivePvId);
      return req$.pipe(
        map(res => {
          let list = res.content ?? [];
          if (runSectionIds.length > 0) {
            list = list.filter(s => runSectionIds.includes(s.id));
          }
          if (runCourseIds.length > 0) {
            list = list.filter(s => runCourseIds.includes(s.courseId));
          }
          if (this.isLecturerOnly) {
            list = filterLecturerSections(list, this.currentUserId);
          }
          return { ...res, content: list };
        }),
      );
    },
    getId: s => s.id,
    fetchById: id => this.sectionSvc.getSection(id),
  });

  readonly selectedType = signal<ReportType>(this.isLecturerOnly ? 'SECTION_CLO' : 'PROGRAM_PLO');
  readonly selectedProgramVersionId = signal<string | null>(null);
  readonly selectedAcademicYear = signal<string | null>(null);
  readonly selectedTermId = signal<string | null>(null);
  readonly groupedTerms = signal<IAcademicYearGroup[]>([]);
  readonly selectedCourseId = signal<string | null>(null);
  readonly selectedRunId = signal<string | null>(null);
  readonly selectedSectionId = signal<string | null>(null);
  readonly reportTitle = signal<string>('');
  readonly generating = signal<boolean>(false);
  readonly exportingKey = signal<string | null>(null);

  readonly selectedRun = computed<CalculationRunResponse | null>(() => {
    const id = this.selectedRunId();
    return id ? (this.successRuns().find(r => r.id === id) ?? null) : null;
  });

  readonly requiresSection = computed(() => this.selectedType() === 'SECTION_CLO');

  private readonly runsReload$ = new Subject<string | null>();

  private readonly runLookups = computed<CalculationRunLookupMaps>(() => ({
    programVersions: new Map(this.pvSelect.options().map(pv => [pv.id, formatProgramVersionLabel(pv)])),
    courses: new Map(this.courseSelect.options().map(c => [c.id, c.code])),
    sections: new Map(this.sectionSelect.options().map(s => [s.id, s.code])),
    terms: new Map(this.groupedTerms().flatMap(g => g.terms.map(t => [t.id, t.code] as const))),
  }));

  readonly runOptions = computed(() => {
    const termId = this.selectedTermId();
    const year = this.selectedAcademicYear();
    const yearTermIds = year
      ? (this.groupedTerms().find(g => g.academicYear === year)?.terms.map(t => t.id) ?? [])
      : [];
    const filterTermIds = termId ? [termId] : yearTermIds;
    return buildCalculationRunOptions(
      this.successRuns(),
      {
        programVersionId: this.canFilterProgramVersion ? this.selectedProgramVersionId() : null,
        courseId: this.selectedCourseId(),
        sectionIds: this.requiresSection() && this.selectedSectionId() ? [this.selectedSectionId()!] : [],
        ...(filterTermIds.length > 0 ? { termIds: filterTermIds } : {}),
        reportType: this.selectedType(),
      },
      this.runLookups(),
    );
  });

  readonly activeReport = signal<ReportResponse | null>(null);
  readonly activeReportRows = computed(() => (this.activeReport()?.summary.items ?? []).map(fromReportSummaryRow));
  readonly deepLinkReportId = signal<string | null>(null);
  readonly loadingReportDetail = signal<boolean>(false);
  readonly reportDetailError = signal<IUserError | null>(null);

  ngOnInit(): void {
    const qp = this.route.snapshot.queryParamMap;
    const p = Number(qp.get('page'));
    const s = Number(qp.get('size'));
    if (Number.isInteger(p) && p >= 0) {
      this.page.set(p);
    }
    if (Number.isInteger(s) && s >= 1 && s <= 100) {
      this.size.set(s);
    }

    const routeId = this.route.snapshot.paramMap?.get('id') ?? qp.get('reportId');
    if (routeId) {
      this.deepLinkReportId.set(routeId);
      this.loadDeepLinkReport(routeId);
    }

    this.runsReload$
      .pipe(
        switchMap(pvId => {
          this.loadingRuns.set(true);
          const effectivePvId = this.isLecturerOnly ? undefined : (pvId ?? undefined);
          return this.calcSvc.getCalculationRuns(effectivePvId, 0, 20).pipe(
            map(res => (res.content ?? []).filter(r => r.status === 'SUCCESS' && (!this.isLecturerOnly || r.scope === 'SECTION'))),
            catchError(() => of([])),
            finalize(() => this.loadingRuns.set(false)),
          );
        }),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe(list => {
        this.successRuns.set(list);
        this.reconcileSelectedRun();
      });

    this.loadData();
  }

  loadData(): void {
    this.loadReports();
    this.runsReload$.next(this.canFilterProgramVersion ? this.selectedProgramVersionId() : null);
  }

  loadDeepLinkReport(id: string): void {
    this.loadingReportDetail.set(true);
    this.reportDetailError.set(null);
    this.reportSvc.getReport(id).subscribe({
      next: rep => {
        this.loadingReportDetail.set(false);
        this.activeReport.set(rep);
      },
      error: (err: unknown) => {
        this.loadingReportDetail.set(false);
        this.activeReport.set(null);
        const userErr = toUserError(err);
        if (err instanceof HttpErrorResponse && err.status === 403) {
          this.reportDetailError.set({
            ...userErr,
            title: 'Không có quyền truy cập',
            message: 'Bạn không có quyền truy cập báo cáo này hoặc báo cáo nằm ngoài phạm vi phụ trách của bạn.',
          });
        } else {
          this.reportDetailError.set(userErr);
        }
      },
    });
  }

  private reconcileSelectedRun(): void {
    const current = this.selectedRunId();
    if (!current || this.successRuns().length === 0) {
      return;
    }
    if (!this.runOptions().some(opt => opt.id === current)) {
      this.selectedRunId.set(null);
    }
  }

  onTypeChange(type: ReportType): void {
    if (!this.availableReportTypes.includes(type)) {
      return;
    }
    this.selectedType.set(type);
    if (type !== 'SECTION_CLO') {
      this.selectedSectionId.set(null);
      this.sectionSelect.syncSelected(null);
    }
    this.reconcileSelectedRun();
  }

  onProgramVersionChange(pvId: string | null): void {
    if (!this.canFilterProgramVersion) {
      return;
    }
    this.selectedProgramVersionId.set(pvId);
    this.pvSelect.syncSelected(pvId);
    this.selectedCourseId.set(null);
    this.courseSelect.syncSelected(null);
    invalidatePaginatedSelect(this.courseSelect);
    this.selectedSectionId.set(null);
    this.sectionSelect.syncSelected(null);
    invalidatePaginatedSelect(this.sectionSelect);
    this.runsReload$.next(pvId);
    this.reconcileSelectedRun();
  }

  onCourseChange(courseId: string | null): void {
    this.selectedCourseId.set(courseId);
    this.courseSelect.syncSelected(courseId);
    this.selectedSectionId.set(null);
    this.sectionSelect.syncSelected(null);
    invalidatePaginatedSelect(this.sectionSelect);
    this.reconcileSelectedRun();
  }

  onTermSelectionChange(sel: IAcademicYearTermSelection): void {
    this.selectedAcademicYear.set(sel.academicYear);
    this.selectedTermId.set(sel.termId);
    this.selectedSectionId.set(null);
    this.sectionSelect.syncSelected(null);
    invalidatePaginatedSelect(this.sectionSelect);
    this.reconcileSelectedRun();
  }

  onSectionChange(sectionId: string | null): void {
    this.selectedSectionId.set(sectionId);
    this.sectionSelect.syncSelected(sectionId);
    this.reconcileSelectedRun();
  }

  onRunChange(runId: string | null): void {
    this.selectedRunId.set(runId);
    const run = runId ? (this.successRuns().find(r => r.id === runId) ?? null) : null;
    if (run) {
      const runSectionIds = run.scopeRef?.sectionIds ?? [];
      if (this.selectedSectionId() && runSectionIds.length > 0 && !runSectionIds.includes(this.selectedSectionId()!)) {
        this.selectedSectionId.set(null);
      }
      const runCourseIds = run.scopeRef?.courseIds ?? [];
      if (this.selectedCourseId() && runCourseIds.length > 0 && !runCourseIds.includes(this.selectedCourseId()!)) {
        this.selectedCourseId.set(null);
      }
    }
    invalidatePaginatedSelect(this.courseSelect);
    this.courseSelect.syncSelected(this.selectedCourseId());
    invalidatePaginatedSelect(this.sectionSelect);
    this.sectionSelect.syncSelected(this.selectedSectionId());
  }

  onListFilterTypeChange(type: ReportType | null): void {
    if (type !== null && !this.availableReportTypes.includes(type)) {
      return;
    }
    this.listFilterType.set(type);
    this.page.set(0);
    this.syncQueryParams();
    this.loadReports();
  }

  onListFilterProgramVersionChange(pvId: string | null): void {
    if (!this.canFilterProgramVersion) {
      return;
    }
    this.listFilterProgramVersionId.set(pvId);
    this.listPvSelect.syncSelected(pvId);
    this.page.set(0);
    this.syncQueryParams();
    this.loadReports();
  }

  loadReports(): void {
    this.loadingReports.set(true);
    this.reportsError.set(null);
    const typeFilter = this.listFilterType() ?? undefined;
    const pvFilter = this.canFilterProgramVersion ? (this.listFilterProgramVersionId() ?? undefined) : undefined;
    this.reportSvc.listReports(typeFilter, pvFilter, undefined, this.page(), this.size()).subscribe({
      next: res => {
        const list = res.content ?? [];
        this.reports.set(list);
        this.totalElements.set(res.totalElements ?? list.length);
        this.totalPages.set(res.totalPages || 1);
        this.loadingReports.set(false);
        if (list.length > 0 && !this.activeReport() && !this.deepLinkReportId() && !this.reportDetailError()) {
          this.activeReport.set(list[0]);
        }
      },
      error: err => {
        this.loadingReports.set(false);
        const msg = toApiError(err)?.message ?? 'Không thể tải danh sách báo cáo';
        this.reportsError.set(msg);
      },
    });
  }

  onReportPageChange(cfg: Paginate<ReportResponse>): void {
    this.page.set(Math.max(0, cfg.currentPage - 1));
    this.syncQueryParams();
    this.loadReports();
  }

  onReportSizeChange(cfg: Paginate<ReportResponse>): void {
    this.size.set(cfg.limit);
    this.page.set(0);
    this.syncQueryParams();
    this.loadReports();
  }

  private syncQueryParams(): void {
    void this.router.navigate([], {
      relativeTo: this.route,
      queryParams: { page: this.page(), size: this.size() },
      queryParamsHandling: 'merge',
    });
  }

  generate(): void {
    const runId = this.selectedRunId();
    const type = this.selectedType();
    if (!this.availableReportTypes.includes(type)) {
      this.toastr.warning('Bạn không có quyền sinh loại báo cáo này');
      return;
    }
    if (!runId) {
      this.toastr.warning('Vui lòng chọn một lượt tính toán đã hoàn tất');
      return;
    }
    if (this.requiresSection() && !this.selectedSectionId()) {
      this.toastr.warning('Báo cáo CLO theo lớp học phần yêu cầu chọn lớp học phần');
      return;
    }

    const request: ReportCreateRequest = {
      type,
      runId,
      title: this.reportTitle().trim() || undefined,
      sectionId: this.requiresSection() ? (this.selectedSectionId() ?? undefined) : undefined,
      courseId: !this.isLecturerOnly && type === 'COURSE_PI' ? (this.selectedCourseId() ?? undefined) : undefined,
    };

    this.generating.set(true);
    this.reportSvc.generateReport(request).subscribe({
      next: rep => {
        this.toastr.success('Sinh báo cáo thành công');
        this.generating.set(false);
        this.reportDetailError.set(null);
        this.reports.update(prev => [rep, ...prev]);
        this.activeReport.set(rep);
        this.reportTitle.set('');
      },
      error: (err: HttpErrorResponse) => {
        const msg = (err.error as { message?: string; } | null)?.message;
        this.toastr.error(msg ?? 'Không thể sinh báo cáo');
        this.generating.set(false);
      },
    });
  }

  selectReport(rep: ReportResponse): void {
    this.reportDetailError.set(null);
    this.activeReport.set(rep);
  }

  private exportReport(rep: ReportResponse, format: ReportExportFormat): void {
    const key = `${rep.id}:${format}`;
    if (this.exportingKey() === key) {
      return;
    }
    this.exportingKey.set(key);
    const request$ = format === 'xlsx'
      ? this.reportSvc.exportReportExcel(rep.id)
      : this.reportSvc.exportReportCsv(rep.id);
    request$.pipe(
      finalize(() => {
        if (this.exportingKey() === key) {
          this.exportingKey.set(null);
        }
      }),
      takeUntilDestroyed(this.destroyRef),
    ).subscribe({
      next: blob => {
        saveBlobAs(blob, `report-${rep.id}.${format}`);
        this.toastr.success(format === 'xlsx' ? 'Đã xuất tệp Excel báo cáo' : 'Đã xuất tệp CSV báo cáo');
      },
      error: () => this.toastr.error(format === 'xlsx' ? 'Không thể xuất tệp Excel' : 'Không thể xuất tệp CSV'),
    });
  }

  exportCsv(rep: ReportResponse): void {
    this.exportReport(rep, 'csv');
  }

  exportExcel(rep: ReportResponse): void {
    this.exportReport(rep, 'xlsx');
  }
}
