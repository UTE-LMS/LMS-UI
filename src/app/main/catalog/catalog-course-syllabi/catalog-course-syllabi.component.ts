import { ChangeDetectionStrategy, Component, computed, DestroyRef, inject, OnInit, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute } from '@angular/router';
import { SYLLABUS_STATUS_DISPLAY } from '@constants/academic-display.constant';
import { UrlConstant } from '@constants/url.constant';
import { IClo } from '@models/course/clo.model';
import { ICourse } from '@models/course/course.model';
import { ISyllabus, ISyllabusChapter, SyllabusStatus } from '@models/course/syllabus.model';
import { IFaculty } from '@models/faculty/faculty.model';
import { IProgramVersion } from '@models/program/program-version.model';
import { IProgram } from '@models/program/program.model';
import { buildReadError } from '@services/common/api-error.util';
import { CourseService } from '@services/course/course.service';
import { SyllabusService } from '@services/course/syllabus.service';
import { FacultyService } from '@services/faculty/faculty.service';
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
import { NzTableModule } from 'ng-zorro-antd/table';
import { debounceTime, Subject, Subscription } from 'rxjs';

const DEFAULT_SYLLABUS_PAGE_SIZE = 8;

@Component({
  selector: 'app-catalog-course-syllabi',
  templateUrl: './catalog-course-syllabi.component.html',
  imports: [
    FormsModule,
    NzPaginationModule,
    NzSelectModule,
    NzTableModule,
    BreadcrumbComponent,
    DisplayChipComponent,
    BloomLevelLabelComponent,
    EmptyStateComponent,
    ErrorStateComponent,
    SearchInputComponent,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class CatalogCourseSyllabiComponent implements OnInit {
  private readonly destroyRef = inject(DestroyRef);
  private readonly route = inject(ActivatedRoute);
  private readonly facultyService = inject(FacultyService);
  private readonly programService = inject(ProgramService);
  private readonly versionService = inject(ProgramVersionService);
  private readonly courseService = inject(CourseService);
  private readonly syllabusService = inject(SyllabusService);

  private readonly syllabusFilter$ = new Subject<void>();
  private syllabiSub: Subscription | null = null;
  private detailSub: Subscription | null = null;

  readonly facultyId = signal<string>('');
  readonly programId = signal<string>('');
  readonly versionId = signal<string>('');
  readonly courseId = signal<string>('');

  readonly faculty = signal<IFaculty | null>(null);
  readonly program = signal<IProgram | null>(null);
  readonly version = signal<IProgramVersion | null>(null);
  readonly course = signal<ICourse | null>(null);

  readonly syllabi = signal<ISyllabus[]>([]);
  readonly syllabusPageIndex = signal<number>(1);
  readonly syllabusPageSize = signal<number>(DEFAULT_SYLLABUS_PAGE_SIZE);
  readonly syllabusSearch = signal<string>('');
  readonly syllabusStatus = signal<SyllabusStatus | null>(null);
  readonly selectedSyllabusId = signal<string | null>(null);
  readonly loadingSyllabi = signal<boolean>(false);
  readonly hasSyllabiError = signal<boolean>(false);

  readonly clos = signal<IClo[]>([]);
  readonly chapters = signal<ISyllabusChapter[]>([]);
  readonly loadingDetail = signal<boolean>(false);
  readonly hasDetailError = signal<boolean>(false);

  protected readonly syllabusStatusDisplay = SYLLABUS_STATUS_DISPLAY;
  protected readonly syllabiReadError = buildReadError(
    'Không thể tải danh sách đề cương học phần. Vui lòng thử lại.',
  );
  protected readonly detailReadError = buildReadError(
    'Không thể tải danh mục chuẩn đầu ra và danh mục chương của đề cương này. Vui lòng thử lại.',
  );

  readonly hasActiveSyllabusFilters = computed(
    () => this.syllabusSearch().trim().length > 0 || this.syllabusStatus() !== null,
  );

  readonly pagedSyllabi = computed<ISyllabus[]>(() => {
    const start = (this.syllabusPageIndex() - 1) * this.syllabusPageSize();
    return this.syllabi().slice(start, start + this.syllabusPageSize());
  });

  readonly breadcrumb = computed<BreadCrumb>(() => {
    const heading = this.course()?.name ?? 'Đề cương học phần';
    if (!this.facultyId() || !this.programId()) {
      return new BreadCrumb({
        heading,
        listBreadcrumb: [
          { title: 'Đề cương học phần', link: UrlConstant.ROUTE.MAIN.CATALOG_COURSES },
        ],
      });
    }
    return new BreadCrumb({
      heading,
      listBreadcrumb: [
        { title: 'Khoa đào tạo', link: UrlConstant.ROUTE.MAIN.CATALOG_FACULTIES },
        {
          title: this.faculty()?.name ?? 'Chương trình đào tạo',
          link: UrlConstant.ROUTE.MAIN.CATALOG_FACULTY_PROGRAMS(this.facultyId()),
        },
        {
          title: this.program()?.name ?? 'Phiên bản CTĐT',
          link: UrlConstant.ROUTE.MAIN.CATALOG_PROGRAM_VERSIONS(this.facultyId(), this.programId()),
        },
      ],
    });
  });

  readonly selectedSyllabus = computed(
    () => this.syllabi().find(s => s.id === this.selectedSyllabusId()) ?? null,
  );

  readonly sortedClos = computed(() => [...this.clos()].sort((a, b) => {
    const numA = Number.parseInt(a.code.replace(/\D+/g, ''), 10) || 0;
    const numB = Number.parseInt(b.code.replace(/\D+/g, ''), 10) || 0;
    return numA - numB || a.code.localeCompare(b.code);
  }));

  readonly sortedChapters = computed(() => [...this.chapters()].sort((a, b) => a.code.localeCompare(b.code, undefined, { numeric: true, sensitivity: 'base' })));

  ngOnInit(): void {
    this.syllabusFilter$
      .pipe(
        debounceTime(350),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe(() => {
        this.syllabusPageIndex.set(1);
        this.loadSyllabi();
      });

    this.route.paramMap
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe(params => {
        const fid = params.get('facultyId') ?? '';
        const pid = params.get('programId') ?? '';
        const vid = params.get('versionId') ?? '';
        const cid = params.get('courseId') ?? '';
        this.facultyId.set(fid);
        this.programId.set(pid);
        this.versionId.set(vid);
        this.courseId.set(cid);
        this.syllabusPageIndex.set(1);
        this.syllabusSearch.set('');
        this.syllabusStatus.set(null);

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
        }
        if (vid) {
          this.versionService
            .getProgramVersionById(vid)
            .pipe(takeUntilDestroyed(this.destroyRef))
            .subscribe({ next: res => this.version.set(res), error: () => this.version.set(null) });
        }
        if (cid) {
          this.courseService
            .getCourseById(cid)
            .pipe(takeUntilDestroyed(this.destroyRef))
            .subscribe({ next: res => this.course.set(res), error: () => this.course.set(null) });
          this.loadSyllabi();
        }
      });

    this.destroyRef.onDestroy(() => {
      this.syllabiSub?.unsubscribe();
      this.detailSub?.unsubscribe();
    });
  }

  onSyllabusSearchChange(value: string): void {
    this.syllabusSearch.set(value);
    this.syllabusFilter$.next();
  }

  onSyllabusStatusChange(status: SyllabusStatus | null): void {
    this.syllabusStatus.set(status);
    this.syllabusPageIndex.set(1);
    this.loadSyllabi();
  }

  clearSyllabusFilters(): void {
    this.syllabusSearch.set('');
    this.syllabusStatus.set(null);
    this.syllabusPageIndex.set(1);
    this.loadSyllabi();
  }

  onSyllabusPageIndexChange(nextPage: number): void {
    this.syllabusPageIndex.set(nextPage);
  }

  onSyllabusPageSizeChange(nextSize: number): void {
    this.syllabusPageSize.set(nextSize);
    this.syllabusPageIndex.set(1);
  }

  loadSyllabi(): void {
    const cid = this.courseId();
    if (!cid) {
      return;
    }
    this.syllabiSub?.unsubscribe();
    this.loadingSyllabi.set(true);
    this.hasSyllabiError.set(false);
    this.syllabiSub = this.syllabusService
      .getSyllabiByCourse(
        cid,
        this.syllabusStatus() ?? undefined,
        undefined,
        this.syllabusSearch().trim() || undefined,
      )
      .subscribe({
        next: items => {
          const list = items ?? [];
          this.syllabi.set(list);
          this.loadingSyllabi.set(false);

          const currentId = this.selectedSyllabusId();
          const kept = currentId ? list.find(s => s.id === currentId) : null;
          const defaultSyl = kept ?? list.find(s => s.status === 'CONFIRMED') ?? list[0] ?? null;
          if (defaultSyl) {
            if (defaultSyl.id !== currentId) {
              this.selectSyllabus(defaultSyl.id);
            }
          } else {
            this.selectedSyllabusId.set(null);
            this.resetSyllabusDetails();
          }
        },
        error: () => {
          this.syllabi.set([]);
          this.selectedSyllabusId.set(null);
          this.resetSyllabusDetails();
          this.hasSyllabiError.set(true);
          this.loadingSyllabi.set(false);
        },
      });
  }

  selectSyllabus(syllabusId: string): void {
    this.selectedSyllabusId.set(syllabusId);
    this.loadSyllabusDetails(syllabusId);
  }

  retryLoadDetails(): void {
    const sid = this.selectedSyllabusId();
    if (sid) {
      this.loadSyllabusDetails(sid);
    }
  }

  formatRatio(val?: number | null): string {
    if (val === undefined || val === null) {
      return '-';
    }
    const pct = val <= 1 ? Math.round(val * 1000) / 10 : val;
    return `${pct}%`;
  }

  private resetSyllabusDetails(): void {
    this.clos.set([]);
    this.chapters.set([]);
  }

  private loadSyllabusDetails(syllabusId: string): void {
    this.detailSub?.unsubscribe();
    this.loadingDetail.set(true);
    this.hasDetailError.set(false);

    this.detailSub = this.syllabusService.getSyllabusDetail(syllabusId).subscribe({
      next: detail => {
        this.clos.set(detail?.clos ?? []);
        this.chapters.set(detail?.chapters ?? []);
        this.loadingDetail.set(false);
      },
      error: () => {
        this.resetSyllabusDetails();
        this.hasDetailError.set(true);
        this.loadingDetail.set(false);
      },
    });
  }
}
