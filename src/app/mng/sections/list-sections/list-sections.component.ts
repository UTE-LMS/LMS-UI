import { ChangeDetectionStrategy, Component, computed, DestroyRef, inject, OnInit, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { createPaginatedSelect } from '@builder/paginated-select.builder';
import {
  SECTION_STATUS_DISPLAY, SYLLABUS_STATUS_DISPLAY,
} from '@constants/academic-display.constant';
import { SystemConstant } from '@constants/system.constant';
import { UrlConstant } from '@constants/url.constant';
import { IUserError } from '@models/common/user-error.model';
import { ICourse } from '@models/course/course.model';
import { ISection } from '@models/course/section.model';
import { IAcademicYearGroup, ITerm } from '@models/course/term.model';
import { IUser } from '@models/user/user.model';
import { AuthService } from '@services/auth/auth.service';
import { toUserError } from '@services/common/api-error.util';
import { CourseService } from '@services/course/course.service';
import { EnrollmentService } from '@services/course/enrollment.service';
import { SectionService } from '@services/course/section.service';
import { ImportTemplateFormat } from '@services/common/import-file.util';
import {
  AcademicYearTermSelectComponent,
  IAcademicYearTermSelection,
} from '@widget/academic-year-term-select/academic-year-term-select.component';
import { CsvImportModalComponent } from '@widget/csv-import-modal/csv-import-modal.component';
import { DisplayChipComponent } from '@widget/display-chip/display-chip.component';
import { EmptyStateComponent } from '@widget/empty-state/empty-state.component';
import { ErrorStateComponent } from '@widget/error-state/error-state.component';
import { PageHeaderComponent } from '@widget/page-header/page-header.component';
import { TablePaginateComponent } from '@widget/paginate/paginate.component';
import { Paginate } from '@widget/paginate/paginate.model';
import { PaginatedSelectComponent } from '@widget/paginated-select/paginated-select.component';
import { SearchInputComponent } from '@widget/search-input/search-input.component';
import { TestDataFlagComponent } from '@widget/test-data-flag/test-data-flag.component';
import { NzButtonModule } from 'ng-zorro-antd/button';
import { NzRadioModule } from 'ng-zorro-antd/radio';
import { NzSelectModule } from 'ng-zorro-antd/select';
import { NzTableModule } from 'ng-zorro-antd/table';
import { catchError, debounceTime, distinctUntilChanged, EMPTY, map, of, Subject } from 'rxjs';
import { SectionModalComponent } from '../section-modal/section-modal.component';
import { displayEnrolledCount, sectionLecturersText } from '../sections.util';

/**
 * Danh sách lớp học phần (F05a US-19, ADR 0018).
 * - Giảng viên thuần chỉ thấy lớp mình phụ trách (do API lọc).
 * - ADMIN, DEAN, VICE_DEAN (kể cả kiêm LECTURER hoặc từng dạy lớp cũ) có thể lọc theo Năm học -> Học kỳ,
 *   lọc theo giảng viên (`lecturerIds`) hoặc bấm nhanh "Lớp tôi phụ trách".
 */
@Component({
  selector: 'app-list-sections',
  templateUrl: './list-sections.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    FormsModule, RouterLink, NzTableModule, NzButtonModule, NzRadioModule, NzSelectModule,
    AcademicYearTermSelectComponent, CsvImportModalComponent, DisplayChipComponent, EmptyStateComponent,
    ErrorStateComponent, PageHeaderComponent, PaginatedSelectComponent, SearchInputComponent,
    TablePaginateComponent, TestDataFlagComponent, SectionModalComponent,
  ],
})
export class ListSectionsComponent implements OnInit {
  private readonly destroyRef = inject(DestroyRef);
  private readonly sectionSvc = inject(SectionService);
  private readonly enrollmentSvc = inject(EnrollmentService);
  private readonly courseSvc = inject(CourseService);
  private readonly authSvc = inject(AuthService);

  protected readonly urlConst = UrlConstant.ROUTE.MANAGEMENT;
  protected readonly sectionStatusDisplay = SECTION_STATUS_DISPLAY;
  protected readonly syllabusStatusDisplay = SYLLABUS_STATUS_DISPLAY;
  protected readonly formatCourseLabel = (c: ICourse): string => `${c.code} · ${c.name}`;

  readonly roles = signal<string[]>([]);
  readonly currentUserId = signal('');
  readonly currentUserName = signal('');
  readonly lecturers = signal<IUser[]>([]);
  readonly sections = signal<ISection[]>([]);

  readonly groupedTerms = signal<IAcademicYearGroup[]>([]);
  readonly loadedTerms = computed<ITerm[]>(() => this.groupedTerms().flatMap(g => g.terms));
  readonly academicYearFilter = signal<string | null>(null);
  readonly termFilter = signal<string | null>(null);
  readonly courseFilter = signal<string | null>(null);
  readonly selectedLecturerIds = signal<string[]>([]);
  readonly onlyMySections = signal(false);
  readonly codeSearch = signal('');
  readonly page = signal(0);
  readonly size = signal(20);
  readonly totalElements = signal(0);
  readonly pageConfig = computed(() => {
    const total = this.totalElements();
    const limit = this.size();
    return new Paginate<ISection>(
      this.page() + 1,
      Math.max(1, Math.ceil(total / limit)),
      total,
      limit,
      this.sections(),
    );
  });

  readonly courseSelect = createPaginatedSelect<ICourse>({
    fetchPage: ({ page, size, search }) => {
      const facultyId = this.authSvc.getScopedFacultyId?.();
      return facultyId
        ? this.courseSvc.getCourses(page, size, search, facultyId)
        : this.courseSvc.getCourses(page, size, search);
    },
    getId: c => c.id,
    fetchById: id => (this.courseSvc.getCourseById ? this.courseSvc.getCourseById(id) : EMPTY),
  });

  private readonly searchSubject$ = new Subject<string>();

  readonly isLoading = signal(false);
  readonly loadError = signal<IUserError | null>(null);
  readonly isModalVisible = signal(false);
  readonly isSectionImportVisible = signal(false);
  readonly isBulkEnrollmentImportVisible = signal(false);

  readonly isAdmin = computed(() => this.roles().includes(SystemConstant.ROLE.ADMIN));

  /** Chỉ để ẩn nút: ADMIN, DEAN hoặc VICE_DEAN mở lớp; backend kiểm tra lại đúng phạm vi Khoa (ADR 0017). */
  readonly isFacultyManager = computed(() => {
    const roles = this.roles();
    return roles.includes(SystemConstant.ROLE.DEAN) || roles.includes(SystemConstant.ROLE.VICE_DEAN);
  });

  readonly canCreate = computed(() => this.isAdmin() || this.isFacultyManager());

  /** Chỉ ADMIN, DEAN, VICE_DEAN mới thấy bộ lọc giảng viên và nút "Lớp tôi phụ trách". */
  readonly canFilterByLecturer = computed(() => this.isAdmin() || this.isFacultyManager());

  readonly canBulkImportEnrollments = computed(() => {
    const roles = this.roles();
    return this.isAdmin()
      || this.isFacultyManager()
      || roles.includes(SystemConstant.ROLE.LECTURER);
  });

  readonly isFacultyManagerOnly = computed(() => this.isFacultyManager() && !this.isAdmin());

  readonly sectionImportGuideText = computed(() => {
    const base = 'Các cột: code, courseCode, syllabusVersion, termCode, lecturerUsernames (nhiều giảng viên ngăn cách bằng dấu ;).';
    return this.isFacultyManagerOnly()
      ? `${base} Lưu ý: Trưởng khoa / Phó trưởng khoa chỉ được import lớp cho các học phần thuộc khoa của mình.`
      : base;
  });

  readonly bulkEnrollmentGuideText
    = 'Các cột: sectionCode, studentCode, cohort. Sinh viên phải đã được ADMIN import vào hệ thống và đang ở trạng thái ACTIVE (Đang học); các dòng có studentCode chưa tồn tại hoặc ở trạng thái SUSPENDED / GRADUATED / DROPPED_OUT sẽ bị báo lỗi và không được ghi danh.';

  readonly downloadSectionTemplateFn = (format: ImportTemplateFormat) => this.sectionSvc.downloadImportTemplate(format);
  readonly importSectionsFn = (file: File) => this.sectionSvc.importSections(file);
  readonly downloadBulkEnrollmentTemplateFn = (format: ImportTemplateFormat) => this.enrollmentSvc.downloadBulkImportTemplate(format);
  readonly importBulkEnrollmentsFn = (file: File) => this.enrollmentSvc.importEnrollmentsBulk(file);

  /** Giảng viên chọn được khi mở lớp: người dùng LECTURER đang ACTIVE. */
  readonly lecturerOptions = computed(() => this.lecturers().filter(user => user.status === 'ACTIVE' && user.roles.includes(SystemConstant.ROLE.LECTURER)));

  readonly lecturerListAvailable = signal(false);

  readonly emptyDescription = computed<string | null>(() => {
    if (this.onlyMySections()) {
      return 'Bạn chưa được phân công phụ trách lớp học phần nào khớp bộ lọc.';
    }
    return this.canCreate() ? null : 'Bạn chỉ thấy các lớp mình phụ trách hoặc quản lý.';
  });

  ngOnInit(): void {
    this.roles.set(this.authSvc.getRoles());
    this.currentUserId.set(this.authSvc.getUserId());
    this.currentUserName.set(this.authSvc.getNameOfLogin?.() ?? '');

    this.searchSubject$
      .pipe(
        map(q => q.trim()),
        debounceTime(300),
        distinctUntilChanged(),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe(() => {
        this.page.set(0);
        this.loadSections();
      });

    this.loadCatalogs();
    this.loadSections();
  }

  loadCatalogs(): void {
    if (this.canCreate() && typeof this.sectionSvc.getLecturers === 'function') {
      this.sectionSvc.getLecturers().pipe(catchError(() => of(null))).subscribe(list => {
        this.lecturers.set(list ?? []);
        this.lecturerListAvailable.set(list !== null);
      });
    }
  }

  loadSections(): void {
    this.isLoading.set(true);
    this.loadError.set(null);

    const effectiveTermId = this.termFilter() ?? undefined;
    const effectiveAcademicYear = effectiveTermId ? undefined : (this.academicYearFilter() ?? undefined);
    const effectiveLecturerIds = this.resolveLecturerIdsFilter();

    const request$ = effectiveAcademicYear || effectiveLecturerIds
      ? this.sectionSvc.getSections(
        effectiveTermId,
        this.courseFilter() ?? undefined,
        this.codeSearch().trim() || undefined,
        this.page(),
        this.size(),
        undefined,
        effectiveAcademicYear,
        effectiveLecturerIds,
      )
      : this.sectionSvc.getSections(
        effectiveTermId,
        this.courseFilter() ?? undefined,
        this.codeSearch().trim() || undefined,
        this.page(),
        this.size(),
      );

    request$.subscribe({
      next: res => {
        const list = res.content ?? [];
        this.sections.set(list);
        this.totalElements.set(res.totalElements ?? list.length);
        this.page.set(res.page ?? this.page());
        this.size.set(res.size ?? this.size());
        this.isLoading.set(false);
      },
      error: err => {
        this.isLoading.set(false);
        this.loadError.set(toUserError(err));
      },
    });
  }

  private resolveLecturerIdsFilter(): string[] | undefined {
    // Giảng viên thuần không bao giờ gửi lecturerIds (backend tự khóa theo principal và chặn 403 nếu truyền ID khác).
    if (!this.canFilterByLecturer()) {
      return undefined;
    }
    if (this.onlyMySections()) {
      const uid = this.currentUserId().trim();
      return uid ? [uid] : undefined;
    }
    const chosen = this.selectedLecturerIds().map(id => id.trim()).filter(Boolean);
    return chosen.length > 0 ? chosen : undefined;
  }

  onTermSelectionChange(sel: IAcademicYearTermSelection): void {
    this.academicYearFilter.set(sel.academicYear);
    this.termFilter.set(sel.termId);
    this.page.set(0);
    this.loadSections();
  }

  onAcademicYearFilterChange(academicYear: string | null): void {
    this.academicYearFilter.set(academicYear);
    this.termFilter.set(null);
    this.page.set(0);
    this.loadSections();
  }

  onTermFilterChange(termId: string | null): void {
    this.termFilter.set(termId);
    this.page.set(0);
    this.loadSections();
  }

  onCourseFilterChange(courseId: string | null): void {
    this.courseFilter.set(courseId);
    this.courseSelect.syncSelected(courseId);
    this.page.set(0);
    this.loadSections();
  }

  onOnlyMySectionsChange(onlyMine: boolean): void {
    this.onlyMySections.set(Boolean(onlyMine));
    this.page.set(0);
    this.loadSections();
  }

  onLecturerFilterChange(lecturerIds: string[]): void {
    this.selectedLecturerIds.set(lecturerIds ?? []);
    this.page.set(0);
    this.loadSections();
  }

  onCodeSearchChange(keyword: string): void {
    this.codeSearch.set(keyword);
    this.searchSubject$.next(keyword);
  }

  onPageIndexChange(page1Indexed: number): void {
    this.page.set(Math.max(0, page1Indexed - 1));
    this.loadSections();
  }

  onPageSizeChange(newSize: number): void {
    this.size.set(newSize);
    this.page.set(0);
    this.loadSections();
  }

  onPaginateChange(cfg: Paginate<ISection>): void {
    if (cfg.limit !== this.size()) {
      this.onPageSizeChange(cfg.limit);
      return;
    }
    this.onPageIndexChange(cfg.currentPage);
  }

  enrolledText(section: ISection): string {
    return displayEnrolledCount(section.enrolledCount);
  }

  lecturersText(section: ISection): string {
    return sectionLecturersText(section, this.currentUserId(), this.currentUserName());
  }

  onSaved(): void {
    this.loadSections();
  }
}
