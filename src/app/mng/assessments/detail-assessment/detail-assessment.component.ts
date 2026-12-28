import { DecimalPipe, NgTemplateOutlet } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, effect, HostListener, inject, input, OnInit, signal, untracked } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { FormsModule, NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { ASSESSMENT_STATUS_DISPLAY } from '@constants/assessment-display.constant';
import { SystemConstant } from '@constants/system.constant';
import { UrlConstant } from '@constants/url.constant';
import {
  AssessmentPhase, AssessmentType, IAssessment, IAssessmentCloWeight, IAssessmentItem, IChapterCoverage,
  ICloWeightSuggestion,
  ISectionCloWeightTotal,
} from '@models/assessment/assessment.model';
import { IUserError } from '@models/common/user-error.model';
import { IClo } from '@models/course/clo.model';
import { ICourse } from '@models/course/course.model';
import { ISection } from '@models/course/section.model';
import { ISyllabusChapter } from '@models/course/syllabus.model';
import { AssessmentService } from '@services/assessment/assessment.service';
import { AuthService } from '@services/auth/auth.service';
import { toUserError } from '@services/common/api-error.util';
import { BreadcrumbService, buildAssessmentBreadcrumbParents } from '@services/common/breadcrumb.service';
import { CloService } from '@services/course/clo.service';
import { CourseService } from '@services/course/course.service';
import { SectionService } from '@services/course/section.service';
import { SyllabusService } from '@services/course/syllabus.service';
import { ActionDockComponent, DockTone } from '@widget/action-dock/action-dock.component';
import { AlertBannerComponent } from '@widget/alert-banner/alert-banner.component';
import { DisplayChipComponent } from '@widget/display-chip/display-chip.component';
import { ErrorStateComponent } from '@widget/error-state/error-state.component';
import { AssessmentAttainmentSectionComponent } from '../shared/assessment-attainment-section/assessment-attainment-section.component';
import { AssessmentItemsTableComponent } from '../shared/assessment-items-table/assessment-items-table.component';
import { AssessmentMetadataFieldsComponent } from '../shared/assessment-metadata-fields/assessment-metadata-fields.component';
import { ChapterCoverageBannerComponent } from '../shared/chapter-coverage-banner/chapter-coverage-banner.component';
import { CloWeightStatusChipComponent } from '../shared/clo-weight-status-chip/clo-weight-status-chip.component';
import { CloWeightSuggestionComponent } from '../shared/clo-weight-suggestion/clo-weight-suggestion.component';
import { TestDataFlagComponent } from '@widget/test-data-flag/test-data-flag.component';
import { NzButtonModule } from 'ng-zorro-antd/button';
import { NzModalModule, NzModalService } from 'ng-zorro-antd/modal';
import { NzTableModule } from 'ng-zorro-antd/table';
import { NzTabsModule } from 'ng-zorro-antd/tabs';
import { ToastrService } from 'ngx-toastr';
import { catchError, map, of } from 'rxjs';
import { AssessmentImportModalComponent } from '../assessment-import-modal/assessment-import-modal.component';
import { AssessmentItemModalComponent } from '../assessment-item-modal/assessment-item-modal.component';
import {
  chapterOptionLabel, cleanOptional, formatNumber, formatWeightPercent,
  isStructureEditable, lockHints, lockReason,
  sumCloWeights, sumItemMaxScores,
} from '../assessments.util';

/**
 * Quản lý chi tiết bài đánh giá (ADR 0014, Schema v0.7):
 * - Thông tin chung
 * - Cấu trúc câu hỏi: Điểm tối đa theo từng CLO, mức Bloom 1-6
 * - Bảng tỷ trọng đóng góp của bài đánh giá cho từng CLO (cloWeights)
 * - Khóa ma trận câu hỏi (lock) / Mở khóa lại (unlock)
 */
@Component({
  selector: 'app-detail-assessment',
  templateUrl: './detail-assessment.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    DecimalPipe, NgTemplateOutlet, FormsModule, ReactiveFormsModule, RouterLink, NzTableModule, NzButtonModule, NzModalModule, NzTabsModule,
    ActionDockComponent, AlertBannerComponent, DisplayChipComponent, ErrorStateComponent,
    AssessmentAttainmentSectionComponent, AssessmentItemsTableComponent, AssessmentMetadataFieldsComponent,
    ChapterCoverageBannerComponent, CloWeightStatusChipComponent, CloWeightSuggestionComponent,
    TestDataFlagComponent, AssessmentItemModalComponent, AssessmentImportModalComponent,
  ],
})
export class DetailAssessmentComponent implements OnInit {
  private readonly fb = inject(NonNullableFormBuilder);
  private readonly assessmentSvc = inject(AssessmentService);
  private readonly cloSvc = inject(CloService);
  private readonly syllabusSvc = inject(SyllabusService, { optional: true });
  private readonly sectionSvc = inject(SectionService, { optional: true });
  private readonly courseSvc = inject(CourseService, { optional: true });
  private readonly authSvc = inject(AuthService);
  private readonly alert = inject(ToastrService);
  private readonly nzModal = inject(NzModalService);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute, { optional: true });
  private readonly breadcrumbSvc = inject(BreadcrumbService);

  readonly id = input.required<string>();

  protected readonly urlConst = UrlConstant.ROUTE.MANAGEMENT;
  protected readonly statusDisplay = ASSESSMENT_STATUS_DISPLAY;
  protected readonly formatNumber = formatNumber;
  protected readonly formatWeightPercent = formatWeightPercent;

  readonly roles = signal<string[]>([]);
  readonly currentUserId = signal('');
  readonly assessment = signal<IAssessment | null>(null);
  readonly section = signal<ISection | null>(null);
  readonly sectionLoading = signal(false);
  readonly course = signal<ICourse | null>(null);
  readonly items = signal<IAssessmentItem[]>([]);
  readonly cloWeights = signal<IAssessmentCloWeight[]>([]);
  readonly clos = signal<IClo[]>([]);
  readonly chapters = signal<ISyllabusChapter[]>([]);
  /** Tổng trọng số toàn lớp do backend trả trong GET /assessments/{id}/coverage (chỉ bản SECTION). */
  readonly sectionCloWeightTotals = signal<ISectionCloWeightTotal[] | null>(null);
  /** Trọng số gợi ý do backend tính từ dữ liệu đã lưu (ADR 0028); chỉ có khi bài còn DRAFT. */
  readonly cloWeightSuggestions = signal<ICloWeightSuggestion[]>([]);
  readonly isLoadingSectionTotals = signal(false);
  readonly sectionTotalsError = signal(false);
  readonly itemsDirty = signal(false);
  readonly cloWeightsDirty = signal(false);

  readonly isLoading = signal(true);
  readonly loadError = signal<IUserError | null>(null);
  readonly actionError = signal<IUserError | null>(null);
  readonly isSavingItems = signal(false);
  readonly isSavingInfo = signal(false);
  readonly isLocking = signal(false);

  readonly isItemModalVisible = signal(false);
  readonly isImportItemsModalVisible = signal(false);
  readonly editingIndex = signal<number | null>(null);
  readonly activeTabIndex = signal(0);

  readonly infoForm = this.fb.group({
    name: ['', [Validators.required, Validators.maxLength(200)]],
    type: [null as AssessmentType | null],
    phase: [null as AssessmentPhase | null],
    scheduledDate: [''],
    chapterIds: [[] as string[]],
  });

  private readonly infoDirty = toSignal(this.infoForm.valueChanges.pipe(map(() => this.infoForm.dirty)), { initialValue: false });
  private readonly selectedChapterIdsSignal = toSignal(
    this.infoForm.controls.chapterIds.valueChanges,
    { initialValue: [] as string[] },
  );

  /**
   * Xem trước cục bộ khi đang sửa chương/câu hỏi chưa lưu.
   * Nguồn chính thức là chapterCoverage do backend trả trong AssessmentResponse/coverage;
   * view này chỉ phản ánh thay đổi đang gõ, sau khi lưu phải dùng response backend.
   */
  readonly chapterCoveragePreview = computed<IChapterCoverage | null>(() => {
    const selectedIds = this.selectedChapterIdsSignal() ?? [];
    const allChapters = this.chapters();
    if (selectedIds.length === 0) {
      return null;
    }
    if (allChapters.length === 0) {
      return this.assessment()?.chapterCoverage ?? null;
    }
    const chosen = allChapters.filter(ch => selectedIds.includes(ch.id));
    if (chosen.length === 0) {
      return this.assessment()?.chapterCoverage ?? null;
    }
    const actualCloIds = new Set<string>();
    for (const item of this.items()) {
      for (const m of item.outcomeMappings ?? []) {
        if (m.cloId) actualCloIds.add(m.cloId);
      }
    }
    const reqMap = new Map<string, string>();
    const codes = this.cloCodes();
    for (const ch of chosen) {
      for (const clo of ch.clos ?? []) {
        reqMap.set(clo.id, clo.code);
      }
      for (const cloId of ch.cloIds ?? []) {
        if (!reqMap.has(cloId)) {
          reqMap.set(cloId, codes.get(cloId) ?? cloId);
        }
      }
    }
    const requiredCloIds = Array.from(reqMap.keys());
    const requiredCloCodes = Array.from(reqMap.values());
    const coveredCloIds: string[] = [];
    const coveredCloCodes: string[] = [];
    const missingCloIds: string[] = [];
    const missingCloCodes: string[] = [];
    for (const [cloId, cloCode] of reqMap.entries()) {
      if (actualCloIds.has(cloId)) {
        coveredCloIds.push(cloId);
        coveredCloCodes.push(cloCode);
      } else {
        missingCloIds.push(cloId);
        missingCloCodes.push(cloCode);
      }
    }
    const warnings: string[] = [];
    if (missingCloCodes.length > 0) {
      const chCodes = chosen.map(c => c.code).join(', ');
      warnings.push(`Bài đánh giá gắn với chương [${chCodes}] nhưng chưa bao phủ các CLO: ${missingCloCodes.join(', ')}.`);
    }
    return {
      chapters: chosen.map(ch => ({
        id: ch.id,
        code: ch.code,
        title: ch.title,
        cloIds: ch.cloIds ?? [],
        cloCodes: (ch.clos ?? []).map(c => c.code),
      })),
      requiredCloIds,
      requiredCloCodes,
      coveredCloIds,
      coveredCloCodes,
      missingCloIds,
      missingCloCodes,
      covered: missingCloIds.length === 0,
      warnings,
    };
  });

  readonly cloCodes = computed<ReadonlyMap<string, string>>(() => new Map(this.clos().map(c => [c.id, c.code])));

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

  readonly canWrite = computed(() => {
    const a = this.assessment();
    const roles = this.roles();
    if (!a) return false;
    if (roles.includes(SystemConstant.ROLE.ADMIN)) return true;
    const isFacultyMgr = roles.includes(SystemConstant.ROLE.DEAN) || roles.includes(SystemConstant.ROLE.VICE_DEAN);
    if (isFacultyMgr && this.isSameFaculty()) {
      return true;
    }
    if (!roles.includes(SystemConstant.ROLE.LECTURER)) {
      return false;
    }
    const uid = this.currentUserId();
    if (a.scope === 'SECTION') {
      const sec = this.section();
      return sec && uid ? sec.lecturerIds.includes(uid) : true;
    }
    const loadedCourse = this.course();
    if (loadedCourse && uid) {
      return Boolean(loadedCourse.assignedLecturerIds?.includes(uid));
    }
    return !this.courseSvc;
  });

  /** Khóa / mở khóa ma trận và nhập điểm: chỉ ADMIN hoặc LECTURER phụ trách lớp (DEAN/VICE_DEAN không kiêm LECTURER hoặc khác lớp bị chặn). */
  readonly canLockUnlock = computed(() => {
    const a = this.assessment();
    const roles = this.roles();
    if (a?.scope !== 'SECTION') {
      return false;
    }
    if (roles.includes(SystemConstant.ROLE.ADMIN)) {
      return true;
    }
    if (!roles.includes(SystemConstant.ROLE.LECTURER)) {
      return false;
    }
    if (this.sectionLoading()) {
      return false;
    }
    const sec = this.section();
    const uid = this.currentUserId();
    return sec && uid ? sec.lecturerIds.includes(uid) : true;
  });

  readonly canImportScores = computed(() => this.canLockUnlock());

  readonly editable = computed(() => {
    const a = this.assessment();
    return !!a && this.canWrite() && isStructureEditable(a);
  });

  constructor() {
    effect(() => {
      const canEdit = this.editable();
      const hasAssessment = !!this.assessment();
      if (!hasAssessment) {
        return;
      }
      untracked(() => {
        if (canEdit) {
          this.infoForm.enable({ emitEvent: false });
        } else {
          this.infoForm.disable({ emitEvent: false });
        }
      });
    });
  }

  readonly lockMessage = computed(() => {
    const a = this.assessment();
    return a ? lockReason(a) : null;
  });

  readonly itemsSum = computed(() => sumItemMaxScores(this.items()));
  readonly totalCloWeight = computed(() => sumCloWeights(this.cloWeights()));

  readonly isSectionScope = computed(() => this.assessment()?.scope === 'SECTION' && !!this.assessment()?.sectionId);

  /** Map totals theo cloId để tra nhanh khi render bảng; nguồn là coverage của backend, không tự cộng. */
  readonly sectionCloWeightTotalsByClo = computed<ReadonlyMap<string, ISectionCloWeightTotal>>(() => {
    const map = new Map<string, ISectionCloWeightTotal>();
    for (const total of this.sectionCloWeightTotals() ?? []) {
      if (total?.cloId) {
        map.set(total.cloId, total);
      }
    }
    return map;
  });

  readonly cloWeightSuggestionsByClo = computed<ReadonlyMap<string, ICloWeightSuggestion>>(
    () => new Map(this.cloWeightSuggestions().map(s => [s.cloId, s])),
  );

  readonly sectionCloTotalWeights = computed<ReadonlyMap<string, number>>(() => {
    const totals = this.sectionCloWeightTotals();
    if (!totals) {
      return new Map();
    }
    return new Map(totals.map(t => [t.cloId, t.totalWeight]));
  });

  readonly overflowingClos = computed(() => (this.sectionCloWeightTotals() ?? []).filter(total => total.status === 'OVER').map(total => ({
    cloId: total.cloId,
    cloCode: total.cloCode?.trim() ?? this.cloCodes().get(total.cloId) ?? total.cloId,
    excessWeight: Math.max(0, (total.totalWeight ?? 0) - 1),
  })));

  readonly sectionCloOverview = computed(() => {
    const totals = this.sectionCloWeightTotals();
    if (!this.isSectionScope() || !totals) {
      return [];
    }
    return totals.map(total => ({
      cloId: total.cloId,
      cloCode: total.cloCode?.trim() ?? this.cloCodes().get(total.cloId) ?? total.cloId,
      totalWeight: total.totalWeight,
      status: total.status,
    }));
  });

  readonly hints = computed(() => {
    const a = this.assessment();
    if (!a || !this.editable()) return [];
    return lockHints({ cloWeights: this.cloWeights() }, this.items(), this.hasUnsavedChanges());
  });

  readonly lockBlocked = computed(() => this.hints().some(h => h.blocking));

  readonly editingItem = computed(() => {
    const index = this.editingIndex();
    return index === null ? null : (this.items()[index] ?? null);
  });

  readonly otherCodes = computed(() => {
    const index = this.editingIndex();
    return this.items().filter((_, i) => i !== index).map(item => item.code);
  });

  readonly isConflict = computed(() => this.actionError()?.kind === 'CONFLICT');

  readonly dock = computed<{ tone: DockTone; message: string; }>(() => {
    const error = this.actionError();
    if (error) return { tone: 'error', message: error.message };
    if (this.hasUnsavedChanges()) return { tone: 'warning', message: 'Có thay đổi chưa lưu.' };
    const a = this.assessment();
    if (!this.editable()) {
      return { tone: 'neutral', message: a?.status === 'SCORE_ENTERED' ? 'Đã nhập điểm (Khóa cố định).' : 'Đã khóa ma trận.' };
    }
    return { tone: 'neutral', message: 'Đã lưu tất cả thay đổi.' };
  });

  ngOnInit(): void {
    this.roles.set(this.authSvc.getRoles());
    this.currentUserId.set(this.authSvc.getUserId?.() ?? '');
    if (this.route?.snapshot.queryParamMap?.get('tab') === 'attainment') {
      this.activeTabIndex.set(1);
    }
    this.load();
  }

  hasUnsavedChanges(): boolean {
    return this.itemsDirty() || this.infoDirty() || this.cloWeightsDirty();
  }

  canDeactivate(): boolean {
    return !this.hasUnsavedChanges() || window.confirm('Có thay đổi chưa lưu. Rời trang và bỏ các thay đổi này?');
  }

  @HostListener('window:beforeunload', ['$event'])
  protected onBeforeUnload(event: BeforeUnloadEvent): void {
    if (this.hasUnsavedChanges()) {
      event.preventDefault();
    }
  }

  load(): void {
    this.isLoading.set(true);
    this.loadError.set(null);
    this.actionError.set(null);
    this.assessmentSvc.getAssessment(this.id()).subscribe({
      next: assessment => {
        this.applyAssessment(assessment, true);
        this.isLoading.set(false);
        this.cloSvc.getClosBySyllabus(assessment.syllabusId).pipe(catchError(() => of([] as IClo[])))
          .subscribe(list => this.clos.set(list ?? []));
        this.syllabusSvc?.getChapters?.(assessment.syllabusId).pipe(catchError(() => of([] as ISyllabusChapter[])))
          .subscribe(list => this.chapters.set(list ?? []));
        if (assessment.scope === 'SECTION' && assessment.sectionId) {
          this.loadSectionTotals(assessment.id);
          if (this.sectionSvc && typeof this.sectionSvc.getSection === 'function') {
            this.sectionLoading.set(true);
            this.sectionSvc.getSection(assessment.sectionId).pipe(
              catchError(() => of(null)),
            ).subscribe({
              next: sec => {
                this.sectionLoading.set(false);
                this.section.set(sec);
                if (sec?.courseId) {
                  this.loadCourseMeta(sec.courseId);
                }
              },
              error: () => this.sectionLoading.set(false),
            });
          }
        } else {
          this.section.set(null);
          this.sectionCloWeightTotals.set(null);
          this.cloWeightSuggestions.set([]);
          this.isLoadingSectionTotals.set(false);
          this.sectionTotalsError.set(false);
          if (this.syllabusSvc && typeof this.syllabusSvc.getSyllabusById === 'function') {
            this.syllabusSvc.getSyllabusById(assessment.syllabusId).pipe(catchError(() => of(null))).subscribe(syl => {
              if (syl?.courseId) {
                this.loadCourseMeta(syl.courseId);
              }
            });
          }
        }
      },
      error: err => {
        this.isLoading.set(false);
        this.loadError.set(toUserError(err));
      },
    });
  }

  reloadSectionTotals(): void {
    const id = this.assessment()?.id;
    if (id && this.isSectionScope()) {
      this.loadSectionTotals(id);
    }
  }

  private loadCourseMeta(courseId: string): void {
    if (!this.courseSvc || typeof this.courseSvc.getCourseById !== 'function') {
      return;
    }
    this.courseSvc.getCourseById(courseId).pipe(catchError(() => of(null))).subscribe(c => {
      if (c) {
        this.course.set(c);
      }
    });
  }

  /**
   * Lấy sectionCloWeightTotals từ GET /assessments/{id}/coverage (backend cộng sẵn).
   * Panel này mang ý nghĩa "theo dữ liệu đã lưu"; khi đang sửa chưa lưu không tự cộng lại ở frontend.
   */
  private loadSectionTotals(assessmentId: string): void {
    this.isLoadingSectionTotals.set(true);
    this.sectionTotalsError.set(false);
    this.assessmentSvc.getCoverage(assessmentId).subscribe({
      next: cov => {
        this.sectionCloWeightTotals.set(cov?.sectionCloWeightTotals ?? null);
        this.cloWeightSuggestions.set(cov?.cloWeightSuggestions ?? []);
        this.isLoadingSectionTotals.set(false);
      },
      error: () => {
        this.sectionCloWeightTotals.set(null);
        this.cloWeightSuggestions.set([]);
        this.isLoadingSectionTotals.set(false);
        this.sectionTotalsError.set(true);
      },
    });
  }

  private applyAssessment(assessment: IAssessment, resetItems: boolean): void {
    this.assessment.set(assessment);
    this.breadcrumbSvc.setParents(buildAssessmentBreadcrumbParents(assessment, false));
    if (resetItems) {
      this.items.set(assessment.items ?? []);
      this.cloWeights.set(assessment.cloWeights ?? []);
      this.itemsDirty.set(false);
      this.cloWeightsDirty.set(false);
    }
    this.infoForm.reset({
      name: assessment.name,
      type: assessment.type ?? null,
      phase: assessment.phase ?? null,
      scheduledDate: assessment.scheduledAt ? assessment.scheduledAt.slice(0, 10) : '',
      chapterIds: [...(assessment.chapterIds ?? [])],
    });
    if (this.editable()) {
      this.infoForm.enable({ emitEvent: false });
    } else {
      this.infoForm.disable({ emitEvent: false });
    }
  }

  saveInfo(): void {
    const a = this.assessment();
    if (!a || !this.editable() || this.isSavingInfo()) return;
    this.infoForm.markAllAsTouched();
    if (this.infoForm.invalid) return;

    const v = this.infoForm.getRawValue();
    this.isSavingInfo.set(true);
    this.actionError.set(null);
    this.assessmentSvc.updateAssessment(a.id, {
      name: v.name.trim(),
      type: v.type ?? undefined,
      phase: v.phase ?? undefined,
      scheduledAt: cleanOptional(v.scheduledDate) ? `${v.scheduledDate}T00:00:00Z` : undefined,
      chapterIds: v.chapterIds ?? [],
      cloWeights: this.cloWeights(),
    }).subscribe({
      next: updated => {
        this.isSavingInfo.set(false);
        this.applyAssessment(updated, false);
        this.cloWeightsDirty.set(false);
        this.reloadSectionTotals();
        if (updated.chapterCoverage && !updated.chapterCoverage.covered) {
          this.alert.warning(
            `Đã lưu thông tin (kèm cảnh báo: chưa bao phủ ${updated.chapterCoverage.missingCloCodes.join(', ')}).`,
          );
        } else {
          this.alert.success('Đã lưu thông tin chung.');
        }
      },
      error: err => {
        this.isSavingInfo.set(false);
        this.actionError.set(toUserError(err));
      },
    });
  }

  saveItems(): void {
    const a = this.assessment();
    if (!a || !this.editable() || this.isSavingItems()) return;
    this.isSavingItems.set(true);
    this.actionError.set(null);
    this.assessmentSvc.replaceItems(a.id, { items: this.items() }).subscribe({
      next: updated => {
        this.isSavingItems.set(false);
        this.assessment.set(updated);
        this.items.set(updated.items ?? []);
        this.itemsDirty.set(false);
        this.reloadSectionTotals();
        if (updated.chapterCoverage && !updated.chapterCoverage.covered) {
          this.alert.warning(
            `Đã lưu cấu trúc câu hỏi (kèm cảnh báo: chưa bao phủ ${updated.chapterCoverage.missingCloCodes.join(', ')}).`,
          );
        } else {
          this.alert.success('Đã lưu cấu trúc câu hỏi.');
        }
      },
      error: err => {
        this.isSavingItems.set(false);
        this.actionError.set(toUserError(err));
      },
    });
  }

  lockAssessment(): void {
    const a = this.assessment();
    if (!a || !this.editable() || !this.canLockUnlock() || this.isLocking()) return;
    if (this.hasUnsavedChanges()) {
      this.alert.warning('Vui lòng lưu thay đổi trước khi khóa ma trận.');
      return;
    }
    this.nzModal.confirm({
      nzTitle: 'Khóa ma trận đánh giá',
      nzContent: 'Sau khi khóa, ma trận câu hỏi và trọng số CLO sẽ không thể thay đổi trừ khi bạn mở khóa lại. Bạn có chắc chắn muốn khóa?',
      nzOkText: 'Khóa ma trận',
      nzOkType: 'primary',
      nzOnOk: () => {
        this.isLocking.set(true);
        this.assessmentSvc.lock(a.id).subscribe({
          next: updated => {
            this.isLocking.set(false);
            this.applyAssessment(updated, true);
            this.alert.success('Đã khóa ma trận thành công.');
          },
          error: err => {
            this.isLocking.set(false);
            this.actionError.set(toUserError(err));
          },
        });
      },
    });
  }

  unlockAssessment(): void {
    const a = this.assessment();
    if (!this.canLockUnlock() || a?.status !== 'LOCKED' || this.isLocking()) {
      return;
    }
    this.nzModal.confirm({
      nzTitle: 'Mở khóa ma trận đánh giá',
      nzContent: 'Mở lại trạng thái Bản nháp để chỉnh sửa cấu trúc câu hỏi và trọng số CLO?',
      nzOkText: 'Mở khóa',
      nzOnOk: () => {
        this.isLocking.set(true);
        this.assessmentSvc.unlock(a.id).subscribe({
          next: updated => {
            this.isLocking.set(false);
            this.applyAssessment(updated, true);
            this.reloadSectionTotals();
            this.alert.success('Đã mở khóa ma trận về bản nháp.');
          },
          error: err => {
            this.isLocking.set(false);
            this.actionError.set(toUserError(err));
          },
        });
      },
    });
  }

  deleteAssessment(): void {
    const a = this.assessment();
    if (a?.status !== 'DRAFT') {
      return;
    }
    this.nzModal.confirm({
      nzTitle: 'Xóa bài đánh giá',
      nzContent: `Xác nhận xóa bài đánh giá ${a.code}? Hành động này không thể hoàn tác.`,
      nzOkText: 'Xóa',
      nzOkDanger: true,
      nzOnOk: () => {
        this.assessmentSvc.deleteAssessment(a.id).subscribe({
          next: () => {
            this.alert.success('Đã xóa bài đánh giá.');
            if (a.scope === 'SECTION' && a.sectionId) {
              this.router.navigateByUrl(this.urlConst.ASSESSMENTS_OF_SECTION(a.sectionId));
            } else {
              this.router.navigateByUrl(this.urlConst.ASSESSMENT_TEMPLATES(a.syllabusId));
            }
          },
          error: err => this.actionError.set(toUserError(err)),
        });
      },
    });
  }

  updateCloWeight(cloId: string, weight: number): void {
    const safeWeight = Number.isFinite(weight) && weight >= 0 ? weight : 0;
    const current = [...this.cloWeights()];
    const index = current.findIndex(c => c.cloId === cloId);
    if (index >= 0) {
      current[index] = { cloId, weight: safeWeight };
    } else {
      current.push({ cloId, weight: safeWeight });
    }
    this.cloWeights.set(current);
    this.cloWeightsDirty.set(true);
  }

  chapterOptionLabel(ch: ISyllabusChapter): string {
    return chapterOptionLabel(ch);
  }

  openImportItemsModal(): void {
    this.isImportItemsModalVisible.set(true);
  }

  onItemsImported(updated: IAssessment): void {
    this.applyAssessment(updated, true);
    this.reloadSectionTotals();
  }

  openCreateItemModal(): void {
    this.editingIndex.set(null);
    this.isItemModalVisible.set(true);
  }

  openEditItemModal(index: number): void {
    this.editingIndex.set(index);
    this.isItemModalVisible.set(true);
  }

  onItemSaved(item: IAssessmentItem): void {
    const index = this.editingIndex();
    const current = [...this.items()];
    if (index === null) {
      current.push(item);
    } else {
      current[index] = item;
    }
    this.items.set(current);
    this.itemsDirty.set(true);

    // Tự động đồng bộ các CLO mới xuất hiện vào cloWeights nếu chưa có
    const existingCloIds = new Set(this.cloWeights().map(c => c.cloId));
    const nextCloWeights = [...this.cloWeights()];
    let added = false;
    for (const m of item.outcomeMappings) {
      if (!existingCloIds.has(m.cloId)) {
        nextCloWeights.push({ cloId: m.cloId, weight: 0.1 });
        existingCloIds.add(m.cloId);
        added = true;
      }
    }
    if (added) {
      this.cloWeights.set(nextCloWeights);
      this.cloWeightsDirty.set(true);
    }
  }

  removeItem(index: number): void {
    if (!this.editable()) return;
    const current = this.items().filter((_, i) => i !== index);
    this.items.set(current);
    this.itemsDirty.set(true);
  }
}
