import { DecimalPipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, DestroyRef, inject, OnInit, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';
import { createPaginatedSelect } from '@builder/paginated-select.builder';
import {
  allowedLevelsForAnalytics, ANALYTICS_DIMENSION_DISPLAY, CLASSIFICATION_TYPE_LABEL, RESULT_LEVEL_LABEL,
} from '@constants/analytics-display.constant';
import { ASSESSMENT_TYPE_LABEL, toOptions } from '@constants/assessment-display.constant';
import { PLACEHOLDER } from '@constants/measurement-display.constant';
import { SystemConstant } from '@constants/system.constant';
import { AssessmentType } from '@models/assessment/assessment.model';
import { IUserError } from '@models/common/user-error.model';
import { ICourse } from '@models/course/course.model';
import { ISection } from '@models/course/section.model';
import { IAcademicYearGroup } from '@models/course/term.model';
import {
  AnalyticsDimension, CurriculumClassificationType, IAnalyticsMatrix, IAnalyticsQuery, IMatrixHeader, IMatrixMetricCell,
} from '@models/measurement/analytics.model';
import { CalculationRunResponse, ReportExportFormat, ResultLevel } from '@models/measurement/measurement.model';
import { IProgramVersion, formatProgramVersionLabel } from '@models/program/program-version.model';
import { IUser } from '@models/user/user.model';
import { AuthService } from '@services/auth/auth.service';
import { toUserError } from '@services/common/api-error.util';
import { fileNameFromDisposition, saveBlobAs } from '@services/common/import-file.util';
import { CourseService } from '@services/course/course.service';
import { EnrollmentService } from '@services/course/enrollment.service';
import {
  extractCoursesFromSections,
  filterLecturerSections,
  formatCourseOptionLabel,
  formatSectionOptionLabel,
  invalidatePaginatedSelect,
  mapProgramCoursesToCoursePage,
} from '@services/course/program-course-select.util';
import { SectionService } from '@services/course/section.service';
import { AnalyticsService } from '@services/measurement/analytics.service';
import { buildCalculationRunOptions, CalculationRunLookupMaps, clampRatioPercent } from '@services/measurement/calculation-run-display.util';
import { CalculationService } from '@services/measurement/calculation.service';
import { ProgramVersionService } from '@services/program/program-version.service';
import { CalculationRunSelectComponent } from '@component-shared/measurement/calculation-run-select/calculation-run-select.component';
import { ExportButtonsComponent } from '@component-shared/measurement/export-buttons/export-buttons.component';
import {
  AcademicYearTermSelectComponent,
  IAcademicYearTermSelection,
} from '@widget/academic-year-term-select/academic-year-term-select.component';
import { ErrorStateComponent } from '@widget/error-state/error-state.component';
import { TablePaginateComponent } from '@widget/paginate/paginate.component';
import { Paginate } from '@widget/paginate/paginate.model';
import { PaginatedSelectComponent } from '@widget/paginated-select/paginated-select.component';
import { StaleWarningComponent } from '@widget/stale-warning/stale-warning.component';
import { UnofficialLabelComponent } from '@widget/unofficial-label/unofficial-label.component';
import { NzAlertModule } from 'ng-zorro-antd/alert';
import { NzButtonModule } from 'ng-zorro-antd/button';
import { NzInputModule } from 'ng-zorro-antd/input';
import { NzRadioModule } from 'ng-zorro-antd/radio';
import { NzSelectModule } from 'ng-zorro-antd/select';
import { NzTableModule } from 'ng-zorro-antd/table';
import { ToastrService } from 'ngx-toastr';
import { catchError, debounceTime, distinctUntilChanged, EMPTY, finalize, forkJoin, map, of, Subject, switchMap } from 'rxjs';

/** Chỉ số người dùng chọn để vẽ. Đều là tỷ lệ 0-1 do backend tính sẵn trong từng ô. */
export type AnalyticsMetric = 'mean' | 'passRate' | 'passRateOfEnrolled';

export const METRIC_LABEL: Record<AnalyticsMetric, string> = {
  mean: 'Mức đạt trung bình',
  passRate: 'Tỷ lệ đạt / đủ dữ liệu',
  passRateOfEnrolled: 'Tỷ lệ đạt / ghi danh',
};

/** Bảng màu phân loại 8 ô đã kiểm định mù màu (dataviz reference palette, chế độ sáng), dùng theo thứ tự cố định. */
export const SERIES_COLORS = ['#2a78d6', '#eb6834', '#1baf7a', '#eda100', '#e87ba4', '#008300', '#6250d6', '#e34948'];

/** Biểu đồ chỉ vẽ tối đa 8 chuỗi (hàng); nhiều hơn thì đọc ở bảng để không rối mắt và không lặp màu. */
export const MAX_CHART_SERIES = 8;

/** Các chiều phân tích khả dụng cho tài khoản Giảng viên thuần túy (ẩn COHORT). */
export const LECTURER_DIMENSIONS: readonly AnalyticsDimension[] = [
  'COURSE_SECTIONS',
  'TIME_TERM',
  'ASSESSMENT_COMPONENT',
  'CURRICULUM_CLASSIFICATION',
  'COURSE_LECTURER',
  'STUDENT',
];

const PROGRAM_VERSION_DIMENSIONS: readonly AnalyticsDimension[] = [
  'TIME_TERM',
  'COHORT',
  'ASSESSMENT_COMPONENT',
  'CURRICULUM_CLASSIFICATION',
  'STUDENT',
];

const TERM_FILTER_DIMENSIONS: readonly AnalyticsDimension[] = [
  'TIME_TERM',
  'COURSE_SECTIONS',
  'COURSE_LECTURER',
  'STUDENT',
];

const SECTION_FILTER_DIMENSIONS: readonly AnalyticsDimension[] = [
  'TIME_TERM',
  'COURSE_SECTIONS',
  'ASSESSMENT_COMPONENT',
  'COURSE_LECTURER',
  'STUDENT',
];

export const ANALYTICS_DIMENSION_ICON: Record<AnalyticsDimension, string> = {
  TIME_TERM: 'fa-calendar-days',
  COURSE_SECTIONS: 'fa-users-rectangle',
  COHORT: 'fa-graduation-cap',
  ASSESSMENT_COMPONENT: 'fa-clipboard-check',
  CURRICULUM_CLASSIFICATION: 'fa-layer-group',
  COURSE_LECTURER: 'fa-chalkboard-user',
  STUDENT: 'fa-user-graduate',
};

export interface IChartBar {
  seriesIndex: number;
  label: string;
  color: string;
  /** null = chưa có dữ liệu (không vẽ như 0%). */
  value: number | null;
  cell: IMatrixMetricCell;
}

export interface IChartGroup {
  id: string;
  label: string;
  bars: IChartBar[];
}

export interface ILecturerStudentOption {
  studentId: string;
  studentCode: string;
  studentName?: string | null;
}

function trimmedNonEmpty(value?: string | null): string | null {
  const trimmed = value?.trim();
  if (trimmed) {
    return trimmed;
  }
  return null;
}

function isOutcomeHeader(h: IMatrixHeader): boolean {
  if (
    (h.passThreshold !== null && h.passThreshold !== undefined)
    || (h.bloomLevel !== null && h.bloomLevel !== undefined)
  ) {
    return true;
  }
  const code = trimmedNonEmpty(h.code);
  return code !== null && /^(PLO|PI|CLO)(?:\d|$|[\s._-])/i.test(code);
}

/** Xác định trục chứa giảng viên trong ma trận `COURSE_LECTURER` để ưu tiên hiển thị họ tên. */
export function lecturerAxisOf(res: IAnalyticsMatrix | null): 'columns' | 'rows' | null {
  if (res?.dimension !== 'COURSE_LECTURER') {
    return null;
  }
  const rowsAreOutcomes = res.rows.some(isOutcomeHeader);
  const colsAreOutcomes = res.columns.some(isOutcomeHeader);
  if (colsAreOutcomes && !rowsAreOutcomes) {
    return 'rows';
  }
  return 'columns';
}

/** Nhãn hiển thị cho giảng viên: ưu tiên họ tên (`name` khác `code`), sau đó tra từ lookup `fullName`, rồi mới fallback `code`/`id`. */
export function lecturerHeaderLabel(h: IMatrixHeader, nameLookup?: ReadonlyMap<string, string>): string {
  const code = trimmedNonEmpty(h.code);
  const name = trimmedNonEmpty(h.name);
  if (name && name !== code) {
    return name;
  }
  const lookedUp = trimmedNonEmpty(nameLookup?.get(h.id))
    ?? (code ? trimmedNonEmpty(nameLookup?.get(code)) : null);
  if (lookedUp) {
    return lookedUp;
  }
  return name ?? code ?? h.id;
}

/** Nhãn hiển thị của một tiêu đề hàng/cột: mã, rồi tên, rồi ID (bỏ qua chuỗi rỗng). */
export function headerLabel(h: IMatrixHeader): string {
  return [h.code, h.name].find((v): v is string => !!v) ?? h.id;
}

function splitList(text: string): string[] {
  return text.split(/[,;\s]+/).map(s => s.trim()).filter(s => s.length > 0);
}

@Component({
  selector: 'app-analytics-page',
  imports: [
    FormsModule, DecimalPipe, NzAlertModule, NzButtonModule, NzInputModule,
    NzRadioModule, NzSelectModule, NzTableModule,
    CalculationRunSelectComponent, ExportButtonsComponent,
    AcademicYearTermSelectComponent, ErrorStateComponent, PaginatedSelectComponent, StaleWarningComponent, TablePaginateComponent,
    UnofficialLabelComponent,
  ],
  templateUrl: './analytics-page.component.html',
  styleUrl: './analytics-page.component.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AnalyticsPageComponent implements OnInit {
  private readonly destroyRef = inject(DestroyRef);
  private readonly authSvc = inject(AuthService);
  private readonly analyticsSvc = inject(AnalyticsService);
  private readonly programVersionSvc = inject(ProgramVersionService);
  private readonly courseSvc = inject(CourseService);
  private readonly sectionSvc = inject(SectionService);
  private readonly enrollmentSvc = inject(EnrollmentService);
  private readonly calcSvc = inject(CalculationService);
  private readonly toastr = inject(ToastrService);

  private readonly role = SystemConstant.MNG_ROLE;
  readonly isAdmin = this.authSvc.hasAnyRole([this.role.ADMIN]);
  readonly isGlobal = this.authSvc.isGlobalAnalyticsReader();
  readonly isFacultyManager = this.authSvc.isFacultyManager();
  readonly isFacultyScoped = this.authSvc.isFacultyManagerScoped();
  readonly isLecturerOnly = this.authSvc.isLecturerOnly();
  readonly isLecturer = this.isLecturerOnly;
  readonly canAnalyzeProgramScope = this.authSvc.canAccessProgramScope();
  readonly canLoadLecturers = this.isAdmin || this.isFacultyManager;
  readonly canAccessAnalytics = this.canAnalyzeProgramScope || this.isLecturerOnly;
  readonly scopedFacultyId = this.authSvc.getScopedFacultyId();
  readonly currentUserId = this.authSvc.getUserId();
  readonly currentUserName = this.authSvc.getNameOfLogin?.() || this.authSvc.getUsername?.() || '';

  protected readonly dimensionDisplay = ANALYTICS_DIMENSION_DISPLAY;
  protected readonly dimensionIcons = ANALYTICS_DIMENSION_ICON;
  readonly availableDimensions: readonly AnalyticsDimension[] = this.canAnalyzeProgramScope
    ? (Object.keys(ANALYTICS_DIMENSION_DISPLAY) as AnalyticsDimension[])
    : this.isLecturerOnly
      ? LECTURER_DIMENSIONS
      : [];
  protected readonly roleScopeBadge: { label: string; icon: string; tone: 'sky' | 'indigo' | 'emerald' | 'slate'; } =
    this.isGlobal
      ? { label: 'Phạm vi: Toàn hệ thống', icon: 'fa-globe', tone: 'sky' }
      : this.isFacultyManager
        ? { label: 'Phạm vi: Khoa phụ trách', icon: 'fa-building-columns', tone: 'indigo' }
        : this.isLecturerOnly
          ? { label: 'Phạm vi: Lớp học phần phụ trách', icon: 'fa-chalkboard-user', tone: 'emerald' }
          : { label: 'Chưa được cấp quyền phân tích', icon: 'fa-lock', tone: 'slate' };
  readonly availableClassificationOptions = this.canAnalyzeProgramScope
    ? toOptions(CLASSIFICATION_TYPE_LABEL)
    : toOptions(CLASSIFICATION_TYPE_LABEL).filter(o => o.value === 'BLOOM_LEVEL');
  protected readonly classificationOptions = this.availableClassificationOptions;
  protected readonly assessmentTypeOptions = toOptions(ASSESSMENT_TYPE_LABEL);
  protected readonly metricOptions = toOptions(METRIC_LABEL);
  protected readonly placeholder = PLACEHOLDER;
  protected readonly maxSeries = MAX_CHART_SERIES;
  protected readonly headerLabel = headerLabel;
  protected readonly lecturerAxisOf = lecturerAxisOf;
  protected readonly formatProgramVersionLabel = formatProgramVersionLabel;
  protected readonly formatCourseOptionLabel = formatCourseOptionLabel;
  protected readonly formatSectionOptionLabel = formatSectionOptionLabel;

  // Danh mục cho bộ lọc (paginated select infinite scroll + runs)
  readonly runs = signal<CalculationRunResponse[]>([]);
  readonly loadingRuns = signal(false);
  readonly lecturers = signal<IUser[]>([]);
  readonly loadingLecturers = signal(false);
  private lecturersLoaded = false;

  readonly lecturerStudentOptions = signal<ILecturerStudentOption[]>([]);
  readonly loadingLecturerStudents = signal(false);
  /** Lỗi tải danh sách sinh viên (403/404/lỗi máy chủ): hiện rõ dưới ô lọc, phần analytics còn lại vẫn chạy. */
  readonly lecturerStudentsError = signal<IUserError | null>(null);
  readonly selectedStudentIds = signal<string[]>([]);

  // Tham số truy vấn
  readonly dimension = signal<AnalyticsDimension>(
    this.availableDimensions.includes('COURSE_SECTIONS')
      ? 'COURSE_SECTIONS'
      : (this.availableDimensions[0] ?? 'COURSE_SECTIONS'),
  );
  readonly programVersionId = signal<string | null>(null);
  readonly courseId = signal<string | null>(null);
  readonly selectedAcademicYear = signal<string | null>(null);
  readonly termIds = signal<string[]>([]);
  readonly groupedTerms = signal<IAcademicYearGroup[]>([]);
  readonly sectionIds = signal<string[]>([]);
  readonly level = signal<ResultLevel | null>(null);
  readonly runId = signal<string | null>(null);
  readonly cohortsText = signal('');
  readonly assessmentTypes = signal<AssessmentType[]>([]);
  readonly classificationType = signal<CurriculumClassificationType>(
    this.isLecturerOnly ? 'BLOOM_LEVEL' : 'PLO_CATEGORY',
  );
  readonly availableLevelOptions = computed(() => {
    const dim = this.dimension();
    const cls = this.effectiveClassificationType();
    return allowedLevelsForAnalytics(dim, cls, this.canAnalyzeProgramScope, {
      hasProgramVersion: this.showProgramVersionFilter() && Boolean(this.programVersionId()),
      hasCourseOrSection: (this.showCourseFilter() && Boolean(this.courseId()))
        || (this.showSectionFilter() && this.sectionIds().length > 0),
    }).map(value => ({ value, label: RESULT_LEVEL_LABEL[value] }));
  });
  readonly showLevelFilter = computed(() => this.availableLevelOptions().length > 1);
  readonly fixedLevelLabel = computed(() => {
    const opts = this.availableLevelOptions();
    return opts.length === 1 ? opts[0].label : null;
  });
  readonly effectiveClassificationType = computed<CurriculumClassificationType>(
    () => (this.isLecturerOnly ? 'BLOOM_LEVEL' : this.classificationType()),
  );
  readonly showProgramVersionFilter = computed(
    () => this.canAnalyzeProgramScope && PROGRAM_VERSION_DIMENSIONS.includes(this.dimension()),
  );
  readonly showCourseFilter = computed(() => {
    const dim = this.dimension();
    if (dim === 'COHORT') {
      return false;
    }
    return dim !== 'CURRICULUM_CLASSIFICATION' || this.effectiveClassificationType() === 'BLOOM_LEVEL';
  });
  readonly showTermFilter = computed(() => {
    const dim = this.dimension();
    return TERM_FILTER_DIMENSIONS.includes(dim)
      || (dim === 'CURRICULUM_CLASSIFICATION' && this.effectiveClassificationType() === 'COURSE_TYPE');
  });
  readonly showSectionFilter = computed(() => {
    const dim = this.dimension();
    return SECTION_FILTER_DIMENSIONS.includes(dim)
      || (dim === 'CURRICULUM_CLASSIFICATION' && this.effectiveClassificationType() === 'BLOOM_LEVEL');
  });
  readonly showCohortsFilter = computed(() => {
    if (!this.canAnalyzeProgramScope) {
      return false;
    }
    const dim = this.dimension();
    return dim === 'COHORT'
      || dim === 'STUDENT'
      || (dim === 'CURRICULUM_CLASSIFICATION' && this.effectiveClassificationType() === 'PLO_CATEGORY');
  });
  readonly showSubjectFilter = computed(() => this.dimension() !== 'CURRICULUM_CLASSIFICATION');
  readonly levelPlaceholder = computed(() => {
    const opts = this.availableLevelOptions();
    return opts.length === 1 ? `${opts[0].label} (mặc định của chiều)` : 'Mặc định của chiều';
  });
  readonly subjectFilterLabel = computed(() => {
    const codes = this.availableLevelOptions()
      .map(o => o.value)
      .filter((v): v is 'PLO' | 'PI' | 'CLO' => v === 'PLO' || v === 'PI' || v === 'CLO');
    const unique = Array.from(new Set(codes));
    return unique.length > 0 ? `Chuẩn (${unique.join(' / ')})` : 'Chuẩn (CLO)';
  });
  readonly subjectFilterPlaceholder = computed(() => {
    const codes = this.availableLevelOptions()
      .map(o => o.value)
      .filter((v): v is 'PLO' | 'PI' | 'CLO' => v === 'PLO' || v === 'PI' || v === 'CLO');
    const unique = Array.from(new Set(codes));
    if (unique.includes('PLO') && unique.includes('PI')) {
      return 'Ví dụ: PLO1, PI1.2';
    }
    if (unique.includes('PI')) {
      return 'Ví dụ: PI1.2, CLO1';
    }
    return 'Ví dụ: CLO1, CLO2';
  });
  readonly selectedLecturerIds = signal<string[]>([]);
  readonly lecturerIdsText = signal('');
  readonly studentIdsText = signal('');
  readonly studentSearch = signal('');
  readonly studentPage = signal(0);
  readonly studentSize = signal(20);
  readonly studentPageConfig = computed(() => {
    const res = this.result();
    const total = res?.totalElements ?? res?.columns.length ?? 0;
    const limit = res?.size ?? this.studentSize();
    const currentPage = (res?.page ?? this.studentPage()) + 1;
    return new Paginate<unknown>(
      currentPage,
      Math.max(1, Math.ceil(total / limit)),
      total,
      limit,
      res?.columns ?? [],
    );
  });
  readonly subjectIdsText = signal('');
  readonly passedFilter = signal<'ALL' | 'true' | 'false'>('ALL');

  private readonly scopeRequirements = computed<{
    pv: boolean;
    course: boolean;
    section: boolean;
    message: string | null;
  }>(() => {
    const dim = this.dimension();
    const cls = this.effectiveClassificationType();
    const hasPv = this.showProgramVersionFilter() && Boolean(this.programVersionId());
    const hasCourse = this.showCourseFilter() && Boolean(this.courseId());
    const hasSection = this.showSectionFilter() && this.sectionIds().length > 0;
    const hasCourseOrSection = hasCourse || hasSection;
    const lvl = this.level();

    if (this.isLecturerOnly) {
      if (dim === 'COURSE_LECTURER' && !this.currentUserId) {
        return {
          pv: false,
          course: !hasSection,
          section: !hasCourse,
          message: 'Không xác định được tài khoản giảng viên hiện tại để phân tích.',
        };
      }
      if (dim === 'CURRICULUM_CLASSIFICATION') {
        return {
          pv: false,
          course: true,
          section: false,
          message: hasCourse ? null : 'Vui lòng chọn Học phần bạn phụ trách trước khi phân tích theo mức Bloom.',
        };
      }
      return {
        pv: false,
        course: !hasSection,
        section: !hasCourse,
        message: hasCourseOrSection
          ? null
          : 'Vui lòng chọn ít nhất một Học phần hoặc Lớp học phần bạn phụ trách trước khi phân tích.',
      };
    }

    if (dim === 'COHORT') {
      return {
        pv: true,
        course: false,
        section: false,
        message: hasPv ? null : 'Vui lòng chọn Phiên bản CTĐT trước khi phân tích theo khóa.',
      };
    }

    if (dim === 'CURRICULUM_CLASSIFICATION') {
      if (cls === 'PLO_CATEGORY' || cls === 'COURSE_TYPE') {
        return {
          pv: true,
          course: false,
          section: false,
          message: hasPv ? null : 'Vui lòng chọn Phiên bản CTĐT trước khi phân tích theo phân loại này.',
        };
      }
      if (this.isFacultyScoped) {
        return {
          pv: !hasCourse,
          course: !hasPv,
          section: false,
          message: (hasPv || hasCourse)
            ? null
            : 'Vui lòng chọn Phiên bản CTĐT hoặc Học phần thuộc Khoa bạn quản lý trước khi phân tích.',
        };
      }
      return { pv: false, course: false, section: false, message: null };
    }

    if (dim === 'COURSE_SECTIONS' || dim === 'COURSE_LECTURER') {
      if (this.isFacultyScoped) {
        return {
          pv: false,
          course: true,
          section: false,
          message: hasCourse ? null : 'Vui lòng chọn Học phần thuộc Khoa bạn quản lý trước khi phân tích.',
        };
      }
      return {
        pv: false,
        course: !hasSection,
        section: !hasCourse,
        message: hasCourseOrSection ? null : 'Vui lòng chọn Học phần hoặc Lớp học phần trước khi phân tích.',
      };
    }

    if (dim === 'ASSESSMENT_COMPONENT') {
      return {
        pv: !hasCourse,
        course: !hasPv,
        section: false,
        message: (hasPv || hasCourse)
          ? null
          : 'Vui lòng chọn Phiên bản CTĐT hoặc Học phần trước khi phân tích theo thành phần đánh giá.',
      };
    }

    // TIME_TERM & STUDENT
    if (this.isFacultyScoped) {
      if (lvl === 'PLO' || lvl === 'PI') {
        return {
          pv: true,
          course: false,
          section: false,
          message: hasPv ? null : `Vui lòng chọn Phiên bản CTĐT khi phân tích ở cấp ${lvl}.`,
        };
      }
      if (lvl === 'CLO') {
        return {
          pv: false,
          course: true,
          section: false,
          message: hasCourse ? null : 'Vui lòng chọn Học phần thuộc Khoa bạn quản lý khi phân tích ở cấp CLO.',
        };
      }
      return {
        pv: !hasCourse,
        course: !hasPv,
        section: false,
        message: (hasPv || hasCourse)
          ? null
          : 'Vui lòng chọn Phiên bản CTĐT hoặc Học phần thuộc Khoa bạn quản lý trước khi phân tích.',
      };
    }

    if (lvl === 'PLO' || lvl === 'PI') {
      return {
        pv: true,
        course: false,
        section: false,
        message: hasPv ? null : `Vui lòng chọn Phiên bản CTĐT khi phân tích ở cấp ${lvl}.`,
      };
    }
    if (lvl === 'CLO') {
      return {
        pv: false,
        course: !hasSection,
        section: !hasCourse,
        message: hasCourseOrSection ? null : 'Vui lòng chọn Học phần hoặc Lớp học phần khi phân tích ở cấp CLO.',
      };
    }
    return {
      pv: !hasCourseOrSection,
      course: !hasPv && !hasSection,
      section: !hasPv && !hasCourse,
      message: (hasPv || hasCourseOrSection)
        ? null
        : 'Vui lòng chọn ít nhất một phạm vi: Phiên bản CTĐT, Học phần hoặc Lớp học phần.',
    };
  });

  readonly scopeValidationMessage = computed<string | null>(() => this.scopeRequirements().message);

  readonly canSubmitQuery = computed(
    () => this.canAccessAnalytics
      && this.availableDimensions.includes(this.dimension())
      && this.scopeValidationMessage() === null,
  );

  readonly isProgramVersionRequired = computed(() => this.scopeRequirements().pv);
  readonly isCourseRequired = computed(() => this.scopeRequirements().course);
  readonly isSectionRequired = computed(() => this.scopeRequirements().section);

  readonly selectedRun = computed<CalculationRunResponse | null>(() => {
    const id = this.runId();
    return id ? (this.runs().find(r => r.id === id) ?? null) : null;
  });

  readonly allowedTermIds = computed<string[] | null>(() => {
    const runTermId = this.selectedRun()?.scopeRef?.termId;
    return runTermId ? [runTermId] : null;
  });

  readonly pvSelect = createPaginatedSelect<IProgramVersion>({
    fetchPage: ({ page, size, search }) => {
      const runPvId = this.selectedRun()?.programVersionId;
      return this.programVersionSvc
        .getProgramVersions(page, size, undefined, this.scopedFacultyId, undefined, undefined, search)
        .pipe(
          map(res => (runPvId
            ? { ...res, content: (res.content ?? []).filter(pv => pv.id === runPvId) }
            : res)),
        );
    },
    getId: pv => pv.id,
    fetchById: id => this.programVersionSvc.getProgramVersionById(id),
  });

  readonly courseSelect = createPaginatedSelect<ICourse>({
    fetchPage: ({ page, size, search }) => {
      const run = this.selectedRun();
      const runSectionIds = run?.scopeRef?.sectionIds ?? [];
      const runCourseIds = run?.scopeRef?.courseIds ?? [];
      const runTermId = run?.scopeRef?.termId;
      const effectivePvId = this.showProgramVersionFilter()
        ? (this.programVersionId() ?? run?.programVersionId ?? null)
        : null;

      if (this.isLecturerOnly) {
        return this.sectionSvc.getSections(runTermId, undefined, undefined, 0, 100).pipe(
          map(res => {
            let list = filterLecturerSections(res.content ?? [], this.currentUserId);
            if (runSectionIds.length > 0) {
              list = list.filter(s => runSectionIds.includes(s.id));
            }
            if (runCourseIds.length > 0) {
              list = list.filter(s => runCourseIds.includes(s.courseId));
            }
            return extractCoursesFromSections(list, search);
          }),
        );
      }

      if (runSectionIds.length > 0) {
        return this.sectionSvc
          .getSections(runTermId, undefined, undefined, 0, 100, effectivePvId ?? undefined)
          .pipe(
            map(res => {
              let list = (res.content ?? []).filter(s => runSectionIds.includes(s.id));
              if (runCourseIds.length > 0) {
                list = list.filter(s => runCourseIds.includes(s.courseId));
              }
              return extractCoursesFromSections(list, search);
            }),
          );
      }

      if (runCourseIds.length > 0) {
        const courses$ = effectivePvId
          ? this.courseSvc
            .getProgramCourses(effectivePvId, undefined, undefined, undefined, search, 0, 100)
            .pipe(map(mapProgramCoursesToCoursePage))
          : (this.scopedFacultyId
            ? this.courseSvc.getCourses(0, 100, search, this.scopedFacultyId)
            : this.courseSvc.getCourses(0, 100, search));
        return courses$.pipe(
          map(res => ({
            ...res,
            content: (res.content ?? []).filter(c => runCourseIds.includes(c.id)),
          })),
        );
      }

      if (effectivePvId) {
        return this.courseSvc
          .getProgramCourses(effectivePvId, undefined, undefined, undefined, search, page, size)
          .pipe(map(mapProgramCoursesToCoursePage));
      }
      return this.scopedFacultyId
        ? this.courseSvc.getCourses(page, size, search, this.scopedFacultyId)
        : this.courseSvc.getCourses(page, size, search);
    },
    getId: c => c.id,
    fetchById: id => this.courseSvc.getCourseById(id),
  });

  readonly sectionSelect = createPaginatedSelect<ISection>({
    fetchPage: ({ page, size, search }) => {
      const run = this.selectedRun();
      const runSectionIds = run?.scopeRef?.sectionIds ?? [];
      const runCourseIds = run?.scopeRef?.courseIds ?? [];
      const runTermId = run?.scopeRef?.termId;
      const selectedTerms = this.showTermFilter() ? this.termIds() : [];
      const singleTermId = selectedTerms.length === 1
        ? selectedTerms[0]
        : (selectedTerms.length === 0 ? runTermId : undefined);
      const academicYear = singleTermId
        ? undefined
        : (this.showTermFilter() ? (this.selectedAcademicYear() ?? undefined) : undefined);
      const pvId = this.showProgramVersionFilter()
        ? (this.programVersionId() ?? run?.programVersionId ?? undefined)
        : undefined;
      const effectiveCourseId = this.showCourseFilter() ? (this.courseId() ?? undefined) : undefined;
      const fetchSize = runSectionIds.length > 0 || runCourseIds.length > 0 || selectedTerms.length > 1
        ? Math.max(size, 100)
        : size;

      const req$ = academicYear
        ? this.sectionSvc.getSections(singleTermId, effectiveCourseId, search, page, fetchSize, pvId, academicYear)
        : this.sectionSvc.getSections(singleTermId, effectiveCourseId, search, page, fetchSize, pvId);

      return req$.pipe(
        map(res => {
          let list = res.content ?? [];
          if (runSectionIds.length > 0) {
            list = list.filter(s => runSectionIds.includes(s.id));
          }
          if (runCourseIds.length > 0) {
            list = list.filter(s => runCourseIds.includes(s.courseId));
          }
          if (selectedTerms.length > 1) {
            list = list.filter(s => selectedTerms.includes(s.termId));
          }
          if (this.isLecturerOnly) {
            list = filterLecturerSections(list, this.currentUserId);
          }
          return { ...res, content: list };
        }),
      );
    },
    getId: s => s.id,
    fetchById: id => (this.sectionSvc.getSection ? this.sectionSvc.getSection(id) : EMPTY),
  });

  private readonly studentSearchSubject$ = new Subject<string>();
  private readonly runsReload$ = new Subject<string | null>();

  private readonly runLookups = computed<CalculationRunLookupMaps>(() => ({
    programVersions: new Map(this.pvSelect.options().map(pv => [pv.id, formatProgramVersionLabel(pv)])),
    sections: new Map(this.sectionSelect.options().map(s => [s.id, s.code])),
    terms: new Map(this.groupedTerms().flatMap(g => g.terms.map(t => [t.id, t.code] as const))),
    courses: new Map(this.courseSelect.options().map(c => [c.id, c.code])),
  }));

  readonly runOptions = computed(() => buildCalculationRunOptions(
    this.runs(),
    {
      programVersionId: this.showProgramVersionFilter() ? this.programVersionId() : null,
      courseId: this.showCourseFilter() ? this.courseId() : null,
      termIds: this.showTermFilter() ? this.termIds() : [],
      sectionIds: this.showSectionFilter() ? this.sectionIds() : [],
      cohorts: this.showCohortsFilter() ? splitList(this.cohortsText()) : [],
    },
    this.runLookups(),
  ));

  // Kết quả
  readonly metric = signal<AnalyticsMetric>('mean');
  readonly loading = signal(false);
  readonly exportingFormat = signal<ReportExportFormat | null>(null);
  readonly exporting = computed(() => this.exportingFormat() !== null);
  readonly error = signal<IUserError | null>(null);
  readonly result = signal<IAnalyticsMatrix | null>(null);

  readonly isEmpty = computed(() => {
    const res = this.result();
    return !!res && (res.rows.length === 0 || res.columns.length === 0);
  });

  private readonly lecturerNameLookup = computed<ReadonlyMap<string, string>>(() => {
    const mapByKey = new Map<string, string>();
    for (const lec of this.lecturers()) {
      const fullName = trimmedNonEmpty(lec.fullName);
      if (!fullName) {
        continue;
      }
      mapByKey.set(lec.id, fullName);
      const username = trimmedNonEmpty(lec.username);
      if (username) {
        mapByKey.set(username, fullName);
      }
    }
    return mapByKey;
  });

  /** Nhóm theo cột (CLO/PI/PLO…), mỗi nhóm có một thanh cho mỗi hàng (lớp, học kỳ, khóa…). */
  readonly chartGroups = computed<IChartGroup[]>(() => {
    const res = this.result();
    if (!res) {
      return [];
    }
    const metric = this.metric();
    const rows = res.rows.slice(0, MAX_CHART_SERIES);
    return res.columns.map((col, colIndex) => ({
      id: col.id,
      label: this.columnHeaderLabel(col, res),
      bars: rows.map((row, rowIndex) => {
        const cell = res.matrix[rowIndex]?.[colIndex];
        return {
          seriesIndex: rowIndex,
          label: this.rowHeaderLabel(row, res),
          color: SERIES_COLORS[rowIndex],
          value: cell ? cell[metric] : null,
          cell,
        };
      }),
    }));
  });

  readonly legend = computed(() => {
    const res = this.result();
    return (res?.rows ?? []).slice(0, MAX_CHART_SERIES).map((row, i) => ({
      id: row.id,
      label: res ? this.rowHeaderLabel(row, res) : headerLabel(row),
      color: SERIES_COLORS[i],
    }));
  });

  ngOnInit(): void {
    this.studentSearchSubject$
      .pipe(
        map(q => q.trim()),
        debounceTime(300),
        distinctUntilChanged(),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe(() => {
        this.studentPage.set(0);
        if (this.dimension() === 'STUDENT' && this.canSubmitQuery()) {
          this.analyze();
        }
      });

    this.runsReload$
      .pipe(
        switchMap(pvId => {
          this.loadingRuns.set(true);
          const effectivePvId = this.isLecturerOnly ? undefined : (pvId ?? undefined);
          return this.calcSvc.getCalculationRuns(effectivePvId, 0, 20).pipe(
            map(res => (res.content ?? []).filter(r => r.status === 'SUCCESS' && (!this.isLecturerOnly || r.scope === 'SECTION'))),
            catchError(() => of([])),
            finalize(() => this.loadingRuns.set(false)),
          );
        }),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe(list => {
        this.runs.set(list);
        this.reconcileSelectedRun();
      });

    this.loadLookups();
  }

  private loadLookups(): void {
    if (!this.canAccessAnalytics) {
      return;
    }
    this.runsReload$.next(null);
  }

  private reconcileSelectedRun(): void {
    const current = this.runId();
    if (!current || this.runs().length === 0) {
      return;
    }
    if (!this.runOptions().some(opt => opt.id === current)) {
      this.runId.set(null);
    }
  }

  onProgramVersionChange(pvId: string | null): void {
    if (!this.canAnalyzeProgramScope) {
      return;
    }
    this.programVersionId.set(pvId);
    this.pvSelect.syncSelected(pvId);
    this.courseId.set(null);
    this.courseSelect.syncSelected(null);
    invalidatePaginatedSelect(this.courseSelect);
    this.sectionIds.set([]);
    this.sectionSelect.syncSelected([]);
    invalidatePaginatedSelect(this.sectionSelect);
    this.runsReload$.next(pvId);
    this.reconcileLevel();
    this.reconcileSelectedRun();
    this.studentPage.set(0);
  }

  onCourseChange(courseId: string | null): void {
    this.courseId.set(courseId);
    this.courseSelect.syncSelected(courseId);
    this.sectionIds.set([]);
    this.sectionSelect.syncSelected([]);
    invalidatePaginatedSelect(this.sectionSelect);
    this.clearLecturerStudentCache();
    this.reconcileLevel();
    this.reconcileSelectedRun();
    this.studentPage.set(0);
  }

  onTermIdsChange(termIds: string[]): void {
    const ids = termIds ?? [];
    this.termIds.set(ids);
    const knownSections = new Map(this.sectionSelect.options().map(s => [s.id, s]));
    const currentSectionIds = this.sectionIds();
    let nextSectionIds = currentSectionIds;

    if (ids.length > 0) {
      nextSectionIds = currentSectionIds.filter(id => {
        const sec = knownSections.get(id);
        return Boolean(sec && ids.includes(sec.termId));
      });
    } else if (this.selectedAcademicYear()) {
      const year = this.selectedAcademicYear();
      const yearTermIds = this.groupedTerms().find(g => g.academicYear === year)?.terms.map(t => t.id) ?? [];
      nextSectionIds = yearTermIds.length > 0
        ? currentSectionIds.filter(id => {
          const sec = knownSections.get(id);
          return Boolean(sec && yearTermIds.includes(sec.termId));
        })
        : [];
    }

    this.sectionIds.set(nextSectionIds);
    invalidatePaginatedSelect(this.sectionSelect);
    if (nextSectionIds.length > 0) {
      const keptSections = nextSectionIds
        .map(id => knownSections.get(id))
        .filter((s): s is ISection => Boolean(s));
      if (keptSections.length > 0) {
        this.sectionSelect.pinItems(keptSections);
      }
      this.sectionSelect.syncSelected(nextSectionIds);
    } else {
      this.sectionSelect.syncSelected([]);
    }
    this.clearLecturerStudentCache();
    this.reconcileSelectedRun();
    this.studentPage.set(0);
  }

  onTermSelectionChange(sel: IAcademicYearTermSelection): void {
    this.selectedAcademicYear.set(sel.academicYear);
    this.onTermIdsChange(sel.termIds);
  }

  onSectionIdsChange(sectionIds: string[]): void {
    const ids = sectionIds ?? [];
    this.sectionIds.set(ids);
    this.sectionSelect.syncSelected(ids);
    this.clearLecturerStudentCache();
    this.reconcileLevel();
    this.reconcileSelectedRun();
    this.studentPage.set(0);
  }

  onRunIdChange(runId: string | null): void {
    this.runId.set(runId);
    const run = runId ? (this.runs().find(r => r.id === runId) ?? null) : null;
    if (run) {
      const runSectionIds = run.scopeRef?.sectionIds ?? [];
      if (runSectionIds.length > 0 && this.sectionIds().length > 0) {
        this.sectionIds.set(this.sectionIds().filter(id => runSectionIds.includes(id)));
      }
      const runCourseIds = run.scopeRef?.courseIds ?? [];
      if (runCourseIds.length > 0 && this.courseId() && !runCourseIds.includes(this.courseId()!)) {
        this.courseId.set(null);
      }
      const runTermId = run.scopeRef?.termId;
      if (runTermId && this.termIds().length > 0) {
        this.termIds.set(this.termIds().includes(runTermId) ? [runTermId] : []);
      }
      if (
        this.canAnalyzeProgramScope
        && run.programVersionId
        && this.programVersionId()
        && this.programVersionId() !== run.programVersionId
      ) {
        this.programVersionId.set(null);
      }
    }
    if (this.canAnalyzeProgramScope) {
      invalidatePaginatedSelect(this.pvSelect);
      this.pvSelect.syncSelected(this.programVersionId());
    }
    invalidatePaginatedSelect(this.courseSelect);
    this.courseSelect.syncSelected(this.courseId());
    invalidatePaginatedSelect(this.sectionSelect);
    this.sectionSelect.syncSelected(this.sectionIds());
    this.clearLecturerStudentCache();
    this.reconcileLevel();
    this.studentPage.set(0);
  }

  private clearLecturerStudentCache(): void {
    this.selectedStudentIds.set([]);
    this.lecturerStudentOptions.set([]);
  }

  onCohortsChange(text: string): void {
    this.cohortsText.set(text);
    this.reconcileSelectedRun();
  }

  onStudentSearchChange(keyword: string): void {
    this.studentSearch.set(keyword);
    this.studentSearchSubject$.next(keyword);
  }

  onStudentPageChange(page1Indexed: number): void {
    this.studentPage.set(Math.max(0, page1Indexed - 1));
    this.analyze();
  }

  onStudentSizeChange(newSize: number): void {
    this.studentSize.set(newSize);
    this.studentPage.set(0);
    this.analyze();
  }

  onStudentPaginateChange(cfg: Paginate<unknown>): void {
    if (cfg.limit !== this.studentSize()) {
      this.onStudentSizeChange(cfg.limit);
      return;
    }
    this.onStudentPageChange(cfg.currentPage);
  }

  private reconcileLevel(): void {
    const current = this.level();
    if (current && !this.availableLevelOptions().some(o => o.value === current)) {
      this.level.set(null);
    }
  }

  private syncFilterSelectsOnContextChange(
    prevShowPv: boolean,
    prevShowCourse: boolean,
    prevShowTerm: boolean,
  ): void {
    if (prevShowPv !== this.showProgramVersionFilter() && this.courseSelect.initialized()) {
      invalidatePaginatedSelect(this.courseSelect);
      this.courseSelect.syncSelected(this.courseId());
    }
    if (
      (prevShowPv !== this.showProgramVersionFilter()
        || prevShowCourse !== this.showCourseFilter()
        || prevShowTerm !== this.showTermFilter())
      && this.sectionSelect.initialized()
    ) {
      invalidatePaginatedSelect(this.sectionSelect);
      this.sectionSelect.syncSelected(this.sectionIds());
    }
  }

  onClassificationTypeChange(type: CurriculumClassificationType): void {
    const prevShowPv = this.showProgramVersionFilter();
    const prevShowCourse = this.showCourseFilter();
    const prevShowTerm = this.showTermFilter();
    this.classificationType.set(type);
    this.syncFilterSelectsOnContextChange(prevShowPv, prevShowCourse, prevShowTerm);
    this.reconcileLevel();
    this.reconcileSelectedRun();
  }

  selectDimension(dimension: AnalyticsDimension): void {
    if (!this.availableDimensions.includes(dimension)) {
      return;
    }
    const prevShowPv = this.showProgramVersionFilter();
    const prevShowCourse = this.showCourseFilter();
    const prevShowTerm = this.showTermFilter();
    this.dimension.set(dimension);
    if (this.isLecturerOnly && dimension === 'CURRICULUM_CLASSIFICATION') {
      this.classificationType.set('BLOOM_LEVEL');
    }
    this.syncFilterSelectsOnContextChange(prevShowPv, prevShowCourse, prevShowTerm);
    this.reconcileLevel();
    this.reconcileSelectedRun();
    this.studentPage.set(0);
    this.result.set(null);
    this.error.set(null);
  }

  resetFilters(): void {
    this.programVersionId.set(null);
    this.pvSelect.syncSelected(null);
    if (this.canAnalyzeProgramScope) {
      invalidatePaginatedSelect(this.pvSelect);
    }
    this.courseId.set(null);
    this.courseSelect.syncSelected(null);
    invalidatePaginatedSelect(this.courseSelect);
    this.selectedAcademicYear.set(null);
    this.termIds.set([]);
    this.sectionIds.set([]);
    this.sectionSelect.syncSelected([]);
    invalidatePaginatedSelect(this.sectionSelect);
    this.level.set(null);
    this.runId.set(null);
    this.cohortsText.set('');
    this.assessmentTypes.set([]);
    this.classificationType.set(this.isLecturerOnly ? 'BLOOM_LEVEL' : 'PLO_CATEGORY');
    this.selectedLecturerIds.set([]);
    this.lecturerIdsText.set('');
    this.studentIdsText.set('');
    this.clearLecturerStudentCache();
    this.studentSearch.set('');
    this.studentPage.set(0);
    this.subjectIdsText.set('');
    this.passedFilter.set('ALL');
    this.error.set(null);
    if (this.canAccessAnalytics) {
      this.runsReload$.next(null);
    }
  }

  /** Gom tham số đang chọn. Trường chỉ dùng cho một chiều hoặc đang ẩn theo chiều/phạm vi thì không gửi. */
  buildQuery(): IAnalyticsQuery {
    const dimension = this.dimension();
    const rawLevel = this.level();
    const hasCourseOrSection = (this.showCourseFilter() && Boolean(this.courseId()))
      || (this.showSectionFilter() && this.sectionIds().length > 0);
    const fixedTimeTermClo = dimension === 'TIME_TERM'
      && !this.showLevelFilter()
      && hasCourseOrSection
      && this.showProgramVersionFilter()
      && Boolean(this.programVersionId());
    const allowedLevel = this.showLevelFilter()
      ? (rawLevel && this.availableLevelOptions().some(o => o.value === rawLevel) ? rawLevel : undefined)
      : (fixedTimeTermClo ? 'CLO' : undefined);
    const query: IAnalyticsQuery = {
      dimension,
      programVersionId: this.showProgramVersionFilter() ? (this.programVersionId() ?? undefined) : undefined,
      courseId: this.showCourseFilter() ? (this.courseId() ?? undefined) : undefined,
      termIds: this.showTermFilter() ? this.termIds() : undefined,
      sectionIds: this.showSectionFilter() ? this.sectionIds() : undefined,
      level: allowedLevel,
      runId: this.runId() ?? undefined,
    };
    if (this.showCohortsFilter()) {
      query.cohorts = splitList(this.cohortsText());
    }
    if (dimension === 'ASSESSMENT_COMPONENT') {
      query.assessmentTypes = this.assessmentTypes();
    }
    if (dimension === 'CURRICULUM_CLASSIFICATION') {
      query.classificationType = this.effectiveClassificationType();
    } else {
      const subjectIds = splitList(this.subjectIdsText());
      if (subjectIds.length > 0) {
        query.subjectIds = subjectIds;
      }
    }
    if (dimension === 'COURSE_LECTURER') {
      if (this.isLecturerOnly) {
        if (this.currentUserId) {
          query.lecturerIds = [this.currentUserId];
        }
      } else if (this.canAnalyzeProgramScope) {
        const selected = this.selectedLecturerIds();
        query.lecturerIds = selected.length > 0 ? selected : splitList(this.lecturerIdsText());
      }
    }
    if (dimension === 'STUDENT') {
      query.studentIds = this.isLecturerOnly
        ? this.selectedStudentIds()
        : splitList(this.studentIdsText());
      query.page = this.studentPage();
      query.size = this.studentSize();
      const search = this.studentSearch().trim();
      if (search) {
        query.search = search;
      }
    }
    const passedVal = this.passedFilter();
    if (passedVal === 'true' || passedVal === 'false') {
      query.passed = passedVal === 'true';
    }
    return query;
  }

  analyze(): void {
    if (this.loading() || !this.canAccessAnalytics || !this.availableDimensions.includes(this.dimension())) {
      return;
    }
    const validationMsg = this.scopeValidationMessage();
    if (validationMsg) {
      this.toastr.warning(validationMsg);
      return;
    }
    this.loading.set(true);
    this.error.set(null);
    this.analyticsSvc.getMatrix(this.buildQuery()).pipe(
      finalize(() => this.loading.set(false)),
      takeUntilDestroyed(this.destroyRef),
    ).subscribe({
      next: res => {
        this.result.set(res);
        if (res.dimension === 'COURSE_LECTURER' && this.canLoadLecturers) {
          const lecturerHeaders = lecturerAxisOf(res) === 'rows' ? res.rows : res.columns;
          const needsLookup = lecturerHeaders.some(h => {
            const name = trimmedNonEmpty(h.name);
            const code = trimmedNonEmpty(h.code);
            return !name || name === code;
          });
          if (needsLookup) {
            this.ensureLecturersLoaded();
          }
        }
        if (res.dimension === 'STUDENT') {
          if (res.page !== undefined) {
            this.studentPage.set(res.page);
          }
          if (res.size !== undefined) {
            this.studentSize.set(res.size);
          }
        }
      },
      error: (err: unknown) => {
        this.result.set(null);
        this.error.set(toUserError(err));
      },
    });
  }

  private runExport(format: ReportExportFormat): void {
    if (this.exporting() || !this.canAccessAnalytics || !this.availableDimensions.includes(this.dimension())) {
      return;
    }
    const validationMsg = this.scopeValidationMessage();
    if (validationMsg) {
      this.toastr.warning(validationMsg);
      return;
    }
    this.exportingFormat.set(format);
    const request$ = format === 'xlsx'
      ? this.analyticsSvc.exportExcel(this.buildQuery())
      : this.analyticsSvc.exportCsv(this.buildQuery());
    request$.pipe(
      finalize(() => this.exportingFormat.set(null)),
      takeUntilDestroyed(this.destroyRef),
    ).subscribe({
      next: res => {
        const blob = res.body;
        if (!blob) {
          return;
        }
        const fallback = `phan-tich-${this.dimension().toLowerCase()}.${format}`;
        saveBlobAs(blob, fileNameFromDisposition(res.headers.get('Content-Disposition'), fallback));
        this.toastr.success(format === 'xlsx' ? 'Đã xuất tệp Excel' : 'Đã xuất tệp CSV');
      },
      error: (err: unknown) => this.toastr.error(toUserError(err).message),
    });
  }

  exportCsv(): void {
    this.runExport('csv');
  }

  exportExcel(): void {
    this.runExport('xlsx');
  }

  /** Độ rộng thanh theo % của trục 0-100%; giá trị đã là tỷ lệ 0-1 nên chỉ nhân 100 để vẽ. */
  barWidth(value: number | null): number {
    return clampRatioPercent(value);
  }

  barTitle(group: IChartGroup, bar: IChartBar): string {
    const value = bar.value === null ? PLACEHOLDER.INSUFFICIENT : `${(bar.value * 100).toFixed(1)}%`;
    const cell = bar.cell;
    const counts = cell ? ` · ${cell.evaluated}/${cell.enrolled} đủ dữ liệu` : '';
    return `${bar.label} · ${group.label} · ${value}${counts}`;
  }

  ensureLecturersLoaded(): void {
    if (
      !this.canLoadLecturers
      || this.lecturersLoaded
      || this.loadingLecturers()
      || typeof this.sectionSvc.getLecturers !== 'function'
    ) {
      return;
    }
    this.loadingLecturers.set(true);
    const req$ = this.isFacultyScoped
      ? this.sectionSvc.getLecturers(this.scopedFacultyId)
      : this.sectionSvc.getLecturers();
    req$.pipe(
      catchError(() => of(null)),
      finalize(() => this.loadingLecturers.set(false)),
      takeUntilDestroyed(this.destroyRef),
    ).subscribe(list => {
      if (list !== null) {
        this.lecturers.set(list);
        this.lecturersLoaded = true;
      }
    });
  }

  onLecturerDropdownOpen(open: boolean): void {
    if (open) {
      this.ensureLecturersLoaded();
    }
  }

  onLecturerStudentDropdownOpen(open: boolean): void {
    if (
      !open
      || !this.isLecturerOnly
      || this.loadingLecturerStudents()
      || this.lecturerStudentOptions().length > 0
      || typeof this.enrollmentSvc?.getEnrollmentsBySections !== 'function'
    ) {
      return;
    }
    const chosenSectionIds = this.sectionIds();
    this.loadingLecturerStudents.set(true);
    this.lecturerStudentsError.set(null);
    const selectedTerms = this.termIds();
    const run = this.selectedRun();
    const runSectionIds = run?.scopeRef?.sectionIds ?? [];
    const runCourseIds = run?.scopeRef?.courseIds ?? [];
    const singleTermId = selectedTerms.length === 1
      ? selectedTerms[0]
      : (selectedTerms.length === 0 ? run?.scopeRef?.termId : undefined);
    const academicYear = singleTermId ? undefined : (this.selectedAcademicYear() ?? undefined);

    const sectionsReq$ = academicYear
      ? this.sectionSvc.getSections(singleTermId, this.courseId() ?? undefined, undefined, 0, 100, undefined, academicYear)
      : this.sectionSvc.getSections(singleTermId, this.courseId() ?? undefined, undefined, 0, 100);

    const sectionIds$ = chosenSectionIds.length > 0
      ? of(chosenSectionIds)
      : sectionsReq$.pipe(
        map(res => {
          let list = filterLecturerSections(res.content ?? [], this.currentUserId);
          if (runSectionIds.length > 0) {
            list = list.filter(s => runSectionIds.includes(s.id));
          }
          if (runCourseIds.length > 0) {
            list = list.filter(s => runCourseIds.includes(s.courseId));
          }
          if (selectedTerms.length > 1) {
            list = list.filter(s => selectedTerms.includes(s.termId));
          }
          return list.map(s => s.id);
        }),
        catchError(() => of([] as string[])),
      );

    sectionIds$.pipe(
      switchMap(ids => {
        if (ids.length === 0) {
          return of([]);
        }
        // Batch endpoint: tối đa 100 sectionIds/lần; >100 thì chia chunk, KHÔNG âm thầm cắt.
        // Backend đã khử trùng theo studentId; lỗi 403/404 hiện rõ, không fallback về vòng lặp cũ.
        const chunks: string[][] = [];
        for (let i = 0; i < ids.length; i += 100) {
          chunks.push(ids.slice(i, i + 100));
        }
        return forkJoin(
          chunks.map(chunk => this.enrollmentSvc.getEnrollmentsBySections(chunk, 'ENROLLED')),
        ).pipe(map(groups => groups.flat()));
      }),
      finalize(() => this.loadingLecturerStudents.set(false)),
      takeUntilDestroyed(this.destroyRef),
    ).subscribe({
      next: enrollments => {
        const options: ILecturerStudentOption[] = [];
        for (const e of enrollments) {
          const studentId = e.studentId?.trim();
          if (!studentId) {
            continue;
          }
          options.push({
            studentId,
            studentCode: e.studentCode?.trim() ?? studentId,
            studentName: trimmedNonEmpty(e.studentName),
          });
        }
        this.lecturerStudentOptions.set(options);
      },
      error: err => {
        this.lecturerStudentOptions.set([]);
        this.lecturerStudentsError.set(toUserError(err));
      },
    });
  }

  protected lecturerOptionLabel(user: IUser): string {
    return trimmedNonEmpty(user.fullName) ?? trimmedNonEmpty(user.username) ?? user.id;
  }

  protected columnHeaderLabel(col: IMatrixHeader, res: IAnalyticsMatrix): string {
    if (lecturerAxisOf(res) === 'columns') {
      return lecturerHeaderLabel(col, this.lecturerNameLookup());
    }
    return headerLabel(col);
  }

  protected rowHeaderLabel(row: IMatrixHeader, res: IAnalyticsMatrix): string {
    if (lecturerAxisOf(res) === 'rows') {
      return lecturerHeaderLabel(row, this.lecturerNameLookup());
    }
    return headerLabel(row);
  }

  protected rowSubtitle(row: IMatrixHeader, res: IAnalyticsMatrix): string | null {
    if (lecturerAxisOf(res) === 'rows') {
      return null;
    }
    const code = trimmedNonEmpty(row.code);
    const name = trimmedNonEmpty(row.name);
    if (code && name) {
      return name;
    }
    return null;
  }

  cellValue(cell: IMatrixMetricCell | undefined): number | null {
    return cell ? cell[this.metric()] : null;
  }
}
