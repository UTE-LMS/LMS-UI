import { HttpErrorResponse, HttpHeaders, HttpResponse } from '@angular/common/http';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ANALYTICS_DIMENSION_DISPLAY } from '@constants/analytics-display.constant';
import { IAnalyticsMatrix } from '@models/measurement/analytics.model';
import { CalculationRunResponse } from '@models/measurement/measurement.model';
import { AuthService } from '@services/auth/auth.service';
import { CourseService } from '@services/course/course.service';
import { EnrollmentService } from '@services/course/enrollment.service';
import { SectionService } from '@services/course/section.service';
import { TermService } from '@services/course/term.service';
import { AnalyticsService } from '@services/measurement/analytics.service';
import { CalculationService } from '@services/measurement/calculation.service';
import { ProgramVersionService } from '@services/program/program-version.service';
import { ToastrService } from 'ngx-toastr';
import { EMPTY, of, throwError } from 'rxjs';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { AnalyticsPageComponent, headerLabel, LECTURER_DIMENSIONS, MAX_CHART_SERIES } from './analytics-page.component';

const emptyPage = { content: [], page: 0, size: 20, totalElements: 0, totalPages: 0, last: true };

// DỮ LIỆU THỬ NGHIỆM: giá trị chọn tay để kiểm tra hiển thị, không phải kết quả đo thật.
const matrix: IAnalyticsMatrix = {
  dimension: 'COURSE_SECTIONS',
  level: 'PI',
  runId: 'run1',
  isOfficial: false,
  isStale: false,
  columns: [{ id: 'pi1', code: 'PI1.2' }, { id: 'pi2', code: 'PI6.3' }],
  rows: [{ id: 's1', code: 'LOP-01' }, { id: 's2', code: '', name: 'Lớp không mã' }],
  matrix: [
    [
      { enrolled: 45, evaluated: 40, passed: 30, failed: 10, insufficientData: 5, mean: 0.74, passRate: 0.75,
        passRateOfEnrolled: 0.6667, isOfficial: false, isStale: false },
      { enrolled: 45, evaluated: 0, passed: 0, failed: 0, insufficientData: 45, mean: null, passRate: null,
        passRateOfEnrolled: null, isOfficial: false, isStale: false },
    ],
    [
      { enrolled: 0, evaluated: 0, passed: 0, failed: 0, insufficientData: 0, mean: null, passRate: null,
        passRateOfEnrolled: null, isOfficial: false, isStale: false },
      { enrolled: 0, evaluated: 0, passed: 0, failed: 0, insufficientData: 0, mean: null, passRate: null,
        passRateOfEnrolled: null, isOfficial: false, isStale: false },
    ],
  ],
};

function createAuthMock(
  roles: readonly string[],
  facultyId?: string,
  userId = 'lec-1',
  fullName = 'TS. Nguyễn Văn A',
) {
  const isGlobal = roles.includes('ADMIN');
  const isFm = roles.includes('DEAN') || roles.includes('VICE_DEAN');
  const isFacultyScoped = isFm && !isGlobal;
  const isLecOnly = roles.includes('LECTURER') && !isGlobal && !isFm;
  return {
    getRoles: () => [...roles],
    getUserId: () => userId,
    getUsername: () => userId,
    getNameOfLogin: () => fullName,
    getFacultyId: () => facultyId,
    hasAnyRole: (allowed: readonly string[]) => allowed.some(r => roles.includes(r)),
    isGlobalAnalyticsReader: () => isGlobal,
    isFacultyManager: () => isFm,
    isFacultyManagerScoped: () => isFacultyScoped,
    isLecturerOnly: () => isLecOnly,
    canAccessProgramScope: () => isGlobal || isFm,
    getScopedFacultyId: () => (isFacultyScoped ? facultyId : undefined),
  };
}

describe('AnalyticsPageComponent', () => {
  let fixture: ComponentFixture<AnalyticsPageComponent>;
  let component: AnalyticsPageComponent;
  let analyticsSvc: { getMatrix: ReturnType<typeof vi.fn>; exportCsv: ReturnType<typeof vi.fn>; exportExcel: ReturnType<typeof vi.fn>; };
  let programVersionSvc: { getProgramVersions: ReturnType<typeof vi.fn>; getProgramVersionById: ReturnType<typeof vi.fn>; };
  let courseSvc: {
    getCourses: ReturnType<typeof vi.fn>;
    getProgramCourses: ReturnType<typeof vi.fn>;
    getCourseById: ReturnType<typeof vi.fn>;
  };
  let sectionSvc: {
    getSections: ReturnType<typeof vi.fn>;
    getSection: ReturnType<typeof vi.fn>;
    getLecturers: ReturnType<typeof vi.fn>;
  };
  let enrollmentSvc: {
    getEnrollments: ReturnType<typeof vi.fn>;
    getEnrollmentsBySections: ReturnType<typeof vi.fn>;
  };
  let termSvc: { getGroupedTerms: ReturnType<typeof vi.fn>; getTerms: ReturnType<typeof vi.fn>; getTermById: ReturnType<typeof vi.fn>; };
  let calcSvc: { getCalculationRuns: ReturnType<typeof vi.fn>; };
  let toastr: { success: ReturnType<typeof vi.fn>; error: ReturnType<typeof vi.fn>; warning: ReturnType<typeof vi.fn>; };

  async function setupWithRoles(
    roles: readonly string[] = ['ADMIN'],
    facultyId?: string,
    userId = 'lec-1',
  ): Promise<void> {
    TestBed.resetTestingModule();
    analyticsSvc = { getMatrix: vi.fn(() => of(matrix)), exportCsv: vi.fn(), exportExcel: vi.fn() };
    programVersionSvc = {
      getProgramVersions: vi.fn(() => of(emptyPage)),
      getProgramVersionById: vi.fn(() => EMPTY),
    };
    courseSvc = {
      getCourses: vi.fn(() => of(emptyPage)),
      getProgramCourses: vi.fn(() => of(emptyPage)),
      getCourseById: vi.fn(() => EMPTY),
    };
    sectionSvc = {
      getSections: vi.fn(() => of({
        ...emptyPage,
        content: [
          {
            id: 'sec-1', code: 'CS101-01', courseId: 'c1', courseCode: 'CS101', courseName: 'Nhập môn',
            syllabusId: 'sy1', termId: 't1', lecturerIds: ['lec-1'], status: 'OPEN',
          },
          {
            id: 'sec-2', code: 'CS102-01', courseId: 'c2', courseCode: 'CS102', courseName: 'Cấu trúc DL',
            syllabusId: 'sy2', termId: 't1', lecturerIds: ['lec-2'], status: 'OPEN',
          },
        ],
      })),
      getSection: vi.fn(() => EMPTY),
      getLecturers: vi.fn(() => of([])),
    };
    enrollmentSvc = {
      getEnrollments: vi.fn(() => of({
        sectionId: 'sec-1',
        enrolled: 2,
        withdrawn: 0,
        enrollments: [
          { id: 'e1', sectionId: 'sec-1', studentId: 'st-1', studentCode: 'SV001', studentName: 'Nguyễn Văn A', status: 'ENROLLED' },
          { id: 'e2', sectionId: 'sec-1', studentId: 'st-2', studentCode: 'SV002', studentName: null, status: 'ENROLLED' },
        ],
        page: 0,
        size: 100,
        totalElements: 2,
        totalPages: 1,
        last: true,
      })),
      // DỮ LIỆU THỬ NGHIỆM: backend đã khử trùng; st-3 có studentCode null để kiểm tra fallback studentId.
      getEnrollmentsBySections: vi.fn(() => of([
        { studentId: 'st-1', studentCode: 'SV001', studentName: 'Nguyễn Văn A', sectionIds: ['sec-1'] },
        { studentId: 'st-2', studentCode: 'SV002', studentName: null, sectionIds: ['sec-1'] },
        { studentId: 'st-3', studentCode: null, studentName: 'Trần Thị B', sectionIds: ['sec-1', 'sec-2'] },
      ])),
    };
    termSvc = {
      getGroupedTerms: vi.fn(() => of([
        {
          academicYear: '2025-2026',
          terms: [
            { id: 'term-1', code: '2025-2026-HK1', academicYear: '2025-2026', semester: 1, sortOrder: 20251, status: 'OPEN' },
            { id: 'term-2', code: '2025-2026-HK2', academicYear: '2025-2026', semester: 2, sortOrder: 20252, status: 'OPEN' },
          ],
        },
      ])),
      getTerms: vi.fn(() => of(emptyPage)),
      getTermById: vi.fn(() => EMPTY),
    };
    calcSvc = { getCalculationRuns: vi.fn(() => of(emptyPage)) };
    toastr = { success: vi.fn(), error: vi.fn(), warning: vi.fn() };

    await TestBed.configureTestingModule({
      imports: [AnalyticsPageComponent],
      providers: [
        { provide: AuthService, useValue: createAuthMock(roles, facultyId, userId) },
        { provide: AnalyticsService, useValue: analyticsSvc },
        { provide: ProgramVersionService, useValue: programVersionSvc },
        { provide: CourseService, useValue: courseSvc },
        { provide: TermService, useValue: termSvc },
        { provide: SectionService, useValue: sectionSvc },
        { provide: EnrollmentService, useValue: enrollmentSvc },
        { provide: CalculationService, useValue: calcSvc },
        { provide: ToastrService, useValue: toastr },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(AnalyticsPageComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  }

  beforeEach(async () => {
    await setupWithRoles(['ADMIN']);
  });

  it('AC-1: chỉ gửi tham số của chiều đang chọn (khóa chỉ gửi ở chiều COHORT)', () => {
    component.cohortsText.set('K22, K23');
    expect(component.buildQuery().cohorts).toBeUndefined();
    component.selectDimension('COHORT');
    expect(component.buildQuery().cohorts).toEqual(['K22', 'K23']);
  });

  it('AC-2: ô không có dữ liệu giữ null, không vẽ như 0%', () => {
    component.onCourseChange('c1');
    component.analyze();
    const groups = component.chartGroups();
    expect(groups.map(g => g.label)).toEqual(['PI1.2', 'PI6.3']);
    expect(groups[0].bars[0].value).toBe(0.74);
    expect(groups[1].bars[0].value).toBeNull();
    expect(component.barWidth(null)).toBe(0);
    fixture.detectChanges();
    expect((fixture.nativeElement as HTMLElement).textContent).toContain('Chưa đủ dữ liệu');
  });

  it('AC-3: đổi chỉ số hiển thị lấy đúng trường do backend tính', () => {
    component.onCourseChange('c1');
    component.analyze();
    component.metric.set('passRateOfEnrolled');
    expect(component.chartGroups()[0].bars[0].value).toBe(0.6667);
  });

  it('AC-4: nhãn hàng/cột bỏ qua mã rỗng, rơi về tên rồi ID', () => {
    expect(headerLabel({ id: 's2', code: '', name: 'Lớp không mã' })).toBe('Lớp không mã');
    expect(headerLabel({ id: 'x' })).toBe('x');
  });

  it('AC-5: biểu đồ giới hạn số chuỗi, bảng vẫn giữ đủ', () => {
    const many = { ...matrix, rows: Array.from({ length: 10 }, (_, i) => ({ id: `r${i}`, code: `R${i}` })),
      matrix: Array.from({ length: 10 }, () => matrix.matrix[0]) };
    analyticsSvc.getMatrix.mockReturnValue(of(many));
    component.onCourseChange('c1');
    component.analyze();
    expect(component.chartGroups()[0].bars.length).toBe(MAX_CHART_SERIES);
    expect(component.result()?.rows.length).toBe(10);
  });

  it('AC-6: lỗi 403 hiển thị trạng thái lỗi, không giữ kết quả cũ', () => {
    component.onCourseChange('c1');
    component.analyze();
    analyticsSvc.getMatrix.mockReturnValue(throwError(() => new HttpErrorResponse({ status: 403 })));
    component.analyze();
    expect(component.result()).toBeNull();
    expect(component.error()?.kind).toBe('FORBIDDEN');
  });

  it('AC-7: xuất CSV lấy tên tệp từ Content-Disposition', () => {
    const clickSpy = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => undefined);
    URL.createObjectURL = vi.fn(() => 'blob:x');
    URL.revokeObjectURL = vi.fn();
    analyticsSvc.exportCsv.mockReturnValue(of(new HttpResponse({
      body: new Blob(['a']),
      headers: new HttpHeaders({ 'Content-Disposition': 'attachment; filename="analytics-matrix-cohort.csv"' }),
    })));
    component.onCourseChange('c1');
    component.exportCsv();
    expect(clickSpy).toHaveBeenCalled();
    expect(toastr.success).toHaveBeenCalled();
    clickSpy.mockRestore();
  });

  it('xuất Excel gọi exportExcel, lấy tên tệp từ Content-Disposition và báo thành công', () => {
    const clickSpy = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => undefined);
    URL.createObjectURL = vi.fn(() => 'blob:xlsx');
    URL.revokeObjectURL = vi.fn();
    analyticsSvc.exportExcel.mockReturnValue(of(new HttpResponse({
      body: new Blob(['pk']),
      headers: new HttpHeaders({ 'Content-Disposition': 'attachment; filename="analytics-matrix-cohort.xlsx"' }),
    })));
    component.onCourseChange('c1');
    component.exportExcel();
    expect(analyticsSvc.exportExcel).toHaveBeenCalled();
    expect(clickSpy).toHaveBeenCalled();
    expect(toastr.success).toHaveBeenCalledWith('Đã xuất tệp Excel');
    clickSpy.mockRestore();
  });

  it('B2: gửi subjectIds, passed và ẩn subjectIds khi chọn CURRICULUM_CLASSIFICATION; hiện passThreshold cạnh tên chuẩn', () => {
    component.subjectIdsText.set('PLO1, PI1.2');
    component.passedFilter.set('false');
    expect(component.buildQuery()).toMatchObject({ subjectIds: ['PLO1', 'PI1.2'], passed: false });

    component.selectDimension('CURRICULUM_CLASSIFICATION');
    expect(component.buildQuery().subjectIds).toBeUndefined();

    component.selectDimension('COURSE_LECTURER');
    component.onCourseChange('c1');
    component.lecturerIdsText.set('lec1');
    expect(component.buildQuery().lecturerIds).toEqual(['lec1']);

    analyticsSvc.getMatrix.mockReturnValue(of({
      dimension: 'COURSE_SECTIONS',
      level: 'PLO',
      runId: 'r1',
      isOfficial: true,
      isStale: false,
      columns: [{ id: 's1', code: 'L01' }],
      rows: [
        { id: 'p1', code: 'PLO1', passThreshold: 0.6 },
        { id: 'p2', code: 'CLO1', passThreshold: null },
      ],
      matrix: [[{ enrolled: 10, evaluated: 10, passed: 6, failed: 4, insufficientData: 0, mean: 0.65, passRate: 0.6, passRateOfEnrolled: 0.6, isOfficial: true, isStale: false }], [{ enrolled: 10, evaluated: 0, passed: 0, failed: 0, insufficientData: 10, mean: null, passRate: null, passRateOfEnrolled: null, isOfficial: true, isStale: false }]],
    }));
    component.analyze();
    fixture.detectChanges();
    const text = (fixture.nativeElement as HTMLElement).textContent ?? '';
    expect(text).toContain('ngưỡng 60%');
  });

  it('LECTURER (only): hiển thị 6 chiều (chỉ ẩn COHORT), ẩn PI/PLO, khóa COURSE_LECTURER vào chính tài khoản và kiểm tra điều kiện chọn lớp/môn', async () => {
    await setupWithRoles(['LECTURER'], undefined, 'lec-1');
    const el = fixture.nativeElement as HTMLElement;
    const text = el.textContent ?? '';

    expect(component.canAccessAnalytics).toBe(true);
    expect(component.canAnalyzeProgramScope).toBe(false);
    expect(component.isLecturerOnly).toBe(true);
    expect(programVersionSvc.getProgramVersions).not.toHaveBeenCalled();
    expect(el.querySelector('#f-pv')).toBeNull();
    expect(text).toContain('Phạm vi: Lớp học phần phụ trách');

    for (const dim of LECTURER_DIMENSIONS) {
      expect(text).toContain(ANALYTICS_DIMENSION_DISPLAY[dim].label);
    }
    expect(text).not.toContain(ANALYTICS_DIMENSION_DISPLAY.COHORT.label);
    expect(component.availableLevelOptions().map(o => o.value)).toEqual(['CLO']);

    component.selectDimension('COHORT');
    expect(component.dimension()).toBe('COURSE_SECTIONS');

    // Chặn gọi API rỗng khi chưa chọn courseId hoặc sectionIds
    component.analyze();
    component.exportCsv();
    expect(analyticsSvc.getMatrix).not.toHaveBeenCalled();
    expect(analyticsSvc.exportCsv).not.toHaveBeenCalled();
    expect(toastr.warning).toHaveBeenCalled();

    // Khi chọn sectionId thì cho phép gọi và lọc bỏ programVersionId/PLO
    component.programVersionId.set('pv-1');
    component.level.set('PLO');
    component.onSectionIdsChange(['sec-1']);
    const query = component.buildQuery();
    expect(query.programVersionId).toBeUndefined();
    expect(query.level).toBeUndefined();
    component.analyze();
    expect(analyticsSvc.getMatrix).toHaveBeenCalledTimes(1);

    // Chiều CURRICULUM_CLASSIFICATION chỉ có BLOOM_LEVEL và bắt buộc courseId
    component.selectDimension('CURRICULUM_CLASSIFICATION');
    expect(component.classificationType()).toBe('BLOOM_LEVEL');
    expect(component.availableClassificationOptions.map(o => o.value)).toEqual(['BLOOM_LEVEL']);
    component.courseId.set(null);
    analyticsSvc.getMatrix.mockClear();
    component.analyze();
    expect(analyticsSvc.getMatrix).not.toHaveBeenCalled();

    component.onCourseChange('c1');
    component.analyze();
    expect(analyticsSvc.getMatrix).toHaveBeenCalledWith(expect.objectContaining({
      dimension: 'CURRICULUM_CLASSIFICATION',
      courseId: 'c1',
      classificationType: 'BLOOM_LEVEL',
    }));

    // Chiều COURSE_LECTURER khóa vào currentUser.id
    component.selectDimension('COURSE_LECTURER');
    fixture.detectChanges();
    expect((fixture.nativeElement as HTMLElement).querySelector('#f-lecturer-locked')).not.toBeNull();
    expect((fixture.nativeElement as HTMLElement).querySelector('#f-lecturer')).toBeNull();
    expect(component.buildQuery().lecturerIds).toEqual(['lec-1']);

    // Chiều STUDENT nạp danh sách sinh viên từ lớp của giảng viên
    component.selectDimension('STUDENT');
    component.onSectionIdsChange(['sec-1']);
    component.onLecturerStudentDropdownOpen(true);
    expect(enrollmentSvc.getEnrollmentsBySections).toHaveBeenCalledTimes(1);
    expect(enrollmentSvc.getEnrollmentsBySections).toHaveBeenCalledWith(['sec-1'], 'ENROLLED');
    expect(enrollmentSvc.getEnrollments).not.toHaveBeenCalled();
    expect(component.lecturerStudentOptions()).toEqual([
      { studentId: 'st-1', studentCode: 'SV001', studentName: 'Nguyễn Văn A' },
      { studentId: 'st-2', studentCode: 'SV002', studentName: null },
      { studentId: 'st-3', studentCode: 'st-3', studentName: 'Trần Thị B' },
    ]);
    component.selectedStudentIds.set(['st-1']);
    expect(component.buildQuery().studentIds).toEqual(['st-1']);
  });

  it('LECTURER không bao giờ gọi getProgramCourses hay truyền programVersionId sang getSections và lọc đúng lớp/môn phụ trách', async () => {
    await setupWithRoles(['LECTURER'], undefined, 'lec-1');
    component.programVersionId.set('pv-1');

    component.courseSelect.onOpenChange(true);
    component.sectionSelect.onOpenChange(true);

    expect(courseSvc.getProgramCourses).not.toHaveBeenCalled();
    expect(courseSvc.getCourses).not.toHaveBeenCalled();
    expect(sectionSvc.getSections).toHaveBeenCalledWith(undefined, undefined, undefined, 0, 100);
    expect(sectionSvc.getSections).toHaveBeenCalledWith(undefined, undefined, undefined, 0, 20, undefined);
    expect(component.courseSelect.options().map(c => c.id)).toEqual(['c1']);
    expect(component.sectionSelect.options().map(s => s.id)).toEqual(['sec-1']);
  });

  it('DEAN / VICE_DEAN: đủ 7 chiều, lọc dropdown theo Khoa và chặn gọi API khi chưa chọn CTĐT hoặc Học phần', async () => {
    await setupWithRoles(['DEAN'], 'fac-cntt');
    component.selectDimension('TIME_TERM');
    fixture.detectChanges();
    const el = fixture.nativeElement as HTMLElement;
    expect(component.canAnalyzeProgramScope).toBe(true);
    expect(component.isFacultyScoped).toBe(true);
    expect(programVersionSvc.getProgramVersions).not.toHaveBeenCalled();
    expect(el.querySelector('#f-pv')).not.toBeNull();
    expect(el.textContent).toContain('Phạm vi: Khoa phụ trách');
    expect(component.availableDimensions.length).toBe(7);
    expect(el.textContent).toContain(ANALYTICS_DIMENSION_DISPLAY.COHORT.label);
    expect(el.textContent).toContain(ANALYTICS_DIMENSION_DISPLAY.COURSE_LECTURER.label);

    // Chưa chọn programVersionId hoặc courseId thì không gọi analytics API
    component.analyze();
    component.exportCsv();
    component.exportExcel();
    expect(analyticsSvc.getMatrix).not.toHaveBeenCalled();
    expect(analyticsSvc.exportCsv).not.toHaveBeenCalled();
    expect(analyticsSvc.exportExcel).not.toHaveBeenCalled();
    expect(toastr.warning).toHaveBeenCalledWith('Vui lòng chọn Phiên bản CTĐT hoặc Học phần thuộc Khoa bạn quản lý trước khi phân tích.');

    component.pvSelect.onOpenChange(true);
    expect(programVersionSvc.getProgramVersions).toHaveBeenCalledWith(0, 20, undefined, 'fac-cntt', undefined, undefined, undefined);

    component.courseSelect.onOpenChange(true);
    expect(courseSvc.getCourses).toHaveBeenCalledWith(0, 20, undefined, 'fac-cntt');

    component.onProgramVersionChange('pv-1');
    component.analyze();
    expect(analyticsSvc.getMatrix).toHaveBeenCalledTimes(1);

    component.selectDimension('COURSE_LECTURER');
    component.onLecturerDropdownOpen(true);
    expect(sectionSvc.getLecturers).toHaveBeenCalledWith('fac-cntt');
    // COURSE_LECTURER với DEAN bắt buộc chọn Học phần thuộc Khoa
    analyticsSvc.getMatrix.mockClear();
    component.analyze();
    expect(analyticsSvc.getMatrix).not.toHaveBeenCalled();
    component.onCourseChange('c1');
    component.analyze();
    expect(analyticsSvc.getMatrix).toHaveBeenCalledTimes(1);
  });

  it('ADMIN và ADMIN+LECTURER giữ toàn quyền 7 chiều và nhãn phạm vi Toàn hệ thống', async () => {
    await setupWithRoles(['ADMIN']);
    const el = fixture.nativeElement as HTMLElement;
    expect(component.canAnalyzeProgramScope).toBe(true);
    expect(el.textContent).toContain('Phạm vi: Toàn hệ thống');
    expect(el.textContent).toContain(ANALYTICS_DIMENSION_DISPLAY.CURRICULUM_CLASSIFICATION.label);
    component.onCourseChange('c1');
    component.analyze();
    expect(analyticsSvc.getMatrix).toHaveBeenCalledTimes(1);

    await setupWithRoles(['ADMIN', 'LECTURER'], 'fac-1');
    expect(component.isGlobal).toBe(true);
    expect(component.isLecturerOnly).toBe(false);
    component.onCourseChange('c1');
    component.analyze();
    expect(analyticsSvc.getMatrix).toHaveBeenCalledTimes(1);
  });

  it('resetFilters() xóa sạch bộ lọc nhưng giữ nguyên chiều phân tích đang chọn', () => {
    component.selectDimension('STUDENT');
    component.programVersionId.set('pv1');
    component.courseId.set('c1');
    component.termIds.set(['t1']);
    component.sectionIds.set(['s1']);
    component.level.set('CLO');
    component.runId.set('r1');
    component.studentIdsText.set('SV01');
    component.subjectIdsText.set('CLO1');
    component.passedFilter.set('true');

    component.resetFilters();

    expect(component.dimension()).toBe('STUDENT');
    expect(component.programVersionId()).toBeNull();
    expect(component.courseId()).toBeNull();
    expect(component.termIds()).toEqual([]);
    expect(component.sectionIds()).toEqual([]);
    expect(component.level()).toBeNull();
    expect(component.runId()).toBeNull();
    expect(component.studentIdsText()).toBe('');
    expect(component.studentSearch()).toBe('');
    expect(component.studentPage()).toBe(0);
    expect(component.subjectIdsText()).toBe('');
    expect(component.passedFilter()).toBe('ALL');
  });

  it('chiều STUDENT gửi page, size, search khi phân tích và chuyển trang sinh viên', () => {
    analyticsSvc.getMatrix.mockReturnValue(of({
      dimension: 'STUDENT',
      level: 'CLO',
      runId: 'r1',
      isOfficial: true,
      isStale: false,
      columns: [{ id: 'st1', code: '20110001', name: 'SV A' }],
      rows: [{ id: 'c1', code: 'CLO1' }],
      matrix: [[{ enrolled: 1, evaluated: 1, passed: 1, failed: 0, insufficientData: 0, mean: 0.8, passRate: 1, passRateOfEnrolled: 1, isOfficial: true, isStale: false }]],
      page: 1,
      size: 20,
      totalElements: 35,
      totalPages: 2,
      last: true,
    }));

    component.selectDimension('STUDENT');
    component.onCourseChange('c1');
    component.studentSearch.set('2011');
    component.onStudentPageChange(2);

    expect(analyticsSvc.getMatrix).toHaveBeenCalledWith(expect.objectContaining({
      dimension: 'STUDENT',
      page: 1,
      size: 20,
      search: '2011',
    }));
    expect(component.result()?.totalElements).toBe(35);
  });

  it('runOptions hiển thị ngữ cảnh trực tiếp từ DTO và lọc liên hoàn theo bộ lọc đang chọn', () => {
    const sampleRuns: CalculationRunResponse[] = [
      {
        id: 'run-sec-1',
        scope: 'SECTION',
        scopeRef: { sectionIds: ['sec-1'], termId: 'term-1' },
        lockKey: 'k1',
        programVersionId: 'pv-1',
        programCode: 'CNTT',
        programVersion: 'v2024',
        termCode: 'HK1-2526',
        sectionCodes: ['CS101-01'],
        official: true,
        stale: false,
        status: 'SUCCESS',
        startedAt: '2026-11-26T02:00:00',
        studentResultCount: 40,
        aggregateResultCount: 5,
      },
      {
        id: 'run-sec-2',
        scope: 'SECTION',
        scopeRef: { sectionIds: ['sec-2'], termId: 'term-2' },
        lockKey: 'k2',
        programVersionId: 'pv-1',
        programCode: 'CNTT',
        programVersion: 'v2024',
        termCode: 'HK2-2526',
        sectionCodes: ['CS101-02'],
        official: false,
        stale: true,
        status: 'SUCCESS',
        startedAt: '2026-11-25T10:00:00',
        studentResultCount: 30,
        aggregateResultCount: 4,
      },
      {
        id: 'run-prog',
        scope: 'PROGRAM',
        lockKey: 'k3',
        programVersionId: 'pv-1',
        programCode: 'CNTT',
        programVersion: 'v2024',
        official: true,
        stale: false,
        status: 'SUCCESS',
        startedAt: '2026-11-26T01:00:00',
        studentResultCount: 200,
        aggregateResultCount: 20,
      },
    ];

    calcSvc.getCalculationRuns.mockReturnValue(of({ ...emptyPage, content: sampleRuns }));

    component.selectDimension('TIME_TERM');
    component.onProgramVersionChange('pv-1');

    expect(calcSvc.getCalculationRuns).toHaveBeenCalledWith('pv-1', 0, 20);
    const sec1Opt = component.runOptions().find(o => o.id === 'run-sec-1');
    expect(sec1Opt?.primaryLabel).toBe('Lớp học phần · CS101-01 · HK1-2526 · CNTT v2024');
    expect(sec1Opt?.metaText).toBe('40 KQ SV · 5 tổng hợp');
    expect(sec1Opt?.selectLabel).not.toContain('T02:00:00');

    component.runId.set('run-sec-2');
    component.onSectionIdsChange(['sec-1']);

    expect(component.runOptions().map(o => o.id)).toEqual(['run-sec-1', 'run-prog']);
    expect(component.runId()).toBeNull();
  });

  it('onRunIdChange() lọc Học phần, Học kỳ và Lớp học phần theo lần tính đã chọn và khôi phục khi bỏ chọn', async () => {
    await setupWithRoles(['LECTURER'], undefined, 'lec-1');
    const sec1 = {
      id: 'sec-1', code: 'CS101-01', courseId: 'c1', courseCode: 'CS101', courseName: 'Nhập môn',
      syllabusId: 'sy1', termId: 'term-1', lecturerIds: ['lec-1'], status: 'OPEN',
    };
    const sec3 = {
      id: 'sec-3', code: 'CS103-01', courseId: 'c3', courseCode: 'CS103', courseName: 'Mạng máy tính',
      syllabusId: 'sy3', termId: 'term-2', lecturerIds: ['lec-1'], status: 'OPEN',
    };
    sectionSvc.getSections.mockReturnValue(of({ ...emptyPage, content: [sec1, sec3] }));
    termSvc.getTerms.mockReturnValue(of({
      ...emptyPage,
      content: [
        { id: 'term-1', code: 'HK1-2526', status: 'OPEN' },
        { id: 'term-2', code: 'HK2-2526', status: 'OPEN' },
      ],
    }));
    component.runs.set([
      {
        id: 'run-sec-1',
        scope: 'SECTION',
        scopeRef: { sectionIds: ['sec-1'], termId: 'term-1' },
        lockKey: 'k1',
        official: true,
        stale: false,
        status: 'SUCCESS',
        studentResultCount: 30,
        aggregateResultCount: 4,
      },
    ]);

    component.sectionIds.set(['sec-1', 'sec-3']);
    component.termIds.set(['term-1', 'term-2']);
    component.onRunIdChange('run-sec-1');

    expect(component.sectionIds()).toEqual(['sec-1']);
    expect(component.termIds()).toEqual(['term-1']);

    component.courseSelect.onOpenChange(true);
    component.sectionSelect.onOpenChange(true);

    expect(component.courseSelect.options().map(c => c.id)).toEqual(['c1']);
    expect(component.allowedTermIds()).toEqual(['term-1']);
    expect(component.sectionSelect.options().map(s => s.id)).toEqual(['sec-1']);

    // Bỏ chọn lần tính -> khôi phục lại toàn bộ tùy chọn của giảng viên
    component.onRunIdChange(null);
    expect(component.courseSelect.options().map(c => c.id)).toEqual(['c1', 'c3']);
    expect(component.allowedTermIds()).toBeNull();
    expect(component.sectionSelect.options().map(s => s.id)).toEqual(['sec-1', 'sec-3']);

    // Chọn cả năm học -> tự điền toàn bộ termIds của năm học đó vào buildQuery()
    component.onTermSelectionChange({ academicYear: '2025-2026', termId: null, termIds: ['term-1', 'term-2'] });
    expect(component.selectedAcademicYear()).toBe('2025-2026');
    expect(component.buildQuery().termIds).toEqual(['term-1', 'term-2']);
  });

  it('onRunIdChange() với lượt tính PROGRAM lọc Phiên bản CTĐT, Học phần và Lớp học phần theo programVersionId của lần tính', () => {
    programVersionSvc.getProgramVersions.mockReturnValue(of({
      ...emptyPage,
      content: [
        { id: 'pv-1', programId: 'p1', version: 'v2024', status: 'ACTIVE' },
        { id: 'pv-2', programId: 'p2', version: 'v2023', status: 'ACTIVE' },
      ],
    }));
    courseSvc.getProgramCourses.mockReturnValue(of({
      ...emptyPage,
      content: [
        {
          id: 'pc-1',
          programVersionId: 'pv-1',
          courseId: 'c1',
          course: { id: 'c1', code: 'CS101', name: 'Nhập môn CNTT' },
        },
      ],
    }));
    component.runs.set([
      {
        id: 'run-prog-1',
        scope: 'PROGRAM',
        programVersionId: 'pv-1',
        lockKey: 'k-prog',
        official: true,
        stale: false,
        status: 'SUCCESS',
        studentResultCount: 100,
        aggregateResultCount: 12,
      },
    ]);

    component.selectDimension('TIME_TERM');
    component.onRunIdChange('run-prog-1');
    component.pvSelect.onOpenChange(true);
    component.courseSelect.onOpenChange(true);
    component.sectionSelect.onOpenChange(true);

    expect(component.pvSelect.options().map(pv => pv.id)).toEqual(['pv-1']);
    expect(courseSvc.getProgramCourses).toHaveBeenCalledWith('pv-1', undefined, undefined, undefined, undefined, 0, 20);
    expect(component.courseSelect.options().map(c => c.code)).toEqual(['CS101']);
    expect(sectionSvc.getSections).toHaveBeenCalledWith(undefined, undefined, undefined, 0, 20, 'pv-1');
  });

  it('chọn Phiên bản CTĐT lọc Học phần qua getProgramCourses và Lớp học phần theo programVersionId', () => {
    courseSvc.getProgramCourses.mockReturnValue(of({
      ...emptyPage,
      content: [
        {
          id: 'pc-1',
          programVersionId: 'pv-1',
          courseId: 'c1',
          course: { id: 'c1', code: 'CS101', name: 'Nhập môn CNTT' },
        },
      ],
    }));
    component.selectDimension('TIME_TERM');
    component.courseId.set('old-c');
    component.sectionIds.set(['old-sec']);

    component.onProgramVersionChange('pv-1');

    expect(component.courseId()).toBeNull();
    expect(component.sectionIds()).toEqual([]);
    expect(courseSvc.getProgramCourses).not.toHaveBeenCalled();
    expect(sectionSvc.getSections).not.toHaveBeenCalled();

    component.courseSelect.onOpenChange(true);
    expect(courseSvc.getProgramCourses).toHaveBeenCalledWith('pv-1', undefined, undefined, undefined, undefined, 0, 20);
    expect(courseSvc.getCourses).not.toHaveBeenCalled();
    expect(component.courseSelect.options().map(c => c.code)).toEqual(['CS101']);

    component.sectionSelect.onOpenChange(true);
    expect(sectionSvc.getSections).toHaveBeenCalledWith(undefined, undefined, undefined, 0, 20, 'pv-1');

    component.onCourseChange('c1');
    expect(sectionSvc.getSections).toHaveBeenLastCalledWith(undefined, 'c1', undefined, 0, 20, 'pv-1');

    component.onProgramVersionChange(null);
    expect(courseSvc.getCourses).toHaveBeenCalledWith(0, 20, undefined);
    expect(sectionSvc.getSections).toHaveBeenLastCalledWith(undefined, undefined, undefined, 0, 20, undefined);
  });

  it('COURSE_LECTURER hiển thị họ tên giảng viên (thay vì username) khi giảng viên nằm ở columns', () => {
    const cell = {
      enrolled: 30, evaluated: 30, passed: 24, failed: 6, insufficientData: 0,
      mean: 0.8, passRate: 0.8, passRateOfEnrolled: 0.8, isOfficial: true, isStale: false,
    };
    analyticsSvc.getMatrix.mockReturnValue(of({
      dimension: 'COURSE_LECTURER',
      level: 'CLO',
      runId: 'r1',
      isOfficial: true,
      isStale: false,
      columns: [
        { id: 'u1', code: 'gv.an', name: 'Nguyễn Văn An' },
        { id: 'u2', code: 'gv.binh', name: 'Trần Thị Bình' },
      ],
      rows: [{ id: 'clo1', code: 'CLO1', passThreshold: 0.6 }],
      matrix: [[cell, cell]],
    }));

    component.selectDimension('COURSE_LECTURER');
    component.onCourseChange('c1');
    component.analyze();
    fixture.detectChanges();

    const text = (fixture.nativeElement as HTMLElement).textContent ?? '';
    expect(component.chartGroups().map(g => g.label)).toEqual(['Nguyễn Văn An', 'Trần Thị Bình']);
    expect(text).toContain('Nguyễn Văn An');
    expect(text).toContain('Trần Thị Bình');
    expect(text).not.toContain('gv.an');
    expect(text).not.toContain('gv.binh');
    expect(text).toContain('CLO1');
    expect(text).toContain('2 giảng viên · 1 chuẩn');
    expect(sectionSvc.getLecturers).not.toHaveBeenCalled();
  });

  it('COURSE_LECTURER hiển thị họ tên giảng viên (không lặp tên hay username) khi giảng viên nằm ở rows', () => {
    const cell = {
      enrolled: 25, evaluated: 25, passed: 20, failed: 5, insufficientData: 0,
      mean: 0.78, passRate: 0.8, passRateOfEnrolled: 0.8, isOfficial: true, isStale: false,
    };
    analyticsSvc.getMatrix.mockReturnValue(of({
      dimension: 'COURSE_LECTURER',
      level: 'CLO',
      runId: 'r1',
      isOfficial: true,
      isStale: false,
      columns: [{ id: 'clo1', code: 'CLO1' }],
      rows: [{ id: 'u1', code: 'gv.an', name: 'Nguyễn Văn An' }],
      matrix: [[cell]],
    }));

    component.selectDimension('COURSE_LECTURER');
    component.onCourseChange('c1');
    component.analyze();
    fixture.detectChanges();

    const text = (fixture.nativeElement as HTMLElement).textContent ?? '';
    expect(component.legend().map(l => l.label)).toEqual(['Nguyễn Văn An']);
    expect(component.chartGroups()[0].bars[0].label).toBe('Nguyễn Văn An');
    expect(text).toContain('Nguyễn Văn An');
    expect(text).not.toContain('gv.an');
    expect(text).toContain('1 giảng viên · 1 chuẩn');
  });

  it('COURSE_LECTURER tự tra cứu fullName từ getLecturers khi thiếu name cho ADMIN/DEAN nhưng không gọi với LECTURER thuần túy', async () => {
    sectionSvc.getLecturers.mockReturnValue(of([
      {
        id: 'u1', username: 'gv.an', email: 'an@fit.edu', fullName: 'Nguyễn Văn An',
        status: 'ACTIVE', roles: ['LECTURER'], createdAt: '', updatedAt: '',
      },
    ]));
    analyticsSvc.getMatrix.mockReturnValue(of({
      dimension: 'COURSE_LECTURER',
      level: 'CLO',
      runId: 'r1',
      isOfficial: false,
      isStale: false,
      columns: [{ id: 'u1', code: 'gv.an', name: 'gv.an' }],
      rows: [{ id: 'clo1', code: 'CLO1' }],
      matrix: [[{
        enrolled: 10, evaluated: 10, passed: 8, failed: 2, insufficientData: 0,
        mean: 0.8, passRate: 0.8, passRateOfEnrolled: 0.8, isOfficial: false, isStale: false,
      }]],
    }));

    component.selectDimension('COURSE_LECTURER');
    component.onCourseChange('c1');
    component.analyze();
    fixture.detectChanges();

    expect(sectionSvc.getLecturers).toHaveBeenCalledTimes(1);
    expect(component.chartGroups()[0].label).toBe('Nguyễn Văn An');
    expect((fixture.nativeElement as HTMLElement).textContent).not.toContain('gv.an');

    await setupWithRoles(['LECTURER']);
    analyticsSvc.getMatrix.mockReturnValue(of({
      dimension: 'COURSE_LECTURER',
      level: 'CLO',
      runId: 'r1',
      isOfficial: false,
      isStale: false,
      columns: [{ id: 'u1', code: 'gv.an' }],
      rows: [{ id: 'clo1', code: 'CLO1' }],
      matrix: [[{
        enrolled: 10, evaluated: 10, passed: 8, failed: 2, insufficientData: 0,
        mean: 0.8, passRate: 0.8, passRateOfEnrolled: 0.8, isOfficial: false, isStale: false,
      }]],
    }));
    component.selectDimension('COURSE_LECTURER');
    component.onCourseChange('c1');
    component.analyze();
    expect(sectionSvc.getLecturers).not.toHaveBeenCalled();
    expect(component.chartGroups()[0].label).toBe('gv.an');
  });

  it('mở dropdown Giảng viên ở chiều COURSE_LECTURER tải getLecturers, gửi lecturerIds và reset đúng', () => {
    sectionSvc.getLecturers.mockReturnValue(of([
      {
        id: 'u1', username: 'gv.an', email: 'an@fit.edu', fullName: 'Nguyễn Văn An',
        status: 'ACTIVE', roles: ['LECTURER'], createdAt: '', updatedAt: '',
      },
    ]));

    component.selectDimension('COURSE_LECTURER');
    expect(sectionSvc.getLecturers).not.toHaveBeenCalled();

    component.onLecturerDropdownOpen(true);
    expect(sectionSvc.getLecturers).toHaveBeenCalledTimes(1);
    expect(component.lecturers().length).toBe(1);

    component.selectedLecturerIds.set(['u1']);
    expect(component.buildQuery().lecturerIds).toEqual(['u1']);

    component.resetFilters();
    expect(component.selectedLecturerIds()).toEqual([]);
    expect(component.buildQuery().lecturerIds).toEqual([]);
  });

  it('lọc Năm học và Học kỳ truyền đúng academicYear/termId cho getSections và tự loại bỏ lớp không thuộc kỳ mới', () => {
    const sections = [
      {
        id: 'sec-1', code: 'CS101-01', courseId: 'c1', courseCode: 'CS101', courseName: 'Nhập môn',
        syllabusId: 'sy1', termId: 'term-1', lecturerIds: ['lec-1'], status: 'OPEN',
      },
      {
        id: 'sec-2', code: 'CS102-01', courseId: 'c2', courseCode: 'CS102', courseName: 'Cấu trúc DL',
        syllabusId: 'sy2', termId: 'term-2', lecturerIds: ['lec-1'], status: 'OPEN',
      },
      {
        id: 'sec-3', code: 'CS103-01', courseId: 'c3', courseCode: 'CS103', courseName: 'Mạng máy tính',
        syllabusId: 'sy3', termId: 'term-3', lecturerIds: ['lec-1'], status: 'OPEN',
      },
    ];
    sectionSvc.getSections.mockImplementation((termId?: string) => {
      const filtered = termId ? sections.filter(s => s.termId === termId) : sections;
      return of({ ...emptyPage, content: filtered });
    });

    component.onTermSelectionChange({ academicYear: '2025-2026', termId: null, termIds: ['term-1', 'term-2'] });
    component.sectionSelect.onOpenChange(true);

    expect(sectionSvc.getSections).toHaveBeenLastCalledWith(undefined, undefined, undefined, 0, 100, undefined, '2025-2026');
    expect(component.sectionSelect.options().map(s => s.id)).toEqual(['sec-1', 'sec-2']);

    component.onSectionIdsChange(['sec-1', 'sec-2']);
    expect(component.sectionIds()).toEqual(['sec-1', 'sec-2']);

    // Thu hẹp xuống còn term-1 -> getSections nhận termId='term-1' (không truyền academicYear), loại bỏ sec-2 khỏi sectionIds và options
    component.onTermSelectionChange({ academicYear: '2025-2026', termId: null, termIds: ['term-1'] });
    expect(sectionSvc.getSections).toHaveBeenLastCalledWith('term-1', undefined, undefined, 0, 20, undefined);
    expect(component.sectionIds()).toEqual(['sec-1']);
    expect(component.sectionSelect.options().map(s => s.id)).toEqual(['sec-1']);

    // Đổi sang học kỳ khác không chứa sec-1 -> xóa sạch lựa chọn lớp cũ
    component.onTermSelectionChange({ academicYear: '2025-2026', termId: null, termIds: ['term-2'] });
    expect(component.sectionIds()).toEqual([]);
    expect(component.sectionSelect.options().map(s => s.id)).toEqual(['sec-2']);
  });

  it('onLecturerStudentDropdownOpen truyền academicYear và lọc đúng termIds khi chưa chọn lớp', async () => {
    await setupWithRoles(['LECTURER'], undefined, 'lec-1');
    const sections = [
      {
        id: 'sec-1', code: 'CS101-01', courseId: 'c1', courseCode: 'CS101', courseName: 'Nhập môn',
        syllabusId: 'sy1', termId: 'term-1', lecturerIds: ['lec-1'], status: 'OPEN',
      },
      {
        id: 'sec-2', code: 'CS102-01', courseId: 'c2', courseCode: 'CS102', courseName: 'Cấu trúc DL',
        syllabusId: 'sy2', termId: 'term-2', lecturerIds: ['lec-1'], status: 'OPEN',
      },
      {
        id: 'sec-3', code: 'CS103-01', courseId: 'c3', courseCode: 'CS103', courseName: 'Mạng máy tính',
        syllabusId: 'sy3', termId: 'term-3', lecturerIds: ['lec-1'], status: 'OPEN',
      },
    ];
    sectionSvc.getSections.mockReturnValue(of({ ...emptyPage, content: sections }));

    component.selectDimension('STUDENT');
    component.onTermSelectionChange({ academicYear: '2025-2026', termId: null, termIds: ['term-1', 'term-2'] });
    component.onLecturerStudentDropdownOpen(true);

    expect(sectionSvc.getSections).toHaveBeenCalledWith(undefined, undefined, undefined, 0, 100, undefined, '2025-2026');
    expect(enrollmentSvc.getEnrollmentsBySections).toHaveBeenCalledTimes(1);
    expect(enrollmentSvc.getEnrollmentsBySections).toHaveBeenCalledWith(['sec-1', 'sec-2'], 'ENROLLED');
    expect(enrollmentSvc.getEnrollments).not.toHaveBeenCalled();
  });

  it('batch enrollments lỗi 403: hiện thông báo lỗi rõ ràng, dropdown rỗng, màn analytics không vỡ', async () => {
    await setupWithRoles(['LECTURER'], undefined, 'lec-1');
    enrollmentSvc.getEnrollmentsBySections.mockReturnValue(throwError(() => new HttpErrorResponse({
      status: 403,
      error: { status: 403, code: 'FORBIDDEN', message: 'Forbidden' },
    })));

    component.selectDimension('STUDENT');
    component.onSectionIdsChange(['sec-1']);
    component.onLecturerStudentDropdownOpen(true);
    fixture.detectChanges();

    expect(enrollmentSvc.getEnrollments).not.toHaveBeenCalled();
    expect(component.lecturerStudentOptions()).toEqual([]);
    expect(component.lecturerStudentsError()?.kind).toBe('FORBIDDEN');
    const text = (fixture.nativeElement as HTMLElement).textContent ?? '';
    expect(text).toContain('Không tải được danh sách sinh viên');
  });

  it('cấp kết quả hợp lý theo từng chiều/phân loại và tự động xóa level không hợp lệ khi chuyển chiều', async () => {
    // ADMIN / DEAN: kiểm tra từng chiều
    component.selectDimension('TIME_TERM');
    expect(component.availableLevelOptions().map(o => o.value)).toEqual(['PLO', 'PI', 'CLO']);
    expect(component.showLevelFilter()).toBe(true);
    expect(component.levelPlaceholder()).toBe('Mặc định của chiều');

    // Khi chọn Phiên bản CTĐT trên TIME_TERM -> thu hẹp còn PLO/PI
    component.onProgramVersionChange('pv-1');
    expect(component.availableLevelOptions().map(o => o.value)).toEqual(['PLO', 'PI']);
    expect(component.showLevelFilter()).toBe(true);

    // Khi chọn thêm Học phần hoặc Lớp học phần -> cố định CLO, ẩn dropdown Cấp kết quả và gửi level='CLO'
    component.onCourseChange('c1');
    expect(component.availableLevelOptions().map(o => o.value)).toEqual(['CLO']);
    expect(component.showLevelFilter()).toBe(false);
    expect(component.fixedLevelLabel()).toBe('CLO');
    expect(component.buildQuery().level).toBe('CLO');

    component.onProgramVersionChange(null);
    component.onCourseChange(null);

    component.selectDimension('COURSE_SECTIONS');
    expect(component.availableLevelOptions().map(o => o.value)).toEqual(['CLO']);
    expect(component.showLevelFilter()).toBe(false);
    expect(component.fixedLevelLabel()).toBe('CLO');

    component.selectDimension('COHORT');
    expect(component.availableLevelOptions().map(o => o.value)).toEqual(['PLO', 'PI']);
    expect(component.showLevelFilter()).toBe(true);

    component.selectDimension('ASSESSMENT_COMPONENT');
    expect(component.availableLevelOptions().map(o => o.value)).toEqual(['ASSESSMENT_CLO']);
    expect(component.showLevelFilter()).toBe(false);
    expect(component.fixedLevelLabel()).toBe('CLO theo bài');

    component.selectDimension('CURRICULUM_CLASSIFICATION');
    component.onClassificationTypeChange('PLO_CATEGORY');
    expect(component.availableLevelOptions().map(o => o.value)).toEqual(['PLO']);
    expect(component.showLevelFilter()).toBe(false);
    expect(component.fixedLevelLabel()).toBe('PLO');

    component.onClassificationTypeChange('COURSE_TYPE');
    expect(component.availableLevelOptions().map(o => o.value)).toEqual(['CLO']);
    expect(component.showLevelFilter()).toBe(false);

    component.onClassificationTypeChange('BLOOM_LEVEL');
    expect(component.availableLevelOptions().map(o => o.value)).toEqual(['CLO']);
    expect(component.showLevelFilter()).toBe(false);

    component.selectDimension('COURSE_LECTURER');
    expect(component.availableLevelOptions().map(o => o.value)).toEqual(['CLO']);
    expect(component.showLevelFilter()).toBe(false);

    component.selectDimension('STUDENT');
    expect(component.availableLevelOptions().map(o => o.value)).toEqual(['PLO', 'PI', 'CLO']);
    expect(component.showLevelFilter()).toBe(true);
    component.onProgramVersionChange('pv-1');
    expect(component.availableLevelOptions().map(o => o.value)).toEqual(['PLO', 'PI']);
    component.onSectionIdsChange(['sec-1']);
    expect(component.availableLevelOptions().map(o => o.value)).toEqual(['CLO']);
    expect(component.showLevelFilter()).toBe(false);
    component.onProgramVersionChange(null);

    // Chuyển từ TIME_TERM (level=PLO) sang COURSE_SECTIONS -> tự reset level về null
    component.selectDimension('TIME_TERM');
    component.level.set('PLO');
    expect(component.buildQuery().level).toBe('PLO');
    component.selectDimension('COURSE_SECTIONS');
    expect(component.level()).toBeNull();
    expect(component.buildQuery().level).toBeUndefined();

    // LECTURER thuần túy: luôn cố định CLO hoặc CLO theo bài, ẩn dropdown Cấp kết quả
    await setupWithRoles(['LECTURER'], undefined, 'lec-1');
    component.selectDimension('TIME_TERM');
    expect(component.availableLevelOptions().map(o => o.value)).toEqual(['CLO']);
    expect(component.showLevelFilter()).toBe(false);
    component.selectDimension('COURSE_SECTIONS');
    expect(component.availableLevelOptions().map(o => o.value)).toEqual(['CLO']);
    expect(component.showLevelFilter()).toBe(false);
    component.selectDimension('ASSESSMENT_COMPONENT');
    expect(component.availableLevelOptions().map(o => o.value)).toEqual(['ASSESSMENT_CLO']);
    expect(component.showLevelFilter()).toBe(false);
    component.selectDimension('CURRICULUM_CLASSIFICATION');
    expect(component.availableLevelOptions().map(o => o.value)).toEqual(['CLO']);
    expect(component.showLevelFilter()).toBe(false);
    component.selectDimension('STUDENT');
    expect(component.availableLevelOptions().map(o => o.value)).toEqual(['CLO']);
    expect(component.showLevelFilter()).toBe(false);
  });

  it('ẩn bộ lọc dư, hiện đúng bộ lọc/dấu * bắt buộc theo từng chiều và không gửi tham số của bộ lọc bị ẩn', async () => {
    const el = fixture.nativeElement as HTMLElement;

    // 1. COURSE_SECTIONS: ẩn Phiên bản CTĐT, Khóa, Cấp kết quả; ADMIN bắt buộc Học phần hoặc Lớp
    component.programVersionId.set('pv-1');
    component.cohortsText.set('K22');
    component.selectDimension('COURSE_SECTIONS');
    fixture.detectChanges();
    expect(el.querySelector('#f-pv')).toBeNull();
    expect(el.querySelector('#f-course')).not.toBeNull();
    expect(el.querySelector('#f-term')).not.toBeNull();
    expect(el.querySelector('#f-section')).not.toBeNull();
    expect(el.querySelector('#f-level')).toBeNull();
    expect(el.querySelector('#f-cohort')).toBeNull();
    expect(component.isProgramVersionRequired()).toBe(false);
    expect(component.isCourseRequired()).toBe(true);
    expect(component.isSectionRequired()).toBe(true);
    expect(component.buildQuery().programVersionId).toBeUndefined();
    expect(component.buildQuery().cohorts).toBeUndefined();

    // 2. COHORT: chỉ giữ Phiên bản CTĐT (*), Lần tính, Cấp kết quả, Khóa, Chuẩn, Trạng thái đạt
    component.courseId.set('c1');
    component.termIds.set(['term-1']);
    component.sectionIds.set(['sec-1']);
    component.selectDimension('COHORT');
    fixture.detectChanges();
    expect(el.querySelector('#f-pv')).not.toBeNull();
    expect(el.querySelector('#f-course')).toBeNull();
    expect(el.querySelector('#f-term')).toBeNull();
    expect(el.querySelector('#f-section')).toBeNull();
    expect(el.querySelector('#f-level')).not.toBeNull();
    expect(el.querySelector('#f-cohort')).not.toBeNull();
    expect(component.isProgramVersionRequired()).toBe(true);
    const cohortQuery = component.buildQuery();
    expect(cohortQuery.programVersionId).toBe('pv-1');
    expect(cohortQuery.courseId).toBeUndefined();
    expect(cohortQuery.termIds).toBeUndefined();
    expect(cohortQuery.sectionIds).toBeUndefined();
    expect(cohortQuery.cohorts).toEqual(['K22']);
    component.programVersionId.set(null);
    expect(component.scopeValidationMessage()).toContain('Phiên bản CTĐT');

    // 3. ASSESSMENT_COMPONENT: ẩn Học kỳ, Cấp kết quả, Khóa; bắt buộc Phiên bản CTĐT hoặc Học phần
    component.programVersionId.set(null);
    component.courseId.set(null);
    component.selectDimension('ASSESSMENT_COMPONENT');
    fixture.detectChanges();
    expect(el.querySelector('#f-pv')).not.toBeNull();
    expect(el.querySelector('#f-course')).not.toBeNull();
    expect(el.querySelector('#f-term')).toBeNull();
    expect(el.querySelector('#f-section')).not.toBeNull();
    expect(el.querySelector('#f-level')).toBeNull();
    expect(el.querySelector('#f-cohort')).toBeNull();
    expect(component.isProgramVersionRequired()).toBe(true);
    expect(component.isCourseRequired()).toBe(true);
    expect(component.buildQuery().termIds).toBeUndefined();

    // 4. CURRICULUM_CLASSIFICATION theo từng classificationType
    component.selectDimension('CURRICULUM_CLASSIFICATION');
    component.onClassificationTypeChange('PLO_CATEGORY');
    fixture.detectChanges();
    expect(el.querySelector('#f-pv')).not.toBeNull();
    expect(el.querySelector('#f-cohort')).not.toBeNull();
    expect(el.querySelector('#f-course')).toBeNull();
    expect(el.querySelector('#f-term')).toBeNull();
    expect(el.querySelector('#f-section')).toBeNull();
    expect(el.querySelector('#f-subject')).toBeNull();
    expect(component.isProgramVersionRequired()).toBe(true);

    component.onClassificationTypeChange('COURSE_TYPE');
    fixture.detectChanges();
    expect(el.querySelector('#f-pv')).not.toBeNull();
    expect(el.querySelector('#f-term')).not.toBeNull();
    expect(el.querySelector('#f-cohort')).toBeNull();
    expect(el.querySelector('#f-course')).toBeNull();
    expect(el.querySelector('#f-section')).toBeNull();
    expect(component.isProgramVersionRequired()).toBe(true);

    component.onClassificationTypeChange('BLOOM_LEVEL');
    fixture.detectChanges();
    expect(el.querySelector('#f-pv')).not.toBeNull();
    expect(el.querySelector('#f-course')).not.toBeNull();
    expect(el.querySelector('#f-section')).not.toBeNull();
    expect(el.querySelector('#f-term')).toBeNull();
    expect(el.querySelector('#f-cohort')).toBeNull();
    expect(component.isProgramVersionRequired()).toBe(false);
    expect(component.isCourseRequired()).toBe(false);

    // 5. STUDENT: hiện thêm bộ lọc Khóa (#f-cohort) và bắt buộc 1 trong 3 phạm vi
    component.programVersionId.set(null);
    component.courseId.set(null);
    component.sectionIds.set([]);
    component.selectDimension('STUDENT');
    fixture.detectChanges();
    expect(el.querySelector('#f-cohort')).not.toBeNull();
    expect(component.isProgramVersionRequired()).toBe(true);
    expect(component.isCourseRequired()).toBe(true);
    expect(component.isSectionRequired()).toBe(true);
    expect(component.buildQuery().cohorts).toEqual(['K22']);

    // 6. DEAN ở BLOOM_LEVEL phải bắt buộc Phiên bản CTĐT hoặc Học phần
    await setupWithRoles(['DEAN'], 'fac-cntt');
    component.selectDimension('CURRICULUM_CLASSIFICATION');
    component.onClassificationTypeChange('BLOOM_LEVEL');
    expect(component.isProgramVersionRequired()).toBe(true);
    expect(component.isCourseRequired()).toBe(true);
    expect(component.scopeValidationMessage()).toContain('Phiên bản CTĐT hoặc Học phần');
  });
});
