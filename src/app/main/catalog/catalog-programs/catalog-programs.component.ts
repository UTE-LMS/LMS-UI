import { ChangeDetectionStrategy, Component, computed, DestroyRef, inject, OnInit, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ActivatedRoute, Router } from '@angular/router';
import { UrlConstant } from '@constants/url.constant';
import { IFaculty } from '@models/faculty/faculty.model';
import { IProgram } from '@models/program/program.model';
import { buildReadError } from '@services/common/api-error.util';
import { FacultyService } from '@services/faculty/faculty.service';
import { ProgramService } from '@services/program/program.service';
import { BreadcrumbComponent } from '@widget/breadcrumb/breadcrumb.component';
import { BreadCrumb } from '@widget/breadcrumb/breadcrumb.model';
import { EmptyStateComponent } from '@widget/empty-state/empty-state.component';
import { ErrorStateComponent } from '@widget/error-state/error-state.component';
import { SearchInputComponent } from '@widget/search-input/search-input.component';
import { NzPaginationModule } from 'ng-zorro-antd/pagination';
import { debounceTime, distinctUntilChanged, Subject } from 'rxjs';

const DEFAULT_PAGE_SIZE = 12;

@Component({
  selector: 'app-catalog-programs',
  templateUrl: './catalog-programs.component.html',
  imports: [
    NzPaginationModule,
    BreadcrumbComponent,
    EmptyStateComponent,
    ErrorStateComponent,
    SearchInputComponent,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class CatalogProgramsComponent implements OnInit {
  private readonly destroyRef = inject(DestroyRef);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly facultyService = inject(FacultyService);
  private readonly programService = inject(ProgramService);

  private readonly searchInput$ = new Subject<string>();

  readonly facultyId = signal<string>('');
  readonly faculty = signal<IFaculty | null>(null);
  readonly programs = signal<IProgram[]>([]);
  readonly totalElements = signal<number>(0);
  readonly pageIndex = signal<number>(1);
  readonly pageSize = signal<number>(DEFAULT_PAGE_SIZE);
  readonly searchQuery = signal<string>('');
  readonly loading = signal<boolean>(false);
  readonly hasError = signal<boolean>(false);

  protected readonly readError = buildReadError(
    'Không thể tải danh sách Chương trình đào tạo của khoa. Vui lòng thử lại.',
  );

  readonly hasActiveSearch = computed(() => this.searchQuery().trim().length > 0);

  readonly breadcrumb = computed<BreadCrumb>(() => new BreadCrumb({
    heading: this.faculty()?.name ?? 'Chương trình đào tạo',
    listBreadcrumb: [
      { title: 'Khoa đào tạo', link: UrlConstant.ROUTE.MAIN.CATALOG_FACULTIES },
    ],
  }));

  ngOnInit(): void {
    this.searchInput$
      .pipe(
        debounceTime(350),
        distinctUntilChanged(),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe(() => {
        this.pageIndex.set(1);
        this.loadPrograms();
      });

    this.route.paramMap
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe(params => {
        const fid = params.get('facultyId') ?? '';
        this.facultyId.set(fid);
        this.pageIndex.set(1);
        this.searchQuery.set('');
        if (fid) {
          this.loadFaculty(fid);
          this.loadPrograms();
        }
      });
  }

  onSearchChange(value: string): void {
    this.searchQuery.set(value);
    this.searchInput$.next(value.trim());
  }

  clearSearch(): void {
    this.searchQuery.set('');
    this.pageIndex.set(1);
    this.loadPrograms();
  }

  onPageIndexChange(nextPage: number): void {
    this.pageIndex.set(nextPage);
    this.loadPrograms();
  }

  onPageSizeChange(nextSize: number): void {
    this.pageSize.set(nextSize);
    this.pageIndex.set(1);
    this.loadPrograms();
  }

  openProgramVersions(prog: IProgram): void {
    void this.router.navigate([
      UrlConstant.ROUTE.MAIN.CATALOG_PROGRAM_VERSIONS(this.facultyId(), prog.id),
    ]);
  }

  loadPrograms(): void {
    const fid = this.facultyId();
    if (!fid) {
      return;
    }
    this.loading.set(true);
    this.hasError.set(false);

    this.programService
      .getPrograms(this.pageIndex() - 1, this.pageSize(), fid, undefined, undefined, this.searchQuery())
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: res => {
          const items = res.content ?? [];
          this.programs.set(items);
          this.totalElements.set(res.totalElements ?? items.length);
          this.loading.set(false);
        },
        error: () => {
          this.programs.set([]);
          this.totalElements.set(0);
          this.hasError.set(true);
          this.loading.set(false);
        },
      });
  }

  private loadFaculty(id: string): void {
    this.facultyService
      .getFacultyById(id)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: res => this.faculty.set(res),
        error: () => this.faculty.set(null),
      });
  }
}
