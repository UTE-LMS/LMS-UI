import {
  ChangeDetectionStrategy, Component, computed, effect, inject, input, output, signal, untracked, viewChild,
} from '@angular/core';
import { FormsModule, NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { createPaginatedSelect } from '@builder/paginated-select.builder';
import { SystemConstant } from '@constants/system.constant';
import { ICourse } from '@models/course/course.model';
import { ISection } from '@models/course/section.model';
import { ISyllabus } from '@models/course/syllabus.model';
import { ITerm } from '@models/course/term.model';
import { IUser } from '@models/user/user.model';
import { AuthService } from '@services/auth/auth.service';
import { toUserError } from '@services/common/api-error.util';
import { CourseService } from '@services/course/course.service';
import { SectionService } from '@services/course/section.service';
import { SyllabusService } from '@services/course/syllabus.service';
import { TermService } from '@services/course/term.service';
import {
  AcademicYearTermSelectComponent,
  IAcademicYearTermSelection,
} from '@widget/academic-year-term-select/academic-year-term-select.component';
import { AlertBannerComponent } from '@widget/alert-banner/alert-banner.component';
import { PaginatedSelectComponent } from '@widget/paginated-select/paginated-select.component';
import { NzButtonModule } from 'ng-zorro-antd/button';
import { NzFormModule } from 'ng-zorro-antd/form';
import { NzInputModule } from 'ng-zorro-antd/input';
import { NzModalModule } from 'ng-zorro-antd/modal';
import { NzSelectModule } from 'ng-zorro-antd/select';
import { ToastrService } from 'ngx-toastr';
import { EMPTY, of } from 'rxjs';

/**
 * Modal mở lớp học phần mới hoặc đổi giảng viên phụ trách (F05a US-19).
 * - `section = null`: mở lớp (mã lớp, năm học -> học kỳ OPEN, học phần, đề cương CONFIRMED, giảng viên).
 * - `section != null`: chỉ đổi giảng viên; học phần, đề cương, học kỳ là bất biến (backend D3).
 * Kiểm tra ở đây chỉ để phản hồi nhanh; backend quyết định và lỗi 409/422 của nó được hiển thị nguyên văn.
 */
@Component({
  selector: 'app-section-modal',
  templateUrl: './section-modal.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    FormsModule, ReactiveFormsModule, NzModalModule, NzButtonModule, NzFormModule,
    NzInputModule, NzSelectModule, AcademicYearTermSelectComponent, AlertBannerComponent, PaginatedSelectComponent,
  ],
})
export class SectionModalComponent {
  private readonly fb = inject(NonNullableFormBuilder);
  private readonly sectionSvc = inject(SectionService);
  private readonly syllabusSvc = inject(SyllabusService);
  private readonly termSvc = inject(TermService, { optional: true });
  private readonly courseSvc = inject(CourseService, { optional: true });
  private readonly authSvc = inject(AuthService, { optional: true });
  private readonly alert = inject(ToastrService);

  private readonly termPicker = viewChild<AcademicYearTermSelectComponent>('termPicker');

  readonly isVisible = input(false);
  readonly section = input<ISection | null>(null);
  readonly terms = input<ITerm[]>([]);
  readonly courses = input<ICourse[]>([]);
  /** Giảng viên chọn được (đã lọc vai trò LECTURER, ACTIVE). Rỗng khi người dùng không có quyền tải danh sách. */
  readonly lecturerOptions = input<IUser[]>([]);
  /** false: không có danh sách giảng viên để chọn, người dùng dán ID (ObjectId) thay thế. */
  readonly lecturerListAvailable = input(true);

  readonly visibleChange = output<boolean>();
  readonly saved = output<ISection>();

  readonly isSubmitting = signal(false);
  readonly submitError = signal<string | null>(null);
  readonly syllabi = signal<ISyllabus[]>([]);
  readonly isLoadingSyllabi = signal(false);
  readonly selectedAcademicYear = signal<string | null>(null);
  readonly selectedTermId = signal<string | null>(null);

  readonly hasTermService = Boolean(this.termSvc);
  readonly hasCourseService = Boolean(this.courseSvc);

  readonly courseSelect = createPaginatedSelect<ICourse>({
    fetchPage: ({ page, size, search }) => {
      if (!this.courseSvc) {
        return of({ content: this.courses(), page: 0, size: 20, totalElements: this.courses().length, totalPages: 1, last: true });
      }
      const facultyId = this.authSvc?.getScopedFacultyId?.();
      return facultyId
        ? this.courseSvc.getCourses(page, size, search, facultyId)
        : this.courseSvc.getCourses(page, size, search);
    },
    getId: c => c.id,
    fetchById: id => (this.courseSvc ? this.courseSvc.getCourseById(id) : EMPTY),
  });

  readonly courseOptions = computed(() => (this.courseSvc ? this.courseSelect.options() : this.courses()));

  protected readonly formatCourseOptionLabel = (c: ICourse): string => `${c.code} · ${c.name}`;

  readonly form = this.fb.group({
    code: ['', [Validators.required, Validators.pattern(/^[A-Za-z0-9._-]{2,40}$/)]],
    termId: ['', [Validators.required]],
    courseId: ['', [Validators.required]],
    syllabusId: ['', [Validators.required]],
    lecturerIds: [[] as string[], [Validators.required, Validators.minLength(1)]],
  });

  constructor() {
    effect(() => {
      if (this.isVisible()) {
        const current = this.section();
        untracked(() => this.resetForm(current));
      }
    });
  }

  protected isEditMode(): boolean {
    return this.section() !== null;
  }

  onTermSelectionChange(sel: IAcademicYearTermSelection): void {
    this.selectedAcademicYear.set(sel.academicYear);
    this.selectedTermId.set(sel.termId);
    const termCtrl = this.form.controls.termId;
    termCtrl.setValue(sel.termId ?? '');
    termCtrl.markAsDirty();
    termCtrl.markAsTouched();
    termCtrl.updateValueAndValidity({ onlySelf: true });
  }

  onCourseChange(courseId: string): void {
    this.courseSelect.syncSelected(courseId);
    this.form.controls.syllabusId.setValue('');
    this.syllabi.set([]);
    if (!courseId) {
      return;
    }
    this.isLoadingSyllabi.set(true);
    this.syllabusSvc.getSyllabiByCourse(courseId).subscribe({
      next: list => {
        this.syllabi.set(list ?? []);
        this.isLoadingSyllabi.set(false);
      },
      error: () => this.isLoadingSyllabi.set(false),
    });
  }

  lecturerOptionLabel(user: IUser): string {
    return `${user.fullName} (${user.username})`;
  }

  handleCancel(): void {
    if (!this.isSubmitting()) {
      this.visibleChange.emit(false);
    }
  }

  submit(): void {
    if (this.isSubmitting()) {
      return;
    }
    this.submitError.set(null);
    const lecturerIds = this.cleanIds(this.form.controls.lecturerIds.value);
    const idsValid = lecturerIds.length > 0 && lecturerIds.every(id => SystemConstant.OBJECT_ID_REGEX.test(id));
    const current = this.section();
    const controls = this.form.controls;

    const relevant = current ? [controls.lecturerIds] : Object.values(controls);
    relevant.forEach(c => {
      c.markAsDirty();
      c.markAsTouched();
      c.updateValueAndValidity({ onlySelf: true });
    });
    if (!idsValid) {
      if (lecturerIds.length === 0) {
        this.submitError.set(
          this.lecturerListAvailable()
            ? 'Vui lòng chọn ít nhất một giảng viên.'
            : 'Vui lòng nhập ít nhất một mã giảng viên.',
        );
      } else {
        this.submitError.set('Mã giảng viên không hợp lệ, vui lòng kiểm tra lại.');
      }
      return;
    }
    if (!current && this.form.invalid) {
      return;
    }

    this.isSubmitting.set(true);
    const request$ = current
      ? this.sectionSvc.updateLecturers(current.id, { lecturerIds })
      : this.sectionSvc.createSection({
        code: controls.code.value.trim(),
        courseId: controls.courseId.value,
        syllabusId: controls.syllabusId.value,
        termId: controls.termId.value,
        lecturerIds,
      });
    request$.subscribe({
      next: saved => {
        this.isSubmitting.set(false);
        this.alert.success(current ? 'Đã cập nhật giảng viên phụ trách' : `Đã mở lớp ${saved.code}`);
        this.visibleChange.emit(false);
        this.saved.emit(saved);
      },
      error: err => {
        this.isSubmitting.set(false);
        // 409 (trùng mã lớp) và 422 (tham chiếu sai, học kỳ/đề cương không hợp lệ): giữ dữ liệu, hiện thông điệp backend
        this.submitError.set(toUserError(err).message);
      },
    });
  }

  private resetForm(current: ISection | null): void {
    this.submitError.set(null);
    this.syllabi.set([]);
    this.selectedAcademicYear.set(null);
    this.selectedTermId.set(current?.termId ?? null);
    if (!current) {
      if (this.hasTermService) {
        this.termPicker()?.loadGroups();
      }
      if (this.courseSvc) {
        this.courseSelect.loadInitial();
      }
    }
    this.form.reset({
      code: current?.code ?? '',
      termId: current?.termId ?? '',
      courseId: current?.courseId ?? '',
      syllabusId: current?.syllabusId ?? '',
      lecturerIds: current ? [...current.lecturerIds] : [],
    });
  }

  private cleanIds(ids: readonly string[]): string[] {
    return [...new Set(ids.map(id => id.trim()).filter(id => id.length > 0))];
  }
}
