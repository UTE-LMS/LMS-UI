import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  OnInit,
  computed,
  inject,
  signal,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { PaginatedSelect } from '@builder/paginated-select.builder';
import { SYLLABUS_STATUS_DISPLAY } from '@constants/academic-display.constant';
import { SystemConstant } from '@constants/system.constant';
import { IPagedResults } from '@models/common/response-data.model';
import { ICourse } from '@models/course/course.model';
import { ISyllabus } from '@models/course/syllabus.model';
import { AuthService } from '@services/auth/auth.service';
import { buildReadError, toApiError } from '@services/common/api-error.util';
import { CourseService } from '@services/course/course.service';
import { SyllabusService } from '@services/course/syllabus.service';
import { TermService } from '@services/course/term.service';
import { DisplayChipComponent } from '@widget/display-chip/display-chip.component';
import { NzButtonModule } from 'ng-zorro-antd/button';
import { NzModalModule, NzModalService } from 'ng-zorro-antd/modal';
import { NzTableModule } from 'ng-zorro-antd/table';
import { ToastrService } from 'ngx-toastr';
import {
  catchError,
  debounceTime,
  distinctUntilChanged,
  Observable,
  of,
  Subject,
  switchMap,
} from 'rxjs';
import { ImportTemplateFormat } from '@services/common/import-file.util';
import { IImportFilePreview } from '@services/common/import-preview.util';
import { EmptyStateComponent } from '@widget/empty-state/empty-state.component';
import { ErrorStateComponent } from '@widget/error-state/error-state.component';
import { PageHeaderComponent } from '@widget/page-header/page-header.component';
import { PaginatedSelectComponent } from '@widget/paginated-select/paginated-select.component';
import { createSyllabusImportController } from '../syllabus-import-modal/syllabus-import.controller';
import { SyllabusImportModalComponent } from '../syllabus-import-modal/syllabus-import-modal.component';

@Component({
  selector: 'app-list-syllabi',
  templateUrl: './list-syllabi.component.html',
  styleUrl: './list-syllabi.component.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    FormsModule,
    RouterLink,
    NzTableModule,
    NzButtonModule,
    NzModalModule,
    DisplayChipComponent,
    EmptyStateComponent,
    ErrorStateComponent,
    PageHeaderComponent,
    PaginatedSelectComponent,
    SyllabusImportModalComponent,
  ],
})
export class ListSyllabiComponent implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly courseSvc = inject(CourseService);
  private readonly syllabusSvc = inject(SyllabusService);
  private readonly termSvc = inject(TermService);
  private readonly authSvc = inject(AuthService);
  private readonly alert = inject(ToastrService);
  private readonly modal = inject(NzModalService, { optional: true });
  private readonly destroyRef = inject(DestroyRef);

  private readonly searchCourseSubject$ = new Subject<string>();
  readonly isSearchingCourse = signal(false);
  readonly isLoadingMoreCourses = signal(false);

  readonly coursePageSize = 20;
  readonly coursePage = signal(0);
  readonly courseTotalPages = signal(1);
  readonly isCourseLastPage = signal(true);
  readonly currentCourseSearch = signal('');

  readonly userRoles = signal<string[]>([]);
  readonly currentUserId = signal<string>('');
  readonly pmFacultyId = signal<string | undefined>(undefined);
  readonly showAllCourses = signal(false);

  readonly allCourses = signal<ICourse[]>([]);
  readonly scopedCourses = computed(() => {
    const fid = this.pmFacultyId();
    return fid ? this.allCourses().filter(c => c.facultyId === fid) : [];
  });
  readonly selectedCourseId = signal<string>('');
  readonly syllabi = signal<ISyllabus[]>([]);
  readonly isLoadingSyllabi = signal(false);
  protected readonly syllabusStatusDisplay = SYLLABUS_STATUS_DISPLAY;
  readonly hasError = signal(false);
  protected readonly syllabiReadError = buildReadError('Không tải được danh sách đề cương học phần.');

  /** Controller cho Modal Import Đề cương 3 bước (giữ alias signal/method để spec hiện hữu chạy nguyên vẹn) */
  readonly importCtrl = createSyllabusImportController({
    syllabusSvc: this.syllabusSvc,
    termSvc: this.termSvc,
    alert: this.alert,
    getCourseId: () => this.selectedCourseId(),
    getCourseCode: () => this.selectedCourse()?.code ?? 'course',
    onImported: () => this.loadSyllabi(this.selectedCourseId()),
  });
  readonly termGroups = this.importCtrl.termGroups;
  readonly importAcademicYear = this.importCtrl.importAcademicYear;
  readonly isImportModalVisible = this.importCtrl.isImportModalVisible;
  readonly importStep = this.importCtrl.importStep;
  readonly importVersion = this.importCtrl.importVersion;
  readonly importEffectiveFromTermId = this.importCtrl.importEffectiveFromTermId;
  readonly selectedFile = this.importCtrl.selectedFile;
  readonly importPreview = this.importCtrl.importPreview;
  readonly isImporting = this.importCtrl.isImporting;
  readonly isConfirmingImport = this.importCtrl.isConfirmingImport;
  readonly createdSyllabusId = this.importCtrl.createdSyllabusId;
  readonly createdSyllabusVersion = this.importCtrl.createdSyllabusVersion;
  readonly createdSyllabusCloCodes = this.importCtrl.createdSyllabusCloCodes;
  readonly selectedChaptersFile = this.importCtrl.selectedChaptersFile;
  readonly chaptersPreview = this.importCtrl.chaptersPreview;
  readonly isImportingChapters = this.importCtrl.isImportingChapters;
  readonly chaptersImportResult = this.importCtrl.chaptersImportResult;
  readonly chaptersImportError = this.importCtrl.chaptersImportError;
  readonly chaptersFieldErrors = this.importCtrl.chaptersFieldErrors;
  readonly unknownPreviewCloCodes = this.importCtrl.unknownPreviewCloCodes;

  readonly isAdmin = computed(() => this.userRoles().includes(SystemConstant.ROLE.ADMIN));

  readonly isFacultyManager = computed(() => (
    this.userRoles().includes(SystemConstant.ROLE.DEAN)
    || this.userRoles().includes(SystemConstant.ROLE.VICE_DEAN)
  ));

  readonly isLecturer = computed(() => this.userRoles().includes(SystemConstant.ROLE.LECTURER));

  readonly filteredCourses = computed(() => {
    const fid = this.pmFacultyId();
    if (this.showAllCourses() || this.isAdmin() || !fid) {
      return this.allCourses();
    }
    return this.scopedCourses();
  });

  protected readonly courseSelectAdapter: PaginatedSelect<ICourse> = {
    items: this.filteredCourses,
    options: this.filteredCourses,
    loading: computed(() => this.isSearchingCourse() || this.isLoadingMoreCourses()),
    loadingMore: this.isLoadingMoreCourses,
    last: this.isCourseLastPage,
    totalElements: computed(() => this.filteredCourses().length),
    page: this.coursePage,
    search: this.currentCourseSearch,
    error: signal(false).asReadonly(),
    initialized: signal(true).asReadonly(),
    loadInitial: () => undefined,
    onOpenChange: () => undefined,
    onSearch: keyword => this.onSearchCourse(keyword),
    loadMore: () => this.onCourseScrollToBottom(),
    reload: () => undefined,
    syncSelected: () => undefined,
    pinItems: () => undefined,
    reset: () => undefined,
  };

  readonly selectedCourse = computed(() => {
    const id = this.selectedCourseId();
    if (!id) {
      return null;
    }
    return this.allCourses().find(c => c.id === id) ?? null;
  });

  /** Kiểm tra môn đang chọn có thuộc phạm vi Khoa phụ trách (ADMIN hoặc DEAN/VICE_DEAN cùng Khoa) */
  readonly isCourseInScope = computed(() => {
    const cid = this.selectedCourseId();
    if (!cid) {
      return false;
    }
    if (this.isAdmin()) {
      return true;
    }
    if (!this.isFacultyManager()) {
      return false;
    }
    const mgrFacId = this.pmFacultyId();
    const courseFacId = this.selectedCourse()?.facultyId;
    if (mgrFacId && courseFacId) {
      return mgrFacId === courseFacId;
    }
    return Boolean(mgrFacId);
  });

  /** Giảng viên được phân công biên soạn đề cương cho học phần đang chọn (Course.assignedLecturerIds). */
  readonly isAssignedLecturer = computed(() => {
    if (!this.isLecturer()) {
      return false;
    }
    const uid = this.currentUserId();
    const course = this.selectedCourse();
    return Boolean(uid && course?.assignedLecturerIds?.includes(uid));
  });

  /**
   * Quyền Import/re-import Đề cương: ADMIN, DEAN/VICE_DEAN cùng Khoa học phần, hoặc LECTURER được phân công.
   */
  readonly canEditCourseSyllabus = computed(() => {
    if (!this.selectedCourseId()) {
      return false;
    }
    return this.isAdmin() || this.isCourseInScope() || this.isAssignedLecturer();
  });

  readonly canImportSyllabus = computed(() => this.canEditCourseSyllabus());

  isActiveOrConfirmed(s: ISyllabus): boolean {
    return (s.status as string) === 'ACTIVE' || s.status === 'CONFIRMED';
  }

  /** Chỉ ADMIN và DEAN/VICE_DEAN cùng Khoa mới có quyền Khóa/Đổi trạng thái (ẩn với LECTURER). */
  canLockSyllabus(s: ISyllabus): boolean {
    if (!this.isAdmin() && !this.isFacultyManager()) {
      return false;
    }
    if (!this.isCourseInScope()) {
      return false;
    }
    return this.isActiveOrConfirmed(s);
  }

  confirmLockSyllabus(s: ISyllabus): void {
    if (!this.canLockSyllabus(s)) {
      return;
    }
    this.modal?.confirm({
      nzTitle: 'Khóa phiên bản đề cương học phần',
      nzContent: `Bạn có chắc chắn muốn khóa phiên bản đề cương [${s.version}]? Sau khi khóa, đề cương sẽ chuyển sang trạng thái Lưu trữ, ngăn chặn hoàn toàn việc nhập điểm và không thể chỉnh sửa.`,
      nzOkText: 'Khóa đề cương',
      nzOkDanger: true,
      nzOnOk: () => {
        this.syllabusSvc.lockSyllabus(s.id).subscribe({
          next: () => {
            this.alert.success(`Phiên bản đề cương [${s.version}] đã được khóa.`);
            this.loadSyllabi(this.selectedCourseId());
          },
          error: err => {
            const apiErr = toApiError(err);
            this.alert.error(apiErr?.message ?? 'Không thể khóa phiên bản đề cương');
          },
        });
      },
    });
  }

  ngOnInit(): void {
    this.userRoles.set(this.authSvc.getRoles());
    this.currentUserId.set(this.authSvc.getUserId?.() ?? '');
    this.pmFacultyId.set(this.authSvc.getFacultyId?.());

    const queryCourseId = this.route.snapshot.queryParamMap.get('courseId');

    this.searchCourseSubject$
      .pipe(
        debounceTime(300),
        distinctUntilChanged(),
        switchMap(keyword => {
          this.isSearchingCourse.set(true);
          this.currentCourseSearch.set(keyword);
          this.coursePage.set(0);
          return this.fetchCoursesPage(0, keyword).pipe(
            catchError(() => of({
              content: [],
              page: 0,
              size: this.coursePageSize,
              totalElements: 0,
              totalPages: 0,
              last: true,
            })),
          );
        }),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe({
        next: page => {
          const searchResults = page.content || [];
          const current = this.selectedCourse();
          const merged = [...searchResults];
          if (current && !merged.some(c => c.id === current.id)) {
            merged.unshift(current);
          }
          this.allCourses.set(merged);
          this.courseTotalPages.set(page.totalPages || 0);
          this.isCourseLastPage.set(page.last ?? (1 >= (page.totalPages || 1)));
          this.isSearchingCourse.set(false);
        },
        error: () => {
          this.isSearchingCourse.set(false);
        },
      });

    this.loadInitialCatalog(queryCourseId);
  }

  loadInitialCatalog(preferredCourseId: string | null): void {
    this.coursePage.set(0);
    this.currentCourseSearch.set('');
    this.fetchCoursesPage(0).subscribe({
      next: page => {
        const list = page.content || [];
        this.courseTotalPages.set(page.totalPages || 1);
        this.isCourseLastPage.set(page.last ?? (1 >= (page.totalPages || 1)));
        if (preferredCourseId) {
          const found = list.find(c => c.id === preferredCourseId);
          if (found) {
            if (this.isOutsideFaculty(found)) {
              this.showAllCourses.set(true);
            }
            this.allCourses.set(list);
            this.selectDefaultCourse(preferredCourseId);
            return;
          }
          this.courseSvc.getCourseById(preferredCourseId).subscribe({
            next: preferredCourse => {
              if (this.isOutsideFaculty(preferredCourse)) {
                this.showAllCourses.set(true);
                this.allCourses.set([preferredCourse, ...list]);
                this.onCourseChange(preferredCourseId);
                this.fetchCoursesPage(0).subscribe({
                  next: fullPage => {
                    const fullList = fullPage.content || [];
                    const merged = fullList.some(c => c.id === preferredCourse.id)
                      ? fullList
                      : [preferredCourse, ...fullList];
                    this.allCourses.set(merged);
                    this.courseTotalPages.set(fullPage.totalPages || 1);
                    this.isCourseLastPage.set(fullPage.last ?? (1 >= (fullPage.totalPages || 1)));
                  },
                  error: () => undefined,
                });
                return;
              }
              this.allCourses.set([preferredCourse, ...list]);
              this.onCourseChange(preferredCourseId);
            },
            error: () => {
              this.allCourses.set(list);
              this.selectDefaultCourse(preferredCourseId);
            },
          });
        } else {
          this.allCourses.set(list);
          this.selectDefaultCourse(preferredCourseId);
        }
      },
      error: () => {
        this.hasError.set(true);
      },
    });
  }

  private activeFacultyFilter(): string | undefined {
    if (this.showAllCourses() || this.isAdmin() || !this.isFacultyManager()) {
      return undefined;
    }
    return this.pmFacultyId();
  }

  private isOutsideFaculty(course: ICourse | null | undefined): boolean {
    const fid = this.pmFacultyId();
    return Boolean(!this.isAdmin() && fid && course?.facultyId && course.facultyId !== fid);
  }

  private fetchCoursesPage(page: number, search?: string): Observable<IPagedResults<ICourse>> {
    const facultyId = this.activeFacultyFilter();
    if (facultyId) {
      return this.courseSvc.getCourses(page, this.coursePageSize, search, facultyId);
    }
    return search !== undefined
      ? this.courseSvc.getCourses(page, this.coursePageSize, search)
      : this.courseSvc.getCourses(page, this.coursePageSize);
  }

  private selectDefaultCourse(preferredCourseId: string | null): void {
    if (this.selectedCourseId()) {
      return;
    }
    if (preferredCourseId) {
      this.onCourseChange(preferredCourseId);
      return;
    }
    const scoped = this.scopedCourses();
    if (!this.showAllCourses() && scoped.length > 0) {
      this.onCourseChange(scoped[0].id);
      return;
    }
    const candidates = this.filteredCourses();
    const initialId = candidates[0]?.id ?? this.allCourses()[0]?.id ?? '';
    if (initialId) {
      this.onCourseChange(initialId);
    }
  }

  onSearchCourse(keyword: string): void {
    this.searchCourseSubject$.next(keyword);
  }

  onCourseChange(courseId: string): void {
    this.selectedCourseId.set(courseId);
    if (!courseId) {
      this.syllabi.set([]);
      return;
    }
    this.loadSyllabi(courseId);
  }

  loadSyllabi(courseId = this.selectedCourseId()): void {
    if (!courseId) {
      return;
    }
    this.isLoadingSyllabi.set(true);
    this.hasError.set(false);
    this.syllabusSvc.getSyllabiByCourse(courseId).subscribe({
      next: list => {
        this.isLoadingSyllabi.set(false);
        const safeList = list || [];
        this.syllabi.set(safeList);
      },
      error: () => {
        this.isLoadingSyllabi.set(false);
        this.hasError.set(true);
      },
    });
  }

  toggleShowAllCourses(): void {
    const nextVal = !this.showAllCourses();
    this.showAllCourses.set(nextVal);

    this.coursePage.set(0);
    this.currentCourseSearch.set('');
    const current = this.selectedCourse();
    this.fetchCoursesPage(0).subscribe({
      next: page => {
        const list = page.content || [];
        const merged = nextVal && current && !list.some(c => c.id === current.id)
          ? [current, ...list]
          : list;
        this.allCourses.set(merged);
        this.courseTotalPages.set(page.totalPages || 1);
        this.isCourseLastPage.set(page.last ?? (1 >= (page.totalPages || 1)));

        if (!nextVal) {
          const scoped = this.scopedCourses();
          if (scoped.length > 0 && !this.isCourseInScope()) {
            this.onCourseChange(scoped[0].id);
          }
        }
      },
      error: () => undefined,
    });
  }

  onCourseScrollToBottom(): void {
    if (
      this.isLoadingMoreCourses()
      || this.isSearchingCourse()
      || this.isCourseLastPage()
      || this.coursePage() + 1 >= this.courseTotalPages()
    ) {
      return;
    }

    const nextPage = this.coursePage() + 1;
    this.isLoadingMoreCourses.set(true);

    this.fetchCoursesPage(nextPage, this.currentCourseSearch())
      .pipe(
        catchError(() => of({
          content: [],
          page: nextPage,
          size: this.coursePageSize,
          totalElements: 0,
          totalPages: this.courseTotalPages(),
          last: true,
        })),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe({
        next: page => {
          const newItems = page.content || [];
          if (newItems.length > 0) {
            const currentCourses = this.allCourses();
            const existingIds = new Set(currentCourses.map(c => c.id));
            const distinctNew = newItems.filter(c => !existingIds.has(c.id));
            this.allCourses.set([...currentCourses, ...distinctNew]);
          }
          this.coursePage.set(nextPage);
          this.courseTotalPages.set(page.totalPages || this.courseTotalPages());
          this.isCourseLastPage.set(page.last ?? (nextPage + 1 >= (page.totalPages || 1)));
          this.isLoadingMoreCourses.set(false);
        },
        error: () => {
          this.isLoadingMoreCourses.set(false);
        },
      });
  }

  /** Nhãn học phần trong ô chọn: chỉ ghi "(n TC)" khi đã có số tín chỉ (API trả null nếu chưa khai). */
  courseLabel(course: ICourse): string {
    const credits = course.credits ?? undefined;
    return `${course.code} — ${course.name}${credits === undefined ? '' : ` (${credits} TC)`}`;
  }

  openImportModal(): void {
    this.importCtrl.openImportModal();
  }

  onImportTermChange(termId: string | null): void {
    this.importCtrl.onImportTermChange(termId);
  }

  onImportTermSelectionChange(sel: { academicYear: string | null; termId: string | null; termIds: string[]; }): void {
    this.importCtrl.onImportTermSelectionChange(sel);
  }

  closeImportModal(): void {
    this.importCtrl.closeImportModal();
  }

  downloadCsvTemplate(format: ImportTemplateFormat = 'csv'): void {
    this.importCtrl.downloadCsvTemplate(format);
  }

  onFileSelected(event: Event): void {
    this.importCtrl.onFileSelected(event);
  }

  onSyllabusFilePicked(file: File): void {
    this.importCtrl.onSyllabusFilePicked(file);
  }

  onSyllabusFileCleared(): void {
    this.importCtrl.onSyllabusFileCleared();
  }

  previewImportStep(): void {
    this.importCtrl.previewImportStep();
  }

  runImportStep(): void {
    this.importCtrl.previewImportStep();
  }

  confirmImportStep(): void {
    this.importCtrl.confirmImportStep();
  }

  downloadChaptersImportTemplate(format: ImportTemplateFormat = 'csv'): void {
    this.importCtrl.downloadChaptersImportTemplate(format);
  }

  onChaptersFileSelected(event: Event): void {
    this.importCtrl.onChaptersFileSelected(event);
  }

  onChaptersFilePicked(file: File): void {
    this.importCtrl.onChaptersFilePicked(file);
  }

  onChaptersValidationError(err: string | null): void {
    this.importCtrl.onChaptersValidationError(err);
  }

  resetChaptersFile(): void {
    this.importCtrl.resetChaptersFile();
  }

  onChaptersPreviewLoaded(preview: IImportFilePreview | null): void {
    this.importCtrl.onChaptersPreviewLoaded(preview);
  }

  submitChaptersImport(): void {
    this.importCtrl.submitChaptersImport();
  }
}
