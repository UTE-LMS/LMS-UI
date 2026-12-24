import { ChangeDetectionStrategy, Component, computed, DestroyRef, inject, OnInit, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Router } from '@angular/router';
import { UrlConstant } from '@constants/url.constant';
import { IFaculty } from '@models/faculty/faculty.model';
import { buildReadError } from '@services/common/api-error.util';
import { FacultyService } from '@services/faculty/faculty.service';
import { EmptyStateComponent } from '@widget/empty-state/empty-state.component';
import { ErrorStateComponent } from '@widget/error-state/error-state.component';
import { SearchInputComponent } from '@widget/search-input/search-input.component';
import { NzPaginationModule } from 'ng-zorro-antd/pagination';
import { debounceTime, distinctUntilChanged, Subject } from 'rxjs';

const DEFAULT_PAGE_SIZE = 12;

@Component({
  selector: 'app-catalog-faculties',
  templateUrl: './catalog-faculties.component.html',
  imports: [
    NzPaginationModule,
    EmptyStateComponent,
    ErrorStateComponent,
    SearchInputComponent,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class CatalogFacultiesComponent implements OnInit {
  private readonly destroyRef = inject(DestroyRef);
  private readonly router = inject(Router);
  private readonly facultyService = inject(FacultyService);

  private readonly searchInput$ = new Subject<string>();

  readonly faculties = signal<IFaculty[]>([]);
  readonly totalElements = signal<number>(0);
  readonly pageIndex = signal<number>(1);
  readonly pageSize = signal<number>(DEFAULT_PAGE_SIZE);
  readonly searchQuery = signal<string>('');
  readonly loading = signal<boolean>(false);
  readonly hasError = signal<boolean>(false);

  protected readonly pageSizeOptions = [12, 24, 48] as const;
  protected readonly readError = buildReadError(
    'Không thể tải danh sách Khoa đào tạo. Vui lòng kiểm tra kết nối và thử lại.',
  );

  readonly hasActiveSearch = computed(() => this.searchQuery().trim().length > 0);

  ngOnInit(): void {
    this.searchInput$
      .pipe(
        debounceTime(350),
        distinctUntilChanged(),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe(() => {
        this.pageIndex.set(1);
        this.loadFaculties();
      });

    this.loadFaculties();
  }

  onSearchChange(value: string): void {
    this.searchQuery.set(value);
    this.searchInput$.next(value.trim());
  }

  clearSearch(): void {
    this.searchQuery.set('');
    this.pageIndex.set(1);
    this.loadFaculties();
  }

  onPageIndexChange(nextPage: number): void {
    this.pageIndex.set(nextPage);
    this.loadFaculties();
  }

  onPageSizeChange(nextSize: number): void {
    this.pageSize.set(nextSize);
    this.pageIndex.set(1);
    this.loadFaculties();
  }

  openFacultyPrograms(faculty: IFaculty): void {
    void this.router.navigate([UrlConstant.ROUTE.MAIN.CATALOG_FACULTY_PROGRAMS(faculty.id)]);
  }

  loadFaculties(): void {
    this.loading.set(true);
    this.hasError.set(false);

    this.facultyService
      .getFaculties(this.pageIndex() - 1, this.pageSize(), this.searchQuery(), true)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: res => {
          const items = res.content ?? [];
          this.faculties.set(items);
          this.totalElements.set(res.totalElements ?? items.length);
          this.loading.set(false);
        },
        error: () => {
          this.faculties.set([]);
          this.totalElements.set(0);
          this.hasError.set(true);
          this.loading.set(false);
        },
      });
  }
}
