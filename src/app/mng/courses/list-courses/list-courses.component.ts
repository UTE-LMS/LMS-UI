import { ChangeDetectionStrategy, Component, DestroyRef, OnInit, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { createListManagerNoFilter } from '@builder/list-mng-no-filter.builder';
import { TERM_STATUS_DISPLAY } from '@constants/academic-display.constant';
import { SystemConstant } from '@constants/system.constant';
import { ICourse } from '@models/course/course.model';
import { IAcademicYearGroup, ITerm, TermStatus } from '@models/course/term.model';
import { IUser } from '@models/user/user.model';
import { AuthService } from '@services/auth/auth.service';
import { buildReadError, toApiError } from '@services/common/api-error.util';
import { CourseService } from '@services/course/course.service';
import { SectionService } from '@services/course/section.service';
import { TermService } from '@services/course/term.service';
import { AuditReasonModalComponent } from '@widget/audit-reason-modal/audit-reason-modal.component';
import { DisplayChipComponent } from '@widget/display-chip/display-chip.component';
import { EmptyStateComponent } from '@widget/empty-state/empty-state.component';
import { ErrorStateComponent } from '@widget/error-state/error-state.component';
import { PageHeaderComponent } from '@widget/page-header/page-header.component';
import { TablePaginateComponent } from '@widget/paginate/paginate.component';
import { SearchInputComponent } from '@widget/search-input/search-input.component';
import { resolveStatusDisplay } from '@widget/status-chip/status-display.util';
import { NzButtonModule } from 'ng-zorro-antd/button';
import { NzInputModule } from 'ng-zorro-antd/input';
import { NzModalModule, NzModalService } from 'ng-zorro-antd/modal';
import { NzSelectModule } from 'ng-zorro-antd/select';
import { NzSpinModule } from 'ng-zorro-antd/spin';
import { NzTableModule } from 'ng-zorro-antd/table';
import { ToastrService } from 'ngx-toastr';
import { catchError, debounceTime, distinctUntilChanged, map, of, Subject } from 'rxjs';
import { CourseImportModalComponent } from '../course-import-modal/course-import-modal.component';
import { CourseModalComponent } from '../course-modal/course-modal.component';
import { TermModalComponent } from '../term-modal/term-modal.component';

@Component({
  selector: 'app-list-courses',
  templateUrl: './list-courses.component.html',
  styleUrl: './list-courses.component.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    FormsModule,
    RouterLink,
    NzTableModule,
    NzButtonModule,
    NzInputModule,
    NzModalModule,
    NzSelectModule,
    NzSpinModule,
    AuditReasonModalComponent,
    EmptyStateComponent,
    ErrorStateComponent,
    PageHeaderComponent,
    SearchInputComponent,
    TablePaginateComponent,
    DisplayChipComponent,
    CourseModalComponent,
    CourseImportModalComponent,
    TermModalComponent,
  ],
})
export class ListCoursesComponent implements OnInit {
  private readonly destroyRef = inject(DestroyRef);
  private readonly courseSvc = inject(CourseService);
  private readonly sectionSvc = inject(SectionService, { optional: true });
  private readonly termSvc = inject(TermService);
  private readonly authSvc = inject(AuthService);
  private readonly alert = inject(ToastrService);
  private readonly nzModal = inject(NzModalService);
  private readonly route = inject(ActivatedRoute);

  readonly activeTab = signal<'COURSES' | 'TERMS'>('COURSES');
  protected readonly termChip = (status: TermStatus) => resolveStatusDisplay(TERM_STATUS_DISPLAY, status).display;
  readonly userRoles = signal<string[]>([]);
  readonly userFacultyId = signal<string | undefined>(undefined);

  /** Quản trị viên cấp trường */
  readonly isAdmin = computed(() => this.userRoles().includes(SystemConstant.ROLE.ADMIN));

  /** Quản lý cấp Khoa (Trưởng khoa / Phó trưởng khoa) */
  readonly isFacultyManager = computed(() => (
    this.userRoles().includes(SystemConstant.ROLE.DEAN)
    || this.userRoles().includes(SystemConstant.ROLE.VICE_DEAN)
  ));

  /** ADMIN hoặc Trưởng khoa / Phó trưởng khoa được thêm/sửa học phần thuộc phạm vi quản lý */
  readonly canManageCourses = computed(() => this.isAdmin() || this.isFacultyManager());

  /** Chỉ ADMIN được quản lý học kỳ */
  readonly canManageTerms = computed(() => this.isAdmin());

  /**
   * Chỉ hiện học phần thuộc khoa quản lý của người dùng (nút bật/tắt).
   * Backend GET /api/v1/courses không tự giới hạn theo khoa (chỉ lọc khi có tham số
   * facultyId), nên nút này điều khiển đúng cả với ADMIN lẫn DEAN/VICE_DEAN:
   * bật = gửi facultyId của chính người dùng, tắt = không gửi (toàn trường).
   * Giá trị facultyId thật lấy từ JWT qua AuthService.getFacultyId(), không suy diễn phía UI.
   */
  readonly onlyMyFaculty = signal(false);

  /** Có khoa quản lý để lọc hay không (phụ thuộc token người dùng). */
  readonly hasManagedFaculty = computed(() => Boolean(this.userFacultyId() ?? this.authSvc.getFacultyId?.()));

  /** Quản lý phân trang danh mục Học phần cấp trường / theo Khoa khi bật nút "Chỉ khoa của tôi" */
  readonly manager = createListManagerNoFilter<ICourse>(
    (page, size, search) => {
      const ownFacultyId = this.authSvc.getFacultyId?.();
      const facultyId = this.onlyMyFaculty() ? ownFacultyId : undefined;
      return facultyId
        ? this.courseSvc.getCourses(page - 1, size, search, facultyId)
        : this.courseSvc.getCourses(page - 1, size, search);
    },
  );

  toggleOnlyMyFaculty(next: boolean): void {
    this.onlyMyFaculty.set(next);
    this.manager.triggerReload();
  }

  /** Trạng thái Modal Học phần */
  readonly isCourseModalVisible = signal(false);
  readonly editingCourse = signal<ICourse | null>(null);
  readonly isImportModalVisible = signal(false);

  /** Modal Chỉ định giảng viên biên soạn đề cương (ADR 0017) */
  readonly isAssignLecturersModalVisible = signal(false);
  readonly assigningCourse = signal<ICourse | null>(null);
  readonly availableLecturers = signal<IUser[]>([]);
  readonly isLoadingLecturers = signal(false);
  readonly selectedSyllabusLecturerIds = signal<string[]>([]);
  readonly isSavingLecturers = signal(false);

  /** Danh sách Học kỳ nhóm theo Năm học (F05a US-18, ADR 0018) */
  readonly academicYearGroups = signal<IAcademicYearGroup[]>([]);
  readonly collapsedYears = signal<ReadonlySet<string>>(new Set());
  readonly totalTermCount = computed(() => {
    return this.academicYearGroups().reduce((sum, group) => sum + (group.terms?.length ?? 0), 0);
  });
  readonly termSearch = signal('');
  readonly termStatusFilter = signal<TermStatus | null>(null);
  readonly isTermsLoading = signal(false);
  readonly hasTermsError = signal(false);
  protected readonly coursesReadError = computed(() => buildReadError('Không tải được danh mục học phần.', {
    kind: this.manager.loadError()?.kind ?? 'SERVER',
    retryable: true,
    correlationId: this.manager.loadError()?.correlationId ?? null,
  }));
  protected readonly termsReadError = buildReadError('Không tải được danh sách học kỳ.');
  readonly isTermModalVisible = signal(false);
  private readonly termSearchSubject$ = new Subject<string>();

  /** Modal nhập lý do mở lại học kỳ SCORE_LOCKED -> OPEN (US-18/AC-3) */
  readonly isReopenModalVisible = signal(false);
  readonly reopeningTerm = signal<ITerm | null>(null);
  readonly reopenReason = signal('');
  readonly isReopening = signal(false);

  ngOnInit(): void {
    // F05a: màn Lớp học phần liên kết thẳng tới tab Học kỳ bằng ?tab=terms
    if (this.route.snapshot.queryParamMap.get('tab') === 'terms') {
      this.activeTab.set('TERMS');
    }
    this.userRoles.set(this.authSvc.getRoles());
    this.userFacultyId.set(this.authSvc.getFacultyId?.());

    this.termSearchSubject$
      .pipe(
        map(q => q.trim()),
        debounceTime(300),
        distinctUntilChanged(),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe(() => {
        this.loadTerms();
      });

    this.loadTerms();
  }

  switchTab(tab: 'COURSES' | 'TERMS'): void {
    this.activeTab.set(tab);
  }

  clearSearch(): void {
    this.manager.searchValue.set('');
    this.manager.applySearch(true);
  }

  // ========== HỌC PHẦN (COURSES) ==========

  openCreateCourseModal(): void {
    this.editingCourse.set(null);
    this.isCourseModalVisible.set(true);
  }

  openImportCourseModal(): void {
    this.isImportModalVisible.set(true);
  }

  onCoursesImported(): void {
    this.manager.triggerReload();
  }

  openEditCourseModal(course: ICourse): void {
    this.editingCourse.set(course);
    this.isCourseModalVisible.set(true);
  }

  canManageCourse(course: ICourse): boolean {
    if (this.isAdmin()) {
      return true;
    }
    if (!this.isFacultyManager()) {
      return false;
    }
    const fid = this.userFacultyId() ?? this.authSvc.getFacultyId?.();
    return Boolean(fid && (!course.facultyId || course.facultyId === fid));
  }

  openAssignLecturersModal(course: ICourse): void {
    if (!this.canManageCourse(course)) {
      return;
    }
    this.assigningCourse.set(course);
    this.selectedSyllabusLecturerIds.set([...(course.assignedLecturerIds ?? [])]);
    this.isAssignLecturersModalVisible.set(true);

    if (this.sectionSvc && typeof this.sectionSvc.getLecturers === 'function') {
      this.isLoadingLecturers.set(true);
      this.sectionSvc.getLecturers().pipe(
        catchError(() => of([] as IUser[])),
      ).subscribe(list => {
        const activeLecturers = (list ?? []).filter(
          u => u.status === 'ACTIVE' && u.roles?.includes(SystemConstant.ROLE.LECTURER),
        );
        this.availableLecturers.set(activeLecturers);
        this.isLoadingLecturers.set(false);
      });
    }
  }

  closeAssignLecturersModal(): void {
    if (this.isSavingLecturers()) {
      return;
    }
    this.isAssignLecturersModalVisible.set(false);
    this.assigningCourse.set(null);
  }

  submitSyllabusLecturers(): void {
    const course = this.assigningCourse();
    if (!course || !this.canManageCourse(course) || this.isSavingLecturers()) {
      return;
    }
    this.isSavingLecturers.set(true);
    this.courseSvc.updateSyllabusLecturers(course.id, this.selectedSyllabusLecturerIds()).subscribe({
      next: () => {
        this.isSavingLecturers.set(false);
        this.isAssignLecturersModalVisible.set(false);
        this.assigningCourse.set(null);
        this.alert.success(`Đã cập nhật giảng viên biên soạn đề cương cho ${course.code}`);
        this.manager.triggerReload();
      },
      error: err => {
        this.isSavingLecturers.set(false);
        const apiErr = toApiError(err);
        this.alert.error(apiErr?.message ?? 'Không thể cập nhật phân công giảng viên soạn đề cương');
      },
    });
  }

  onCourseSaved(): void {
    this.manager.triggerReload();
  }

  confirmDeleteCourse(course: ICourse): void {
    this.nzModal.confirm({
      nzTitle: `Xóa học phần ${course.code}?`,
      nzContent: `Bạn có chắc chắn muốn xóa học phần "${course.name}" khỏi kho học phần cấp trường? Học phần đã gán vào CTĐT hoặc đã có đề cương sẽ không thể xóa.`,
      nzOkText: 'Xóa học phần',
      nzOkDanger: true,
      nzCancelText: 'Hủy',
      nzOnOk: () => {
        this.courseSvc.deleteCourse(course.id).subscribe({
          next: () => {
            this.alert.success(`Đã xóa học phần ${course.code}`);
            this.manager.triggerReload();
          },
          error: err => {
            const apiErr = toApiError(err);
            this.alert.error(apiErr?.message ?? 'Không thể xóa học phần đã có dữ liệu tham chiếu');
          },
        });
      },
    });
  }

  // ========== HỌC KỲ THEO NĂM HỌC (TERMS - F05a US-18, ADR 0018) ==========

  loadTerms(): void {
    this.isTermsLoading.set(true);
    this.hasTermsError.set(false);
    this.termSvc.getGroupedTerms(
      this.termSearch().trim() || undefined,
      this.termStatusFilter() ?? undefined,
    ).subscribe({
      next: groups => {
        this.isTermsLoading.set(false);
        this.academicYearGroups.set(groups ?? []);
      },
      error: () => {
        this.isTermsLoading.set(false);
        this.hasTermsError.set(true);
      },
    });
  }

  onTermSearchChange(keyword: string): void {
    this.termSearch.set(keyword);
    this.termSearchSubject$.next(keyword);
  }

  onTermStatusFilterChange(status: TermStatus | null): void {
    this.termStatusFilter.set(status);
    this.loadTerms();
  }

  isYearCollapsed(academicYear: string): boolean {
    return this.collapsedYears().has(academicYear);
  }

  toggleYearGroup(academicYear: string): void {
    this.collapsedYears.update(current => {
      const next = new Set(current);
      if (next.has(academicYear)) {
        next.delete(academicYear);
      } else {
        next.add(academicYear);
      }
      return next;
    });
  }

  openCreateTermModal(): void {
    this.isTermModalVisible.set(true);
  }

  changeTermStatus(term: ITerm, nextStatus: TermStatus): void {
    if (term.status === 'SCORE_LOCKED' && nextStatus === 'OPEN') {
      this.reopeningTerm.set(term);
      this.reopenReason.set('');
      this.isReopenModalVisible.set(true);
      return;
    }

    this.termSvc.updateTermStatus(term.id, { status: nextStatus }).subscribe({
      next: () => {
        this.alert.success(`Đã cập nhật trạng thái học kỳ ${term.code}`);
        this.loadTerms();
      },
      error: err => {
        const apiErr = toApiError(err);
        this.alert.error(apiErr?.message ?? 'Không thể đổi trạng thái học kỳ');
      },
    });
  }

  submitReopenTerm(): void {
    const term = this.reopeningTerm();
    const reason = this.reopenReason().trim();
    if (!term) {
      return;
    }
    if (!reason) {
      this.alert.error('Vui lòng nhập lý do giải trình khi mở lại sổ điểm học kỳ');
      return;
    }

    this.isReopening.set(true);
    this.termSvc.updateTermStatus(term.id, { status: 'OPEN', reason }).subscribe({
      next: () => {
        this.isReopening.set(false);
        this.isReopenModalVisible.set(false);
        this.alert.success(`Đã mở lại học kỳ ${term.code}`);
        this.loadTerms();
      },
      error: err => {
        this.isReopening.set(false);
        const apiErr = toApiError(err);
        this.alert.error(apiErr?.message ?? 'Không thể mở lại học kỳ');
      },
    });
  }

  confirmDeleteTerm(term: ITerm): void {
    this.nzModal.confirm({
      nzTitle: `Xóa học kỳ ${term.code}?`,
      nzContent: `Bạn có chắc chắn muốn xóa học kỳ "${term.code}"? Học kỳ đã có đề cương hoặc lớp học phần tham chiếu sẽ không thể xóa.`,
      nzOkText: 'Xóa học kỳ',
      nzOkDanger: true,
      nzCancelText: 'Hủy',
      nzOnOk: () => {
        this.termSvc.deleteTerm(term.id).subscribe({
          next: () => {
            this.alert.success(`Đã xóa học kỳ ${term.code}`);
            this.loadTerms();
          },
          error: err => {
            const apiErr = toApiError(err);
            this.alert.error(apiErr?.message ?? 'Không thể xóa học kỳ');
          },
        });
      },
    });
  }

  confirmDeleteAcademicYear(group: IAcademicYearGroup): void {
    const count = group.terms?.length ?? 0;
    this.nzModal.confirm({
      nzTitle: `Xóa năm học ${group.academicYear}?`,
      nzContent: `Thao tác sẽ xóa toàn bộ ${count} học kỳ thuộc năm học ${group.academicYear}. Nếu có học kỳ đang gắn với đề cương hoặc lớp học phần, hệ thống sẽ từ chối xóa.`,
      nzOkText: 'Xóa năm học',
      nzOkDanger: true,
      nzCancelText: 'Hủy',
      nzOnOk: () => {
        this.termSvc.deleteAcademicYear(group.academicYear).subscribe({
          next: () => {
            this.alert.success(`Đã xóa năm học ${group.academicYear}`);
            this.loadTerms();
          },
          error: err => {
            const apiErr = toApiError(err);
            this.alert.error(apiErr?.message ?? 'Không thể xóa năm học');
          },
        });
      },
    });
  }
}
