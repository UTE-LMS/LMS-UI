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
import { createPaginatedSelect } from '@builder/paginated-select.builder';
import { ICloPiLinkCell, ICloPiMatrix } from '@models/course/clo.model';
import { IProgramCourse } from '@models/course/course.model';
import { ISyllabus } from '@models/course/syllabus.model';
import { ProgramVersionStatus } from '@models/program/program-version.model';
import { CloService } from '@services/course/clo.service';
import { CourseService } from '@services/course/course.service';
import { SyllabusService } from '@services/course/syllabus.service';
import { SYLLABUS_STATUS_DISPLAY } from '@constants/academic-display.constant';
import { CloPiMatrixGridComponent } from '@component-shared/clo-pi-matrix-grid/clo-pi-matrix-grid.component';
import { DisplayChipComponent } from '@widget/display-chip/display-chip.component';
import { PaginatedSelectComponent } from '@widget/paginated-select/paginated-select.component';
import { NzButtonModule } from 'ng-zorro-antd/button';
import { NzSelectModule } from 'ng-zorro-antd/select';
import { EMPTY, of } from 'rxjs';
import { CloPiLinksImportModalComponent } from '../clo-pi-links-import-modal/clo-pi-links-import-modal.component';

@Component({
  selector: 'app-clo-pi-matrix-table',
  templateUrl: './clo-pi-matrix-table.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    FormsModule,
    NzSelectModule,
    NzButtonModule,
    PaginatedSelectComponent,
    DisplayChipComponent,
    CloPiMatrixGridComponent,
    CloPiLinksImportModalComponent,
  ],
})
export class CloPiMatrixTableComponent {
  private readonly syllabusSvc = inject(SyllabusService);
  private readonly cloSvc = inject(CloService);
  private readonly courseSvc = inject(CourseService, { optional: true });

  readonly versionId = input.required<string>();
  readonly programVersionLabel = input<string>('');
  readonly programCourses = input<IProgramCourse[]>([]);
  readonly initialCourseId = input<string | null>(null);
  readonly programVersionStatus = input<ProgramVersionStatus | undefined>(undefined);
  readonly canManageRole = input<boolean | null>(null);
  readonly canManageLinks = input<boolean>(false);
  readonly linksImported = output<void>();
  protected readonly syllabusStatusDisplay = SYLLABUS_STATUS_DISPLAY;

  readonly hasCourseService = Boolean(this.courseSvc);

  protected readonly programCourseValueFn = (pc: IProgramCourse): string => pc.courseId;
  protected readonly programCourseLabelFn = (pc: IProgramCourse): string => {
    return `${pc.course?.code ?? pc.courseId} - ${pc.course?.name ?? ''}`;
  };

  readonly courseSelect = createPaginatedSelect<IProgramCourse>({
    fetchPage: ({ page, size, search }) => (this.courseSvc && this.versionId()
      ? this.courseSvc.getProgramCourses(this.versionId(), undefined, undefined, undefined, search, page, size)
      : of({
        content: this.programCourses(),
        page: 0,
        size: 20,
        totalElements: this.programCourses().length,
        totalPages: 1,
        last: true,
      })),
    getId: pc => pc.courseId,
    fetchById: courseId => (this.courseSvc && this.versionId() && typeof this.courseSvc.getProgramCourse === 'function'
      ? this.courseSvc.getProgramCourse(this.versionId(), courseId)
      : EMPTY),
  });

  readonly courseOptions = computed(() => {
    if (this.courseSvc && this.courseSelect.options().length > 0) {
      return this.courseSelect.options();
    }
    if (this.courseSelect.initialized() && this.courseSelect.search() && !this.courseSelect.error()) {
      return this.courseSelect.options();
    }
    return this.programCourses();
  });

  readonly selectedCourseId = signal<string>('');
  readonly syllabi = signal<ISyllabus[]>([]);
  readonly selectedSyllabusId = signal<string>('');
  readonly matrix = signal<ICloPiMatrix | null>(null);

  readonly isLoading = signal(false);
  readonly hasError = signal(false);
  readonly isImportModalVisible = signal(false);
  private lastAppliedInitialCourseId: string | null = null;

  readonly selectedSyllabus = computed(
    () => this.syllabi().find(s => s.id === this.selectedSyllabusId()) ?? null,
  );

  readonly hasManagePermission = computed(() => this.canManageRole() ?? this.canManageLinks());
  readonly hasExistingLinks = computed(() => (this.matrix()?.links?.length ?? 0) > 0);

  readonly importDisabledReason = computed<string | null>(() => {
    if (this.programVersionStatus() === 'ARCHIVED') {
      return 'Phiên bản CTĐT đã lưu trữ, không thể nhập liên kết CLO-PI.';
    }
    const syl = this.selectedSyllabus();
    if (!syl) {
      return null;
    }
    if (syl.status === 'ARCHIVED') {
      return 'Đề cương đã lưu trữ, không thể nhập liên kết CLO-PI.';
    }
    if (this.hasExistingLinks()) {
      return 'Ánh xạ CLO-PI đã được thiết lập và khóa, không thể import đè lại';
    }
    if (this.isLoading() || !this.matrix()) {
      return 'Đang tải ma trận liên kết CLO-PI...';
    }
    if (syl.status !== 'CONFIRMED') {
      return 'Chỉ cho phép import liên kết CLO-PI khi đề cương ở trạng thái Đã duyệt.';
    }
    return null;
  });

  readonly canImportLinks = computed(() => (
    this.hasManagePermission()
    && !!this.selectedSyllabus()
    && this.importDisabledReason() === null
  ));

  readonly selectedSyllabusLabel = computed(() => {
    const syl = this.selectedSyllabus();
    if (!syl) {
      return '';
    }
    const pc = this.courseOptions().find(c => c.courseId === this.selectedCourseId());
    const courseCode = pc?.course?.code ?? syl.courseCode ?? '';
    return courseCode ? `${courseCode} - ${syl.version}` : syl.version;
  });

  readonly matrixClos = computed(() => this.matrix()?.clos ?? []);
  readonly matrixPis = computed(() => this.matrix()?.pis ?? []);
  readonly matrixLinkMap = computed(() => {
    const map = new Map<string, ICloPiLinkCell>();
    for (const link of this.matrix()?.links ?? []) {
      map.set(`${link.cloId}::${link.piId}`, link);
    }
    return map;
  });

  constructor() {
    effect(() => {
      const vId = this.versionId();
      if (vId && this.courseSvc) {
        untracked(() => this.courseSelect.reload(true));
      }
    });

    effect(() => {
      const pcs = this.courseOptions();
      const preferred = this.initialCourseId();
      untracked(() => {
        if (preferred && preferred !== this.lastAppliedInitialCourseId) {
          this.lastAppliedInitialCourseId = preferred;
          this.onSelectCourse(preferred);
        } else if (!preferred && !this.selectedCourseId() && pcs.length > 0) {
          this.onSelectCourse(pcs[0].courseId);
        }
      });
    });
  }

  onSelectCourse(courseId: string): void {
    this.selectedCourseId.set(courseId);
    this.courseSelect.syncSelected(courseId);
    this.selectedSyllabusId.set('');
    this.matrix.set(null);
    if (!courseId) {
      this.syllabi.set([]);
      return;
    }

    this.syllabusSvc.getSyllabiByCourse(courseId).subscribe({
      next: list => {
        const items = list || [];
        this.syllabi.set(items);
        // Ưu tiên chọn bản CONFIRMED hoặc bản đầu tiên
        const preferred = items.find(s => s.status === 'CONFIRMED') ?? items[0];
        if (preferred) {
          this.onSelectSyllabus(preferred.id);
        }
      },
      error: () => {
        this.syllabi.set([]);
      },
    });
  }

  onSelectSyllabus(syllabusId: string): void {
    this.selectedSyllabusId.set(syllabusId);
    if (!syllabusId) {
      this.matrix.set(null);
      return;
    }
    this.loadMatrix(syllabusId);
  }

  loadMatrix(syllabusId = this.selectedSyllabusId()): void {
    const pvId = this.versionId();
    if (!syllabusId || !pvId) {
      return;
    }
    this.isLoading.set(true);
    this.hasError.set(false);
    this.cloSvc.getCloPiMatrix(syllabusId, pvId).subscribe({
      next: res => {
        this.isLoading.set(false);
        this.matrix.set(res);
      },
      error: () => {
        this.isLoading.set(false);
        this.hasError.set(true);
      },
    });
  }

  protected readonly linkCellFn = (cloId: string, piId: string): ICloPiLinkCell | undefined => this.getLinkCell(cloId, piId);

  getLinkCell(cloId: string, piId: string): ICloPiLinkCell | undefined {
    return this.matrixLinkMap().get(`${cloId}::${piId}`);
  }

  openImportLinksModal(): void {
    if (!this.canImportLinks()) {
      return;
    }
    this.isImportModalVisible.set(true);
  }

  onLinksImported(): void {
    this.isImportModalVisible.set(false);
    this.loadMatrix();
    this.linksImported.emit();
  }
}
