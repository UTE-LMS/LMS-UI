import { ChangeDetectionStrategy, Component, computed, DestroyRef, inject, OnInit, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { UrlConstant } from '@constants/url.constant';
import { ICourse } from '@models/course/course.model';
import { IFaculty } from '@models/faculty/faculty.model';
import { buildReadError } from '@services/common/api-error.util';
import { CourseService } from '@services/course/course.service';
import { FacultyService } from '@services/faculty/faculty.service';
import { EmptyStateComponent } from '@widget/empty-state/empty-state.component';
import { ErrorStateComponent } from '@widget/error-state/error-state.component';
import { SearchInputComponent } from '@widget/search-input/search-input.component';
import { NzPaginationModule } from 'ng-zorro-antd/pagination';
import { NzSelectModule } from 'ng-zorro-antd/select';
import { debounceTime, distinctUntilChanged, Subject, Subscription } from 'rxjs';

const DEFAULT_PAGE_SIZE = 12;

@Component({
  selector: 'app-catalog-courses',
  templateUrl: './catalog-courses.component.html',
  imports: [
    FormsModule,
    NzPaginationModule,
    NzSelectModule,
    EmptyStateComponent,
    ErrorStateComponent,
    SearchInputComponent,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class CatalogCoursesComponent implements OnInit {
  private readonly destroyRef = inject(DestroyRef);
  private readonly router = inject(Router);
  private readonly courseService = inject(CourseService);
  private readonly facultyService = inject(FacultyService);

  private readonly searchInput$ = new Subject<string>();
  private coursesSub: Subscription | null = null;

  readonly courses = signal<ICourse[]>([]);
  readonly faculties = signal<IFaculty[]>([]);
  readonly totalElements = signal<number>(0);
  readonly pageIndex = signal<number>(1);
  readonly pageSize = signal<number>(DEFAULT_PAGE_SIZE);
  readonly searchQuery = signal<string>('');
  readonly selectedFacultyId = signal<string | null>(null);
  readonly loading = signal<boolean>(false);
  readonly hasError = signal<boolean>(false);

  protected readonly readError = buildReadError(
    'Không thể tải danh sách học phần. Vui lòng kiểm tra kết nối và thử lại.',
  );

  readonly hasActiveFilters = computed(
    () => this.searchQuery().trim().length > 0 || this.selectedFacultyId() !== null,
  );

  private readonly facultyNameById = computed<ReadonlyMap<string, string>>(() => {
    const map = new Map<string, string>();
    for (const fac of this.faculties()) {
      map.set(fac.id, fac.name);
    }
    return map;
  });

  ngOnInit(): void {
    this.searchInput$
      .pipe(
        debounceTime(350),
        distinctUntilChanged(),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe(() => {
        this.pageIndex.set(1);
        this.loadCourses();
      });

    this.loadFaculties();
    this.loadCourses();

    this.destroyRef.onDestroy(() => this.coursesSub?.unsubscribe());
  }

  onSearchChange(value: string): void {
    this.searchQuery.set(value);
    this.searchInput$.next(value.trim());
  }

  onFacultyChange(facultyId: string | null): void {
    this.selectedFacultyId.set(facultyId);
    this.pageIndex.set(1);
    this.loadCourses();
  }

  clearFilters(): void {
    this.searchQuery.set('');
    this.selectedFacultyId.set(null);
    this.pageIndex.set(1);
    this.loadCourses();
  }

  onPageIndexChange(nextPage: number): void {
    this.pageIndex.set(nextPage);
    this.loadCourses();
  }

  onPageSizeChange(nextSize: number): void {
    this.pageSize.set(nextSize);
    this.pageIndex.set(1);
    this.loadCourses();
  }

  openCourseSyllabi(course: ICourse): void {
    void this.router.navigate([UrlConstant.ROUTE.MAIN.CATALOG_DIRECT_COURSE_SYLLABI(course.id)]);
  }

  getFacultyLabel(course: ICourse): string {
    if (course.facultyName) {
      return course.facultyName;
    }
    if (!course.facultyId) {
      return '-';
    }
    return this.facultyNameById().get(course.facultyId) ?? course.facultyCode ?? '-';
  }

  loadCourses(): void {
    this.coursesSub?.unsubscribe();
    this.loading.set(true);
    this.hasError.set(false);

    this.coursesSub = this.courseService
      .getCourses(
        this.pageIndex() - 1,
        this.pageSize(),
        this.searchQuery().trim() || undefined,
        this.selectedFacultyId() ?? undefined,
        true,
      )
      .subscribe({
        next: res => {
          const items = res.content ?? [];
          this.courses.set(items);
          this.totalElements.set(res.totalElements ?? items.length);
          this.loading.set(false);
        },
        error: () => {
          this.courses.set([]);
          this.totalElements.set(0);
          this.hasError.set(true);
          this.loading.set(false);
        },
      });
  }

  private loadFaculties(): void {
    this.facultyService
      .getFaculties(0, 100, undefined, true)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: res => this.faculties.set(res.content ?? []),
        error: () => this.faculties.set([]),
      });
  }
}
