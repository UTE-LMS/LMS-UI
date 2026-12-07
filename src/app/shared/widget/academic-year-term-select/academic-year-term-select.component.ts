import {
  ChangeDetectionStrategy,
  Component,
  computed,
  effect,
  inject,
  input,
  output,
  signal,
  untracked,
} from '@angular/core';
import { FormsModule } from '@angular/forms';
import { IAcademicYearGroup, ITerm, TermStatus } from '@models/course/term.model';
import { TermService } from '@services/course/term.service';
import { NzSelectModule } from 'ng-zorro-antd/select';
import { catchError, map, of } from 'rxjs';
import {
  filterAcademicYearGroups,
  findAcademicYearByTermId,
  formatSemesterOptionLabel,
  groupTermsByAcademicYear,
} from './academic-year-term-select.util';

export interface IAcademicYearTermSelection {
  academicYear: string | null;
  termId: string | null;
  termIds: string[];
}

/**
 * Bộ chọn phân cấp `Năm học -> Học kỳ` dùng chung (ADR 0018).
 * Nạp lazy từ `GET /api/v1/terms/grouped` khi mở dropdown (hoặc khi gọi `loadGroups()`),
 * hỗ trợ 3 chế độ: `filter` (Lớp học phần), `single` (Mở lớp / Đề cương / Đo lường) và `multiple` (Analytics).
 */
@Component({
  selector: 'app-academic-year-term-select',
  imports: [FormsModule, NzSelectModule],
  templateUrl: './academic-year-term-select.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AcademicYearTermSelectComponent {
  private readonly termSvc = inject(TermService, { optional: true });

  readonly mode = input<'filter' | 'single' | 'multiple'>('single');
  readonly statusFilter = input<TermStatus | undefined>(undefined);
  readonly disableNonOpen = input(false);
  readonly allowClear = input(true);
  readonly disabled = input(false);
  readonly layout = input<'inline' | 'grid'>('grid');

  readonly yearSelectClass = input('w-full');
  readonly termSelectClass = input('w-full');
  readonly yearSelectId = input('academicYearSelect');
  readonly termSelectId = input('termSelect');
  readonly yearPlaceholder = input('Tất cả năm học');
  readonly termPlaceholder = input('Tất cả học kỳ');
  readonly termPlaceholderInYear = input('Tất cả học kỳ trong năm');
  readonly showLabels = input(false);
  readonly yearLabel = input('Năm học');
  readonly termLabel = input('Học kỳ');
  readonly termRequired = input(false);

  readonly externalGroups = input<readonly IAcademicYearGroup[] | null>(null);
  readonly staticTerms = input<readonly ITerm[] | null>(null);
  readonly allowedTermIds = input<readonly string[] | null>(null);

  readonly academicYear = input<string | null>(null);
  readonly termId = input<string | null>(null);
  readonly termIds = input<string[]>([]);

  readonly academicYearChange = output<string | null>();
  readonly termIdChange = output<string | null>();
  readonly termIdsChange = output<string[]>();
  readonly groupsLoaded = output<IAcademicYearGroup[]>();
  readonly selectionChange = output<IAcademicYearTermSelection>();

  readonly remoteGroups = signal<IAcademicYearGroup[]>([]);
  readonly loading = signal(false);
  private loadedStatusKey: string | null = null;

  readonly hasExternalSource = computed(() => this.externalGroups() !== null || this.staticTerms() !== null);

  readonly rawGroups = computed<IAcademicYearGroup[]>(() => {
    const ext = this.externalGroups();
    if (ext !== null) {
      return [...ext];
    }
    const stat = this.staticTerms();
    if (stat !== null) {
      return groupTermsByAcademicYear(stat);
    }
    return this.remoteGroups();
  });

  readonly effectiveGroups = computed<IAcademicYearGroup[]>(() => {
    return filterAcademicYearGroups(this.rawGroups(), this.allowedTermIds());
  });

  readonly yearOptions = computed<string[]>(() => {
    return this.effectiveGroups().map(g => g.academicYear);
  });

  readonly activeYearGroup = computed<IAcademicYearGroup | null>(() => {
    const year = this.academicYear();
    if (!year) {
      return null;
    }
    return this.effectiveGroups().find(g => g.academicYear === year) ?? null;
  });

  readonly flatTermsInSelectedYear = computed<ITerm[]>(() => this.activeYearGroup()?.terms ?? []);

  readonly resolvedTermPlaceholder = computed(() => {
    return this.academicYear() && this.mode() === 'filter'
      ? this.termPlaceholderInYear()
      : this.termPlaceholder();
  });

  constructor() {
    effect(() => {
      const statusKey = this.statusFilter() ?? 'ALL';
      untracked(() => {
        if (this.loadedStatusKey !== null && this.loadedStatusKey !== statusKey) {
          this.loadedStatusKey = null;
        }
      });
    });
  }

  /** Nạp nhóm năm học – học kỳ từ API (có thể gọi chủ động khi mở modal hoặc tự nạp lúc mở dropdown). */
  loadGroups(force = false): void {
    if (this.hasExternalSource() || !this.termSvc) {
      return;
    }
    const status = this.statusFilter();
    const statusKey = status ?? 'ALL';
    if (!force && (this.loading() || this.loadedStatusKey === statusKey)) {
      return;
    }
    this.loading.set(true);
    const request$ = typeof this.termSvc.getGroupedTerms === 'function'
      ? this.termSvc.getGroupedTerms(undefined, status)
      : (typeof this.termSvc.getTerms === 'function'
        ? this.termSvc.getTerms(undefined, status, 0, 100).pipe(
          map(res => groupTermsByAcademicYear(res.content ?? [])),
        )
        : of([] as IAcademicYearGroup[]));

    request$.pipe(catchError(() => of([] as IAcademicYearGroup[]))).subscribe(groups => {
      this.loading.set(false);
      this.loadedStatusKey = statusKey;
      const normalized = groups ?? [];
      this.remoteGroups.set(normalized);
      this.groupsLoaded.emit(normalized);
    });
  }

  onDropdownOpenChange(open: boolean): void {
    if (open) {
      this.loadGroups();
    }
  }

  onYearModelChange(nextYear: string | null): void {
    const trimmed = nextYear?.trim();
    const year = trimmed && trimmed.length > 0 ? trimmed : null;
    const mode = this.mode();

    if (!year) {
      this.emitSelection(null, null, []);
      return;
    }

    if (mode === 'filter') {
      this.emitSelection(year, null, []);
      return;
    }

    const group = this.effectiveGroups().find(g => g.academicYear === year);
    const termsInYear = group?.terms ?? [];

    if (mode === 'multiple') {
      const selectableIds = termsInYear
        .filter(t => !this.isTermDisabled(t))
        .map(t => t.id);
      this.emitSelection(year, null, selectableIds);
      return;
    }

    const currentTermId = this.termId();
    const stillInYear = Boolean(currentTermId && termsInYear.some(t => t.id === currentTermId));
    const nextTermId = stillInYear ? currentTermId : null;
    this.emitSelection(year, nextTermId, nextTermId ? [nextTermId] : []);
  }

  onSingleTermModelChange(nextTermId: string | null): void {
    const trimmed = nextTermId?.trim();
    const termId = trimmed && trimmed.length > 0 ? trimmed : null;
    if (!termId) {
      this.emitSelection(this.academicYear(), null, []);
      return;
    }
    const inferredYear = findAcademicYearByTermId(this.effectiveGroups(), termId) ?? this.academicYear();
    this.emitSelection(inferredYear, termId, [termId]);
  }

  onMultipleTermModelChange(nextTermIds: string[] | null): void {
    const ids = (nextTermIds ?? []).filter(Boolean);
    let nextYear = this.academicYear();
    if (ids.length === 0) {
      nextYear = null;
    } else if (!nextYear) {
      const years = new Set(
        ids.map(id => findAcademicYearByTermId(this.effectiveGroups(), id)).filter((y): y is string => Boolean(y)),
      );
      if (years.size === 1) {
        nextYear = Array.from(years)[0];
      }
    }
    this.emitSelection(nextYear, null, ids);
  }

  protected formatOptionLabel(term: ITerm, showYear: boolean): string {
    return formatSemesterOptionLabel(term, showYear, this.disableNonOpen());
  }

  protected isTermDisabled(term: ITerm): boolean {
    return this.disableNonOpen() && term.status !== 'OPEN';
  }

  private emitSelection(academicYear: string | null, termId: string | null, termIds: string[]): void {
    this.academicYearChange.emit(academicYear);
    this.termIdChange.emit(termId);
    this.termIdsChange.emit(termIds);
    this.selectionChange.emit({ academicYear, termId, termIds });
  }
}
