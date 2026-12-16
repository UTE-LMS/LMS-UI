import { DatePipe, DecimalPipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, DestroyRef, effect, inject, input, signal, untracked } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';
import { TraceModalComponent } from '@component-shared/trace-modal/trace-modal.component';
import { RESULT_STATUS_LABEL } from '@constants/analytics-display.constant';
import { PLACEHOLDER } from '@constants/measurement-display.constant';
import {
  IAssessment,
  IAssessmentAttainmentPageResponse,
  IAssessmentAttainmentSummaryResponse,
  IAssessmentCloResultResponse,
} from '@models/assessment/assessment.model';
import { IUserError } from '@models/common/user-error.model';
import { IClo } from '@models/course/clo.model';
import { AssessmentService } from '@services/assessment/assessment.service';
import { toUserError } from '@services/common/api-error.util';
import { EmptyStateComponent } from '@widget/empty-state/empty-state.component';
import { ErrorStateComponent } from '@widget/error-state/error-state.component';
import { TablePaginateComponent } from '@widget/paginate/paginate.component';
import { Paginate } from '@widget/paginate/paginate.model';
import { NzButtonModule } from 'ng-zorro-antd/button';
import { NzInputModule } from 'ng-zorro-antd/input';
import { NzSelectModule } from 'ng-zorro-antd/select';
import { NzTableModule } from 'ng-zorro-antd/table';
import { NzTagModule } from 'ng-zorro-antd/tag';
import { debounceTime, distinctUntilChanged, map, Subject } from 'rxjs';

export type AttainmentPassedFilter = 'ALL' | 'true' | 'false';

@Component({
  selector: 'app-assessment-attainment-section',
  imports: [
    DatePipe,
    DecimalPipe,
    FormsModule,
    NzButtonModule,
    NzInputModule,
    NzSelectModule,
    NzTableModule,
    NzTagModule,
    EmptyStateComponent,
    ErrorStateComponent,
    TablePaginateComponent,
    TraceModalComponent,
  ],
  templateUrl: './assessment-attainment-section.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AssessmentAttainmentSectionComponent {
  private readonly destroyRef = inject(DestroyRef);
  private readonly assessmentSvc = inject(AssessmentService);

  readonly assessment = input.required<IAssessment>();
  readonly clos = input<readonly IClo[]>([]);
  readonly active = input<boolean>(true);

  protected readonly placeholder = PLACEHOLDER;
  protected readonly resultStatusLabel = RESULT_STATUS_LABEL;

  readonly loading = signal(false);
  readonly loadError = signal<IUserError | null>(null);
  readonly attainmentPage = signal<IAssessmentAttainmentPageResponse | null>(null);

  readonly selectedCloId = signal<string | null>(null);
  readonly passedFilter = signal<AttainmentPassedFilter>('ALL');
  readonly searchText = signal('');

  readonly page = signal(0);
  readonly size = signal(20);
  readonly totalElements = signal(0);
  readonly totalPages = signal(1);

  readonly traceVisible = signal(false);
  readonly traceAssessmentCloResultId = signal<string | null>(null);

  private readonly searchSubject$ = new Subject<string>();
  private lastLoadedAssessmentKey: string | null = null;

  readonly summary = computed<IAssessmentAttainmentSummaryResponse | null>(
    () => this.attainmentPage()?.attainmentSummary ?? this.assessment().attainmentSummary ?? null,
  );

  readonly studentRows = computed<IAssessmentCloResultResponse[]>(
    () => this.attainmentPage()?.studentResults?.content ?? [],
  );

  readonly cloOptions = computed<{ id: string; code: string; }[]>(() => {
    const mapById = new Map<string, string>();
    for (const c of this.clos()) {
      mapById.set(c.id, c.code);
    }
    for (const b of this.summary()?.byClo ?? []) {
      if (!mapById.has(b.cloId)) {
        mapById.set(b.cloId, b.cloCode ?? b.cloId);
      }
    }
    for (const w of this.assessment().cloWeights ?? []) {
      if (!mapById.has(w.cloId)) {
        mapById.set(w.cloId, w.cloCode ?? w.cloId);
      }
    }
    return Array.from(mapById.entries()).map(([id, code]) => ({ id, code }));
  });

  readonly pageConfig = computed(() => new Paginate<IAssessmentCloResultResponse>(
    this.page() + 1,
    this.totalPages() || 1,
    this.totalElements(),
    this.size(),
    this.studentRows(),
  ));

  constructor() {
    this.searchSubject$
      .pipe(
        map(q => q.trim()),
        debounceTime(300),
        distinctUntilChanged(),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe(() => {
        this.page.set(0);
        this.loadAttainment();
      });

    effect(() => {
      const a = this.assessment();
      const isActive = this.active();
      const key = `${a.sectionId ?? ''}:${a.id}`;
      if (!isActive || !a.sectionId) {
        return;
      }
      if (this.lastLoadedAssessmentKey !== key) {
        this.lastLoadedAssessmentKey = key;
        untracked(() => {
          this.page.set(0);
          this.loadAttainment();
        });
      }
    });
  }

  loadAttainment(): void {
    const a = this.assessment();
    if (!a.sectionId) {
      return;
    }
    const passedVal = this.passedFilter();
    const passed = passedVal === 'ALL' ? undefined : passedVal === 'true';
    const cloId = this.selectedCloId() ?? undefined;
    const search = this.searchText().trim() || undefined;

    this.loading.set(true);
    this.loadError.set(null);

    this.assessmentSvc
      .getSectionAssessmentAttainment(a.sectionId, a.id, {
        cloId,
        passed,
        search,
        page: this.page(),
        size: this.size(),
      })
      .subscribe({
        next: res => {
          this.attainmentPage.set(res);
          const sr = res.studentResults;
          this.totalElements.set(sr?.totalElements ?? 0);
          this.totalPages.set(sr?.totalPages || 1);
          this.loading.set(false);
        },
        error: err => {
          this.loading.set(false);
          this.loadError.set(toUserError(err));
        },
      });
  }

  onFilterChange(): void {
    this.page.set(0);
    this.loadAttainment();
  }

  onSearchInput(keyword: string): void {
    this.searchText.set(keyword);
    this.searchSubject$.next(keyword);
  }

  onSearchSubmit(): void {
    this.page.set(0);
    this.loadAttainment();
  }

  onPageChange(cfg: Paginate<IAssessmentCloResultResponse>): void {
    this.page.set(Math.max(0, cfg.currentPage - 1));
    this.loadAttainment();
  }

  onSizeChange(cfg: Paginate<IAssessmentCloResultResponse>): void {
    this.size.set(cfg.limit);
    this.page.set(0);
    this.loadAttainment();
  }

  openTrace(resultId: string): void {
    this.traceAssessmentCloResultId.set(resultId);
    this.traceVisible.set(true);
  }
}
