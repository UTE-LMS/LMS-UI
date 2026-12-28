import { DecimalPipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, DestroyRef, inject, input, OnInit, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { TraceModalComponent } from '@component-shared/trace-modal/trace-modal.component';
import { RESULT_STATUS_LABEL } from '@constants/analytics-display.constant';
import { ASSESSMENT_STATUS_DISPLAY } from '@constants/assessment-display.constant';
import { PLACEHOLDER } from '@constants/measurement-display.constant';
import { SystemConstant } from '@constants/system.constant';
import { UrlConstant } from '@constants/url.constant';
import {
  IAssessment,
  IAssessmentScoreItem,
  IAssessmentScorePageResponse,
  IAssessmentScoreSummaryResponse,
  IScoreCloColumn,
  IScoreItemColumn,
  IStudentCloAttainmentCell,
} from '@models/assessment/assessment.model';
import { IUserError } from '@models/common/user-error.model';
import { AssessmentService, ScoreExportFormat } from '@services/assessment/assessment.service';
import { AuthService } from '@services/auth/auth.service';
import { toUserError } from '@services/common/api-error.util';
import { BreadcrumbService, buildAssessmentBreadcrumbParents } from '@services/common/breadcrumb.service';
import { fileNameFromDisposition, saveBlobAs } from '@services/common/import-file.util';
import { DisplayChipComponent } from '@widget/display-chip/display-chip.component';
import { EmptyStateComponent } from '@widget/empty-state/empty-state.component';
import { ErrorStateComponent } from '@widget/error-state/error-state.component';
import { TablePaginateComponent } from '@widget/paginate/paginate.component';
import { Paginate } from '@widget/paginate/paginate.model';
import { SearchInputComponent } from '@widget/search-input/search-input.component';
import { StatCardComponent } from '@widget/stat-card/stat-card.component';
import { TestDataFlagComponent } from '@widget/test-data-flag/test-data-flag.component';
import { NzButtonModule } from 'ng-zorro-antd/button';
import { NzTableModule } from 'ng-zorro-antd/table';
import { NzTagModule } from 'ng-zorro-antd/tag';
import { ToastrService } from 'ngx-toastr';
import { catchError, debounceTime, distinctUntilChanged, forkJoin, map, of, Subject } from 'rxjs';
import { formatNumber } from '../assessments.util';
import { AssessmentScoreChartsComponent } from '../shared/assessment-score-charts/assessment-score-charts.component';

export interface IScoreColumn {
  key: string;
  itemCode: string;
  cloCode: string;
  maxScore: number;
}

export interface ICloDisplayColumn {
  cloId: string;
  cloCode: string;
  passThreshold: number | null;
}

export interface IStudentScoreRow {
  studentId: string;
  studentCode: string;
  studentName: string;
  cells: Record<string, number | null>;
  cloAttainments: Record<string, IStudentCloAttainmentCell | null>;
  totalRaw: number;
  totalMax: number;
  percentage: number | null;
  passed: boolean | null;
}

@Component({
  selector: 'app-assessment-scores',
  templateUrl: './assessment-scores.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    DecimalPipe, FormsModule, RouterLink,
    NzButtonModule, NzTableModule, NzTagModule,
    DisplayChipComponent, EmptyStateComponent, ErrorStateComponent,
    SearchInputComponent, StatCardComponent, TablePaginateComponent, TestDataFlagComponent,
    TraceModalComponent, AssessmentScoreChartsComponent,
  ],
})
export class AssessmentScoresComponent implements OnInit {
  private readonly destroyRef = inject(DestroyRef);
  private readonly assessmentSvc = inject(AssessmentService);
  private readonly authSvc = inject(AuthService);
  private readonly toastr = inject(ToastrService, { optional: true });
  private readonly breadcrumbSvc = inject(BreadcrumbService);

  readonly id = input.required<string>();

  protected readonly urlConst = UrlConstant.ROUTE.MANAGEMENT;
  protected readonly statusDisplay = ASSESSMENT_STATUS_DISPLAY;
  protected readonly resultStatusLabel = RESULT_STATUS_LABEL;
  protected readonly placeholder = PLACEHOLDER;
  protected readonly formatNumber = formatNumber;

  readonly roles = signal<string[]>([]);
  readonly currentUserId = signal('');
  /** Mã lớp từ scores page (backend enrich); null/thiếu thì hiển thị "-". */
  readonly sectionCode = signal<string | null>(null);
  readonly itemColumns = signal<IScoreItemColumn[]>([]);
  readonly cloColumns = signal<IScoreCloColumn[]>([]);
  readonly studentPassedMap = signal<Record<string, boolean | null>>({});
  readonly studentCloAttainmentsMap = signal<Record<string, Record<string, IStudentCloAttainmentCell>>>({});
  readonly traceVisible = signal(false);
  readonly traceAssessmentCloResultId = signal<string | null>(null);
  readonly canImportScores = computed(() => {
    const roles = this.roles();
    if (roles.includes(SystemConstant.ROLE.ADMIN)) {
      return true;
    }
    return roles.includes(SystemConstant.ROLE.LECTURER);
  });
  readonly isLecturer = computed(() => this.roles().includes(SystemConstant.ROLE.LECTURER));
  readonly assessment = signal<IAssessment | null>(null);
  readonly scores = signal<IAssessmentScoreItem[]>([]);
  readonly scoreSummary = signal<IAssessmentScoreSummaryResponse | null>(null);
  readonly summaryLoading = signal(false);
  readonly summaryError = signal(false);
  readonly isLoading = signal(true);
  readonly loadError = signal<IUserError | null>(null);
  readonly exportingFormat = signal<ScoreExportFormat | null>(null);

  readonly page = signal(0);
  readonly size = signal(20);
  readonly totalStudents = signal(0);
  readonly pageConfig = computed(() => {
    const total = this.totalStudents();
    const limit = this.size();
    return new Paginate<IStudentScoreRow>(
      this.page() + 1,
      Math.max(1, Math.ceil(total / limit)),
      total,
      limit,
      this.studentRows(),
    );
  });

  readonly searchText = signal('');

  private readonly searchSubject$ = new Subject<string>();

  /** Cột pivot lấy thẳng từ itemColumns backend trả (đúng thứ tự); rỗng thì không suy cột từ dòng điểm. */
  readonly matrixColumns = computed<IScoreColumn[]>(() => (this.itemColumns() ?? []).map(col => ({
    key: `${col.itemId}::${col.cloId}`,
    itemCode: col.itemCode,
    cloCode: col.cloCode?.trim() ?? '-',
    maxScore: col.maxScore,
  })));

  readonly cloDisplayColumns = computed<ICloDisplayColumn[]>(() => (this.cloColumns() ?? []).map(col => {
    const trimmedCode = col.cloCode?.trim() ?? '';
    return {
      cloId: col.cloId,
      cloCode: trimmedCode.length > 0 ? trimmedCode : col.cloId,
      passThreshold: col.passThreshold ?? null,
    };
  }));

  readonly tableScroll = computed<{ x: string; }>(() => ({
    x: `${Math.max(860, 140 + 180 + (this.matrixColumns().length * 120) + (this.cloDisplayColumns().length * 140) + 110)}px`,
  }));

  /** Bảng tổng hợp theo từng sinh viên (nhóm từ `content` trang hiện tại do backend đã gom đủ dòng theo sinh viên). */
  readonly studentRows = computed<IStudentScoreRow[]>(() => {
    const cols = this.matrixColumns();
    const cloCols = this.cloDisplayColumns();
    const passedMap = this.studentPassedMap();
    const cloAttainmentByStudent = this.studentCloAttainmentsMap();
    const grouped = new Map<string, IStudentScoreRow>();

    for (const s of this.scores()) {
      const name = s.studentName ?? '';
      let row = grouped.get(s.studentId);
      if (!row) {
        const emptyCells: Record<string, number | null> = {};
        for (const c of cols) {
          emptyCells[c.key] = null;
        }
        const studentCloMap = cloAttainmentByStudent[s.studentId] ?? {};
        const cloAttainments: Record<string, IStudentCloAttainmentCell | null> = {};
        for (const cloCol of cloCols) {
          cloAttainments[cloCol.cloId] = studentCloMap[cloCol.cloId] ?? null;
        }
        row = {
          studentId: s.studentId,
          studentCode: s.studentCode,
          studentName: name,
          cells: emptyCells,
          cloAttainments,
          totalRaw: 0,
          totalMax: 0,
          percentage: null,
          passed: passedMap[s.studentId] ?? s.passed ?? null,
        };
        grouped.set(s.studentId, row);
      } else if (row.passed === null && s.passed !== undefined && s.passed !== null) {
        row.passed = s.passed;
      }
      const key = `${s.itemId}::${s.cloId}`;
      row.cells[key] = s.rawScore;
      row.totalRaw += s.rawScore;
      row.totalMax += s.maxScore;
    }

    return Array.from(grouped.values())
      .map(r => ({
        ...r,
        percentage: r.totalMax > 0 ? (r.totalRaw / r.totalMax) * 100 : null,
      }))
      .sort((a, b) => a.studentCode.localeCompare(b.studentCode, undefined, { numeric: true }));
  });

  readonly uniqueStudentCount = computed(() => this.totalStudents());

  ngOnInit(): void {
    this.roles.set(this.authSvc.getRoles());
    this.currentUserId.set(this.authSvc.getUserId?.() ?? '');
    this.searchSubject$
      .pipe(
        map(q => q.trim()),
        debounceTime(300),
        distinctUntilChanged(),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe(() => {
        this.page.set(0);
        this.loadScores();
      });

    this.load();
  }

  load(): void {
    this.isLoading.set(true);
    this.summaryLoading.set(true);
    this.loadError.set(null);
    this.summaryError.set(false);
    const assessmentId = this.id();
    this.sectionCode.set(null);
    forkJoin({
      assessment: this.assessmentSvc.getAssessment(assessmentId).pipe(catchError(() => of(null))),
      scoresPage: this.assessmentSvc.getScores(
        assessmentId,
        this.searchText().trim() || undefined,
        this.page(),
        this.size(),
      ),
      summary: this.assessmentSvc.getScoreSummary(assessmentId).pipe(
        catchError(() => {
          this.summaryError.set(true);
          return of(null);
        }),
      ),
    }).subscribe({
      next: ({ assessment, scoresPage, summary }) => {
        this.assessment.set(assessment);
        if (assessment) {
          this.breadcrumbSvc.setParents(buildAssessmentBreadcrumbParents(assessment, true));
        }
        this.applyScoresPage(scoresPage);
        this.scoreSummary.set(summary);
        this.summaryLoading.set(false);
        this.isLoading.set(false);
      },
      error: err => {
        this.isLoading.set(false);
        this.summaryLoading.set(false);
        this.loadError.set(toUserError(err));
      },
    });
  }

  reloadSummary(): void {
    this.summaryLoading.set(true);
    this.summaryError.set(false);
    this.assessmentSvc.getScoreSummary(this.id()).pipe(
      takeUntilDestroyed(this.destroyRef),
    ).subscribe({
      next: summary => {
        this.scoreSummary.set(summary);
        this.summaryLoading.set(false);
      },
      error: () => {
        this.summaryError.set(true);
        this.summaryLoading.set(false);
      },
    });
  }

  loadScores(): void {
    this.isLoading.set(true);
    this.loadError.set(null);
    this.assessmentSvc
      .getScores(
        this.id(),
        this.searchText().trim() || undefined,
        this.page(),
        this.size(),
      )
      .subscribe({
        next: scoresPage => {
          this.applyScoresPage(scoresPage);
          this.isLoading.set(false);
        },
        error: err => {
          this.isLoading.set(false);
          this.loadError.set(toUserError(err));
        },
      });
  }

  onSearchChange(keyword: string): void {
    this.searchText.set(keyword);
    this.searchSubject$.next(keyword);
  }

  onPageIndexChange(page1Indexed: number): void {
    this.page.set(Math.max(0, page1Indexed - 1));
    this.loadScores();
  }

  onPageSizeChange(newSize: number): void {
    this.size.set(newSize);
    this.page.set(0);
    this.loadScores();
  }

  onPaginateChange(cfg: Paginate<IStudentScoreRow>): void {
    if (cfg.limit !== this.size()) {
      this.onPageSizeChange(cfg.limit);
      return;
    }
    this.onPageIndexChange(cfg.currentPage);
  }

  exportScores(format: ScoreExportFormat = 'csv'): void {
    if (this.exportingFormat()) {
      return;
    }
    this.exportingFormat.set(format);
    const assessmentId = this.id();
    const search = this.searchText().trim() || undefined;
    this.assessmentSvc.exportScores(assessmentId, format, search).subscribe({
      next: res => {
        this.exportingFormat.set(null);
        const blob = res.body;
        if (!blob) {
          return;
        }
        const fallback = `${this.assessment()?.code ?? 'assessment'}-scores.${format}`;
        saveBlobAs(blob, fileNameFromDisposition(res.headers.get('Content-Disposition'), fallback));
      },
      error: err => {
        this.exportingFormat.set(null);
        this.toastr?.error(toUserError(err).message);
      },
    });
  }

  exportCsv(): void {
    this.exportScores('csv');
  }

  openTrace(resultId: string | null | undefined): void {
    const trimmed = resultId?.trim();
    if (!trimmed) {
      return;
    }
    this.traceAssessmentCloResultId.set(trimmed);
    this.traceVisible.set(true);
  }

  private applyScoresPage(scoresPage: IAssessmentScorePageResponse): void {
    const content = scoresPage?.content ?? [];
    this.scores.set(content);
    this.page.set(scoresPage?.page ?? this.page());
    this.size.set(scoresPage?.size ?? this.size());
    this.totalStudents.set(scoresPage?.totalElements ?? new Set(content.map(s => s.studentId)).size);
    this.sectionCode.set(scoresPage?.sectionCode?.trim() ?? null);
    this.itemColumns.set(scoresPage?.itemColumns ?? []);
    this.cloColumns.set(scoresPage?.cloColumns ?? []);
    this.studentPassedMap.set(scoresPage?.studentPassed ?? {});
    this.studentCloAttainmentsMap.set(scoresPage?.studentCloAttainments ?? {});
  }
}
