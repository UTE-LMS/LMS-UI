import { ChangeDetectionStrategy, Component, computed, DestroyRef, inject, OnInit, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import {
  getCourseCategoryLabel,
  PROGRAM_VERSION_STATUS_DISPLAY,
  PUBLIC_PLO_CATEGORY_LABELS,
} from '@constants/academic-display.constant';
import { UrlConstant } from '@constants/url.constant';
import { IPagedResults } from '@models/common/response-data.model';
import { IProgramCourse } from '@models/course/course.model';
import { IFaculty } from '@models/faculty/faculty.model';
import { IPi, IPiCourseSummary, IPlo } from '@models/program/plo-pi.model';
import { IProgramVersion, ProgramVersionStatus } from '@models/program/program-version.model';
import { IProgram } from '@models/program/program.model';
import { buildReadError } from '@services/common/api-error.util';
import { FacultyService } from '@services/faculty/faculty.service';
import { PloPiService } from '@services/program/plo-pi.service';
import { ProgramVersionService } from '@services/program/program-version.service';
import { ProgramService } from '@services/program/program.service';
import { BreadcrumbComponent } from '@widget/breadcrumb/breadcrumb.component';
import { BreadCrumb } from '@widget/breadcrumb/breadcrumb.model';
import { DisplayChipComponent } from '@widget/display-chip/display-chip.component';
import { EmptyStateComponent } from '@widget/empty-state/empty-state.component';
import { ErrorStateComponent } from '@widget/error-state/error-state.component';
import { BloomLevelLabelComponent } from '@widget/level-label/bloom-level-label.component';
import { SearchInputComponent } from '@widget/search-input/search-input.component';
import { NzPaginationModule } from 'ng-zorro-antd/pagination';
import { NzSelectModule } from 'ng-zorro-antd/select';
import { debounceTime, EMPTY, expand, forkJoin, reduce, Subject, Subscription } from 'rxjs';

const MAX_COURSE_PAGES = 20;
const DEFAULT_VERSION_PAGE_SIZE = 8;

export interface ICatalogPloGroup {
  id: string;
  code: string;
  categoryLabel?: string;
  content: string;
  capabilityLevel?: number;
  passThreshold?: number;
  pis: {
    id: string;
    code: string;
    content: string;
    capabilityLevel?: number;
    weight?: number;
    passThreshold?: number;
    courses: readonly IPiCourseSummary[];
  }[];
}

export interface ICatalogSemesterGroup {
  semesterKey: string;
  semesterNumber: number | null;
  semesterLabel: string;
  totalCredits: number;
  courses: IProgramCourse[];
}

@Component({
  selector: 'app-catalog-program-versions',
  templateUrl: './catalog-program-versions.component.html',
  imports: [
    FormsModule,
    NzPaginationModule,
    NzSelectModule,
    BreadcrumbComponent,
    DisplayChipComponent,
    BloomLevelLabelComponent,
    EmptyStateComponent,
    ErrorStateComponent,
    SearchInputComponent,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class CatalogProgramVersionsComponent implements OnInit {
  private readonly destroyRef = inject(DestroyRef);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly facultyService = inject(FacultyService);
  private readonly programService = inject(ProgramService);
  private readonly versionService = inject(ProgramVersionService);
  private readonly ploPiService = inject(PloPiService);

  private readonly versionFilter$ = new Subject<void>();
  private versionSub: Subscription | null = null;
  private detailSub: Subscription | null = null;

  readonly facultyId = signal<string>('');
  readonly programId = signal<string>('');
  readonly faculty = signal<IFaculty | null>(null);
  readonly program = signal<IProgram | null>(null);

  readonly versions = signal<IProgramVersion[]>([]);
  readonly versionTotalElements = signal<number>(0);
  readonly versionPageIndex = signal<number>(1);
  readonly versionPageSize = signal<number>(DEFAULT_VERSION_PAGE_SIZE);
  readonly versionSearch = signal<string>('');
  readonly versionCohort = signal<string>('');
  readonly versionStatus = signal<ProgramVersionStatus | null>(null);
  readonly selectedVersionId = signal<string | null>(null);
  readonly loadingVersions = signal<boolean>(false);
  readonly hasVersionsError = signal<boolean>(false);

  readonly activeTab = signal<'PLO_PI' | 'COURSES'>('PLO_PI');
  readonly plos = signal<IPlo[]>([]);
  readonly pis = signal<IPi[]>([]);
  readonly programCourses = signal<IProgramCourse[]>([]);
  readonly loadingDetails = signal<boolean>(false);
  readonly hasDetailsError = signal<boolean>(false);

  readonly filterSemester = signal<number | null>(null);
  readonly courseSearchQuery = signal<string>('');

  protected readonly versionStatusDisplay = PROGRAM_VERSION_STATUS_DISPLAY;
  protected readonly versionsReadError = buildReadError(
    'Không thể tải danh sách phiên bản chương trình đào tạo. Vui lòng thử lại.',
  );
  protected readonly detailsReadError = buildReadError(
    'Không thể tải chuẩn đầu ra và danh sách học phần của phiên bản này. Vui lòng thử lại.',
  );

  readonly hasActiveVersionFilters = computed(
    () => this.versionSearch().trim().length > 0
      || this.versionCohort().trim().length > 0
      || this.versionStatus() !== null,
  );

  readonly breadcrumb = computed<BreadCrumb>(() => new BreadCrumb({
    heading: this.program()?.name ?? 'Phiên bản CTĐT',
    listBreadcrumb: [
      { title: 'Khoa đào tạo', link: UrlConstant.ROUTE.MAIN.CATALOG_FACULTIES },
      {
        title: this.faculty()?.name ?? 'Chương trình đào tạo',
        link: UrlConstant.ROUTE.MAIN.CATALOG_FACULTY_PROGRAMS(this.facultyId()),
      },
    ],
  }));

  readonly selectedVersion = computed(
    () => this.versions().find(v => v.id === this.selectedVersionId()) ?? null,
  );

  readonly ploGroups = computed<ICatalogPloGroup[]>(() => {
    const sortedPlos = [...this.plos()].sort((a, b) => a.code.localeCompare(b.code, undefined, { numeric: true, sensitivity: 'base' }));
    const allPis = this.pis();
    return sortedPlos.map(plo => {
      const childPis = allPis
        .filter(pi => pi.ploId === plo.id)
        .sort((a, b) => a.code.localeCompare(b.code, undefined, { numeric: true, sensitivity: 'base' }));
      return {
        id: plo.id,
        code: plo.code,
        categoryLabel: plo.category && plo.category !== 'UNSPECIFIED' ? PUBLIC_PLO_CATEGORY_LABELS[plo.category] : undefined,
        content: plo.contentSummary ?? plo.contentOriginal ?? '-',
        capabilityLevel: plo.capabilityLevelRaw,
        passThreshold: plo.passThreshold,
        pis: childPis.map(pi => ({
          id: pi.id,
          code: pi.code,
          content: pi.contentShort ?? pi.contentOriginal ?? '-',
          capabilityLevel: pi.capabilityLevelRaw,
          weight: pi.weight,
          passThreshold: pi.passThreshold,
          courses: pi.courses ?? [],
        })),
      };
    });
  });

  readonly availableSemesters = computed<number[]>(() => {
    const sems = new Set<number>();
    for (const pc of this.programCourses()) {
      if (pc.semester && pc.semester > 0) {
        sems.add(pc.semester);
      }
    }
    return Array.from(sems).sort((a, b) => a - b);
  });

  readonly totalCredits = computed(() => this.programCourses().reduce((sum, pc) => sum + (pc.credits ?? pc.course?.credits ?? 0), 0));

  readonly groupedCourses = computed<ICatalogSemesterGroup[]>(() => {
    const semFilter = this.filterSemester();
    const query = this.courseSearchQuery().trim().toLowerCase();
    const filtered = this.programCourses().filter(pc => {
      if (semFilter !== null && pc.semester !== semFilter) {
        return false;
      }
      if (!query) {
        return true;
      }
      const code = (pc.course?.code ?? pc.courseId).toLowerCase();
      const name = (pc.course?.name ?? '').toLowerCase();
      return code.includes(query) || name.includes(query);
    });

    const map = new Map<number | null, IProgramCourse[]>();
    for (const pc of filtered) {
      const key = pc.semester && pc.semester > 0 ? pc.semester : null;
      const list = map.get(key) ?? [];
      list.push(pc);
      map.set(key, list);
    }

    const keys = Array.from(map.keys()).sort((a, b) => {
      if (a === null) {
        return 1;
      }
      if (b === null) {
        return -1;
      }
      return a - b;
    });

    return keys.map(key => {
      const courses = map.get(key) ?? [];
      return {
        semesterKey: key !== null ? String(key) : 'unassigned',
        semesterNumber: key,
        semesterLabel: key !== null ? `Học kỳ ${key}` : 'Chưa xếp kỳ',
        totalCredits: courses.reduce((sum, c) => sum + (c.credits ?? c.course?.credits ?? 0), 0),
        courses,
      };
    });
  });

  ngOnInit(): void {
    this.versionFilter$
      .pipe(
        debounceTime(350),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe(() => {
        this.versionPageIndex.set(1);
        this.loadVersions();
      });

    this.route.paramMap
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe(params => {
        const fid = params.get('facultyId') ?? '';
        const pid = params.get('programId') ?? '';
        this.facultyId.set(fid);
        this.programId.set(pid);
        this.versionPageIndex.set(1);
        this.versionSearch.set('');
        this.versionCohort.set('');
        this.versionStatus.set(null);
        if (fid) {
          this.facultyService
            .getFacultyById(fid)
            .pipe(takeUntilDestroyed(this.destroyRef))
            .subscribe({ next: res => this.faculty.set(res), error: () => this.faculty.set(null) });
        }
        if (pid) {
          this.programService
            .getProgramById(pid)
            .pipe(takeUntilDestroyed(this.destroyRef))
            .subscribe({ next: res => this.program.set(res), error: () => this.program.set(null) });
          this.loadVersions();
        }
      });

    this.destroyRef.onDestroy(() => {
      this.versionSub?.unsubscribe();
      this.detailSub?.unsubscribe();
    });
  }

  onVersionSearchChange(value: string): void {
    this.versionSearch.set(value);
    this.versionFilter$.next();
  }

  onVersionCohortChange(value: string): void {
    this.versionCohort.set(value);
    this.versionFilter$.next();
  }

  onVersionStatusChange(status: ProgramVersionStatus | null): void {
    this.versionStatus.set(status);
    this.versionPageIndex.set(1);
    this.loadVersions();
  }

  clearVersionFilters(): void {
    this.versionSearch.set('');
    this.versionCohort.set('');
    this.versionStatus.set(null);
    this.versionPageIndex.set(1);
    this.loadVersions();
  }

  onVersionPageIndexChange(nextPage: number): void {
    this.versionPageIndex.set(nextPage);
    this.loadVersions();
  }

  onVersionPageSizeChange(nextSize: number): void {
    this.versionPageSize.set(nextSize);
    this.versionPageIndex.set(1);
    this.loadVersions();
  }

  loadVersions(): void {
    const pid = this.programId();
    if (!pid) {
      return;
    }
    this.versionSub?.unsubscribe();
    this.loadingVersions.set(true);
    this.hasVersionsError.set(false);

    this.versionSub = this.versionService
      .getProgramVersions(
        this.versionPageIndex() - 1,
        this.versionPageSize(),
        pid,
        this.facultyId() || undefined,
        this.versionCohort().trim() || undefined,
        this.versionStatus() ?? undefined,
        this.versionSearch().trim() || undefined,
      )
      .subscribe({
        next: res => {
          const items = res.content ?? [];
          this.versions.set(items);
          this.versionTotalElements.set(res.totalElements ?? items.length);
          this.loadingVersions.set(false);

          const currentId = this.selectedVersionId();
          const kept = currentId ? items.find(v => v.id === currentId) : null;
          const defaultVer = kept ?? items.find(v => v.status === 'ACTIVE') ?? items[0] ?? null;
          if (defaultVer) {
            if (defaultVer.id !== currentId) {
              this.selectVersion(defaultVer.id);
            }
          } else {
            this.selectedVersionId.set(null);
            this.plos.set([]);
            this.pis.set([]);
            this.programCourses.set([]);
          }
        },
        error: () => {
          this.versions.set([]);
          this.versionTotalElements.set(0);
          this.selectedVersionId.set(null);
          this.hasVersionsError.set(true);
          this.loadingVersions.set(false);
        },
      });
  }

  selectVersion(versionId: string): void {
    this.selectedVersionId.set(versionId);
    this.filterSemester.set(null);
    this.courseSearchQuery.set('');
    this.loadVersionDetails(versionId);
  }

  retryLoadDetails(): void {
    const vid = this.selectedVersionId();
    if (vid) {
      this.loadVersionDetails(vid);
    }
  }

  openCourseSyllabi(courseId: string): void {
    const vid = this.selectedVersionId();
    if (!vid) {
      return;
    }
    void this.router.navigate([
      UrlConstant.ROUTE.MAIN.CATALOG_COURSE_SYLLABI(this.facultyId(), this.programId(), vid, courseId),
    ]);
  }

  formatPercent(value?: number | null): string {
    if (value === undefined || value === null) {
      return '-';
    }
    const pct = value <= 1 ? Math.round(value * 1000) / 10 : value;
    return `${pct}%`;
  }

  getCategoryLabel(category?: string): string {
    return getCourseCategoryLabel(category);
  }

  private loadVersionDetails(versionId: string): void {
    this.detailSub?.unsubscribe();
    this.loadingDetails.set(true);
    this.hasDetailsError.set(false);

    const allCourses$ = this.ploPiService.getProgramCourses(versionId, 0, 100).pipe(
      expand((res: IPagedResults<IProgramCourse>, idx) => {
        const nextPage = idx + 1;
        const totalPages = res.totalPages ?? 1;
        return nextPage < totalPages && nextPage < MAX_COURSE_PAGES
          ? this.ploPiService.getProgramCourses(versionId, nextPage, 100)
          : EMPTY;
      }),
      reduce((acc: IProgramCourse[], res) => [...acc, ...(res.content ?? [])], []),
    );

    this.detailSub = forkJoin({
      plos: this.ploPiService.getPlos(versionId),
      pis: this.ploPiService.getPis(versionId),
      courses: allCourses$,
    }).subscribe({
      next: ({ plos, pis, courses }) => {
        this.plos.set(plos ?? []);
        this.pis.set(pis ?? []);
        this.programCourses.set(courses);
        this.loadingDetails.set(false);
      },
      error: () => {
        this.plos.set([]);
        this.pis.set([]);
        this.programCourses.set([]);
        this.hasDetailsError.set(true);
        this.loadingDetails.set(false);
      },
    });
  }
}
