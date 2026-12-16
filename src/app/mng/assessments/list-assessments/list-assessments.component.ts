import { DecimalPipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, inject, input, OnInit, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { ASSESSMENT_STATUS_DISPLAY } from '@constants/assessment-display.constant';
import { SystemConstant } from '@constants/system.constant';
import { UrlConstant } from '@constants/url.constant';
import { IAssessment } from '@models/assessment/assessment.model';
import { IUserError } from '@models/common/user-error.model';
import { IClo } from '@models/course/clo.model';
import { ICourse } from '@models/course/course.model';
import { ISection } from '@models/course/section.model';
import { ISyllabus, ISyllabusChapter } from '@models/course/syllabus.model';
import { AssessmentService } from '@services/assessment/assessment.service';
import { AuthService } from '@services/auth/auth.service';
import { toUserError } from '@services/common/api-error.util';
import { CloService } from '@services/course/clo.service';
import { CourseService } from '@services/course/course.service';
import { SectionService } from '@services/course/section.service';
import { SyllabusService } from '@services/course/syllabus.service';
import { DisplayChipComponent } from '@widget/display-chip/display-chip.component';
import { EmptyStateComponent } from '@widget/empty-state/empty-state.component';
import { ErrorStateComponent } from '@widget/error-state/error-state.component';
import { PageHeaderComponent } from '@widget/page-header/page-header.component';
import { TestDataFlagComponent } from '@widget/test-data-flag/test-data-flag.component';
import { NzButtonModule } from 'ng-zorro-antd/button';
import { NzTableModule } from 'ng-zorro-antd/table';
import { catchError, of } from 'rxjs';
import { AssessmentCreateMode, AssessmentCreateModalComponent } from '../assessment-create-modal/assessment-create-modal.component';
import { AssessmentImportModalComponent } from '../assessment-import-modal/assessment-import-modal.component';
import { formatNumber, isStructureEditable } from '../assessments.util';

export interface IRowAction {
  label: string;
  link: string;
}

/**
 * Danh sách bài đánh giá của một lớp hoặc khung theo đề cương (ADR 0014, Schema v0.7).
 */
@Component({
  selector: 'app-list-assessments',
  templateUrl: './list-assessments.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    DecimalPipe, RouterLink, NzTableModule, NzButtonModule, DisplayChipComponent, EmptyStateComponent, ErrorStateComponent,
    PageHeaderComponent, TestDataFlagComponent, AssessmentCreateModalComponent, AssessmentImportModalComponent,
  ],
})
export class ListAssessmentsComponent implements OnInit {
  private readonly assessmentSvc = inject(AssessmentService);
  private readonly sectionSvc = inject(SectionService);
  private readonly syllabusSvc = inject(SyllabusService, { optional: true });
  private readonly courseSvc = inject(CourseService, { optional: true });
  private readonly cloSvc = inject(CloService, { optional: true });
  private readonly authSvc = inject(AuthService);

  readonly sectionId = input<string>();
  readonly syllabusId = input<string>();

  protected readonly urlConst = UrlConstant.ROUTE.MANAGEMENT;
  protected readonly statusDisplay = ASSESSMENT_STATUS_DISPLAY;
  protected readonly formatNumber = formatNumber;

  readonly roles = signal<string[]>([]);
  readonly currentUserId = signal('');
  readonly section = signal<ISection | null>(null);
  readonly syllabus = signal<ISyllabus | null>(null);
  readonly course = signal<ICourse | null>(null);
  readonly assessments = signal<IAssessment[]>([]);
  readonly templates = signal<IAssessment[]>([]);
  readonly chapters = signal<ISyllabusChapter[]>([]);
  readonly clos = signal<IClo[]>([]);

  readonly isLoading = signal(true);
  readonly loadError = signal<IUserError | null>(null);
  readonly isCreateVisible = signal(false);
  readonly isImportVisible = signal(false);
  readonly presetTemplateId = signal<string | null>(null);

  readonly mode = computed<AssessmentCreateMode>(() => (this.sectionId() ? 'SECTION' : 'TEMPLATE'));
  readonly effectiveSyllabusId = computed(() => this.section()?.syllabusId ?? this.syllabusId() ?? null);
  readonly rows = computed(() => (this.mode() === 'SECTION' ? this.assessments() : this.templates()));

  readonly isSameFaculty = computed(() => {
    const getFid = this.authSvc.getFacultyId;
    if (typeof getFid !== 'function') {
      return true;
    }
    const uFid = getFid.call(this.authSvc);
    const cFid = this.course()?.facultyId;
    if (uFid && cFid) {
      return uFid === cFid;
    }
    return Boolean(uFid);
  });

  readonly canCreate = computed(() => {
    const roles = this.roles();
    if (roles.includes(SystemConstant.ROLE.ADMIN)) {
      return true;
    }
    const isFacultyMgr = roles.includes(SystemConstant.ROLE.DEAN) || roles.includes(SystemConstant.ROLE.VICE_DEAN);
    if (isFacultyMgr && this.isSameFaculty()) {
      return true;
    }
    if (!roles.includes(SystemConstant.ROLE.LECTURER)) {
      return false;
    }
    if (this.mode() === 'SECTION') {
      const section = this.section();
      return !!section && section.lecturerIds.includes(this.currentUserId());
    }
    const loadedCourse = this.course();
    if (loadedCourse) {
      return Boolean(this.currentUserId() && loadedCourse.assignedLecturerIds?.includes(this.currentUserId()));
    }
    return false;
  });

  ngOnInit(): void {
    this.roles.set(this.authSvc.getRoles());
    this.currentUserId.set(this.authSvc.getUserId());
    this.load();
  }

  load(): void {
    this.isLoading.set(true);
    this.loadError.set(null);
    const sectionId = this.sectionId();
    if (sectionId) {
      // Nhánh SECTION: đúng 1 lần gọi workspace (thay chuỗi getSection + 4 lời gọi phụ).
      this.sectionSvc.getAssessmentsWorkspace(sectionId).subscribe({
        next: workspace => {
          this.section.set(workspace?.section ?? null);
          this.assessments.set(workspace?.assessments ?? []);
          this.templates.set(workspace?.templates ?? []);
          this.chapters.set(workspace?.chapters ?? []);
          this.clos.set(workspace?.clos ?? []);
          this.course.set(workspace?.course ?? null);
          this.isLoading.set(false);
        },
        error: err => this.fail(err),
      });
      return;
    }
    const syllabusId = this.syllabusId();
    if (syllabusId) {
      if (this.syllabusSvc && typeof this.syllabusSvc.getSyllabusById === 'function') {
        this.syllabusSvc.getSyllabusById(syllabusId).pipe(catchError(() => of(null))).subscribe(syl => {
          this.syllabus.set(syl);
          if (syl?.courseId) {
            this.loadCourseMeta(syl.courseId);
          }
        });
      }
      this.loadTemplates(syllabusId, true);
      this.loadSyllabusMeta(syllabusId);
    }
  }

  private loadCourseMeta(courseId?: string): void {
    const roles = this.roles();
    const isFacultyMgr = roles.includes(SystemConstant.ROLE.DEAN) || roles.includes(SystemConstant.ROLE.VICE_DEAN);
    const needsCourseMeta = (!roles.includes(SystemConstant.ROLE.ADMIN) && isFacultyMgr)
      || (this.mode() === 'TEMPLATE' && !roles.includes(SystemConstant.ROLE.ADMIN));
    if (!needsCourseMeta || !courseId || !this.courseSvc || typeof this.courseSvc.getCourseById !== 'function') {
      return;
    }
    this.courseSvc.getCourseById(courseId).pipe(catchError(() => of(null))).subscribe(c => {
      if (c) {
        this.course.set(c);
      }
    });
  }

  private loadSyllabusMeta(syllabusId: string): void {
    this.syllabusSvc?.getChapters?.(syllabusId).pipe(catchError(() => of([] as ISyllabusChapter[])))
      .subscribe(list => this.chapters.set(list ?? []));
    this.cloSvc?.getClosBySyllabus?.(syllabusId).pipe(catchError(() => of([] as IClo[])))
      .subscribe(list => this.clos.set(list ?? []));
  }

  private loadTemplates(syllabusId: string, primary: boolean): void {
    this.assessmentSvc.getTemplates(syllabusId).subscribe({
      next: list => {
        this.templates.set(list ?? []);
        if (primary) {
          this.isLoading.set(false);
        }
      },
      error: err => (primary ? this.fail(err) : this.templates.set([])),
    });
  }

  private fail(err: unknown): void {
    this.isLoading.set(false);
    this.loadError.set(toUserError(err));
  }

  openCreate(templateId: string | null = null): void {
    this.presetTemplateId.set(templateId);
    this.isCreateVisible.set(true);
  }

  openImport(): void {
    this.isImportVisible.set(true);
  }

  onCreated(): void {
    this.load();
  }

  structureNote(assessment: IAssessment): string {
    if (isStructureEditable(assessment)) {
      return 'Bản nháp (Sửa được)';
    }
    if (assessment.status === 'SCORE_ENTERED') {
      return 'Đã nhập điểm (Khóa cố định)';
    }
    return 'Đã khóa ma trận';
  }

  actionFor(assessment: IAssessment): IRowAction {
    const link = this.urlConst.ASSESSMENT_DETAIL(assessment.id);
    return {
      label: isStructureEditable(assessment) ? 'Chỉnh sửa' : 'Chi tiết',
      link,
    };
  }
}
