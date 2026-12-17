import { HttpErrorResponse } from '@angular/common/http';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ActivatedRoute, convertToParamMap, Router } from '@angular/router';
import {
  IAggregateResultResponse,
  ICalculationRunResponse,
  IStudentResultResponse,
} from '@models/measurement/measurement.model';
import { AuthService } from '@services/auth/auth.service';
import { SectionService } from '@services/course/section.service';
import { TermService } from '@services/course/term.service';
import { CalculationService } from '@services/measurement/calculation.service';
import { ReportService } from '@services/measurement/report.service';
import { ProgramVersionService } from '@services/program/program-version.service';
import { ToastrService } from 'ngx-toastr';
import { EMPTY, of, Subject, throwError } from 'rxjs';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { CalculationsPageComponent } from './calculations-page.component';

const emptyPage = { content: [], page: 0, size: 20, totalElements: 0, totalPages: 0, last: true };

function createAuthMock(
  roles: readonly string[],
  facultyId?: string,
  userId = 'lec-1',
) {
  const isGlobal = roles.includes('ADMIN');
  const isFm = roles.includes('DEAN') || roles.includes('VICE_DEAN');
  const isFacultyScoped = isFm && !isGlobal;
  const isLecOnly = roles.includes('LECTURER') && !isGlobal && !isFm;
  return {
    getRoles: () => [...roles],
    getUserId: () => userId,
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

const sampleRuns: ICalculationRunResponse[] = [
  {
    id: 'run-1',
    scope: 'SECTION',
    scopeRef: { sectionIds: ['sec-1', 'sec-2'], termId: 'term-1' },
    programVersionId: 'pv-1',
    programCode: 'CNTT',
    programName: 'Công nghệ thông tin',
    programVersion: 'v2024',
    termCode: 'HK1-2526',
    courseCode: 'CS101',
    courseName: 'Nhập môn lập trình',
    sectionCodes: ['CS101-01'],
    lockKey: 'k1',
    official: true,
    stale: false,
    status: 'SUCCESS',
    studentResultCount: 40,
    aggregateResultCount: 3,
    startedAt: '2026-11-26T02:00:00',
  },
];

const sampleAggregates: IAggregateResultResponse[] = [
  {
    id: 'agg-1',
    runId: 'run-1',
    level: 'CLO',
    subjectId: 'clo-1',
    subjectCode: 'CLO1',
    sectionCode: 'CS101-01',
    courseCode: 'CS101',
    courseName: 'Nhập môn lập trình',
    assessmentName: 'Giữa kỳ',
    assessmentType: 'MIDTERM',
    termCode: 'HK1-2526',
    counts: { enrolled: 40, passed: 32, failed: 8 },
    evaluated: 40,
    insufficientData: 0,
    mean: 0.8,
    passRate: 0.8,
    passRateOfEnrolled: 0.8,
  },
  {
    id: 'agg-2',
    runId: 'run-1',
    level: 'PLO',
    subjectId: 'plo-1',
    subjectCode: 'PLO1',
    sectionCode: null,
    assessmentName: null,
    programCode: 'CNTT',
    programName: 'Công nghệ thông tin',
    programVersion: 'v2024',
    counts: { enrolled: 40, passed: 30, failed: 10 },
    evaluated: 40,
    insufficientData: 0,
    mean: 0.75,
    passRate: 0.75,
    passRateOfEnrolled: 0.75,
  },
];

const sampleStudents: IStudentResultResponse[] = [
  {
    id: 'sr-1',
    runId: 'run-1',
    level: 'CLO',
    subjectId: 'clo-1',
    subjectCode: 'CLO1',
    sectionCode: 'CS101-01',
    courseCode: 'CS101',
    courseName: 'Nhập môn lập trình',
    assessmentName: 'Giữa kỳ',
    assessmentType: 'MIDTERM',
    termCode: 'HK1-2526',
    studentId: 'st-1',
    studentCode: 'SV001',
    status: 'COMPUTED',
    value: 0.85,
    passThreshold: 0.5,
    passed: true,
  },
];

describe('CalculationsPageComponent', () => {
  let fixture: ComponentFixture<CalculationsPageComponent>;
  let component: CalculationsPageComponent;
  let calcSvc: {
    getCalculationRuns: ReturnType<typeof vi.fn>;
    getCalculationRun: ReturnType<typeof vi.fn>;
    getAggregateResults: ReturnType<typeof vi.fn>;
    getStudentResults: ReturnType<typeof vi.fn>;
    triggerCalculation: ReturnType<typeof vi.fn>;
  };
  let pvSvc: { getProgramVersions: ReturnType<typeof vi.fn>; getProgramVersionById: ReturnType<typeof vi.fn>; };
  let sectionSvc: { getSections: ReturnType<typeof vi.fn>; getSection: ReturnType<typeof vi.fn>; };
  let termSvc: { getGroupedTerms: ReturnType<typeof vi.fn>; getTerms: ReturnType<typeof vi.fn>; getTermById: ReturnType<typeof vi.fn>; };
  let toastr: {
    success: ReturnType<typeof vi.fn>;
    error: ReturnType<typeof vi.fn>;
    warning: ReturnType<typeof vi.fn>;
    info: ReturnType<typeof vi.fn>;
  };

  async function setup(options: {
    roles?: readonly string[];
    facultyId?: string;
    userId?: string;
    routeId?: string;
  } = {}): Promise<void> {
    TestBed.resetTestingModule();
    const roles = options.roles ?? ['ADMIN'];
    calcSvc = {
      getCalculationRuns: vi.fn(() => of({ ...emptyPage, content: sampleRuns, totalElements: 1, totalPages: 1 })),
      getCalculationRun: vi.fn(() => of(sampleRuns[0])),
      getAggregateResults: vi.fn(() => of({ ...emptyPage, content: sampleAggregates, totalElements: 2, totalPages: 1, last: true })),
      getStudentResults: vi.fn(() => of({ ...emptyPage, content: sampleStudents, totalElements: 1, totalPages: 1, last: true })),
      triggerCalculation: vi.fn(() => of(sampleRuns[0])),
    };
    pvSvc = {
      getProgramVersions: vi.fn(() => of({
        ...emptyPage,
        content: [{ id: 'pv-1', programId: 'p1', version: 'v2024', status: 'ACTIVE' }],
      })),
      getProgramVersionById: vi.fn(() => EMPTY),
    };
    sectionSvc = {
      getSections: vi.fn(() => of({
        ...emptyPage,
        content: [
          { id: 'sec-1', code: 'CS101-01', courseId: 'c1', syllabusId: 'sy1', termId: 'term-1', lecturerIds: ['lec-1'], status: 'OPEN' },
          { id: 'sec-2', code: 'CS101-02', courseId: 'c1', syllabusId: 'sy1', termId: 'term-1', lecturerIds: ['lec-2'], status: 'OPEN' },
          { id: 'sec-3', code: 'CS102-01', courseId: 'c2', syllabusId: 'sy2', termId: 'term-1', lecturerIds: ['lec-1'], status: 'OPEN' },
        ],
      })),
      getSection: vi.fn(() => EMPTY),
    };
    termSvc = {
      getGroupedTerms: vi.fn(() => of([])),
      getTerms: vi.fn(() => of(emptyPage)),
      getTermById: vi.fn(() => EMPTY),
    };
    toastr = { success: vi.fn(), error: vi.fn(), warning: vi.fn(), info: vi.fn() };

    const paramMap = options.routeId ? convertToParamMap({ id: options.routeId }) : convertToParamMap({});

    await TestBed.configureTestingModule({
      imports: [CalculationsPageComponent],
      providers: [
        { provide: AuthService, useValue: createAuthMock(roles, options.facultyId, options.userId ?? 'lec-1') },
        { provide: CalculationService, useValue: calcSvc },
        { provide: ProgramVersionService, useValue: pvSvc },
        { provide: SectionService, useValue: sectionSvc },
        { provide: TermService, useValue: termSvc },
        { provide: ReportService, useValue: { traceStudentResult: vi.fn(), traceAssessmentCloResult: vi.fn(), traceScore: vi.fn() } },
        { provide: ActivatedRoute, useValue: { snapshot: { paramMap, queryParamMap: convertToParamMap({}) } } },
        { provide: Router, useValue: { navigate: vi.fn(() => Promise.resolve(true)) } },
        { provide: ToastrService, useValue: toastr },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(CalculationsPageComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  }

  beforeEach(async () => {
    await setup({ roles: ['ADMIN'] });
  });

  it('không tải trước dropdown danh mục lúc mới vào trang và không gọi trùng aggregate-results?size=100 khi trang đầu đã đủ', () => {
    expect(pvSvc.getProgramVersions).not.toHaveBeenCalled();
    expect(sectionSvc.getSections).not.toHaveBeenCalled();
    expect(termSvc.getGroupedTerms).not.toHaveBeenCalled();
    expect(termSvc.getTerms).not.toHaveBeenCalled();

    expect(calcSvc.getAggregateResults).toHaveBeenCalledTimes(1);
    expect(calcSvc.getAggregateResults).toHaveBeenCalledWith('run-1', undefined, undefined, 0, 20);
    expect(calcSvc.getStudentResults).not.toHaveBeenCalled();
    expect(component.subjectOptions().map(o => o.id)).toEqual(['clo-1', 'plo-1']);

    component.onTabChange(1);
    fixture.detectChanges();
    expect(calcSvc.getAggregateResults).toHaveBeenCalledTimes(1);
    expect(calcSvc.getStudentResults).toHaveBeenCalledTimes(1);
  });

  it('hiển thị ngữ cảnh lớp/học phần/CTĐT trực tiếp từ DTO trên cả 3 bảng', () => {
    const text = (fixture.nativeElement as HTMLElement).textContent ?? '';
    expect(text).toContain('Lớp học phần · CS101-01 · CS101 · HK1-2526 · CNTT v2024');
    expect(text).toContain('CS101-01 · CS101 - Nhập môn lập trình · HK1-2526');
    expect(text).toContain('CNTT v2024');

    component.onTabChange(1);
    fixture.detectChanges();
    expect((fixture.nativeElement as HTMLElement).textContent).toContain('CS101-01 · CS101 - Nhập môn lập trình · HK1-2526');
  });

  it('LECTURER (only): cố định scope=SECTION, ẩn programVersionId, lọc lớp giảng viên dạy và KHÔNG gửi programVersionId trong payload', async () => {
    await setup({ roles: ['LECTURER'], userId: 'lec-1' });
    const el = fixture.nativeElement as HTMLElement;

    expect(component.isLecturerOnly).toBe(true);
    expect(component.availableScopes).toEqual(['SECTION']);
    expect(el.querySelector('#calc-pv')).toBeNull();
    expect(el.querySelector('#calc-cohorts')).toBeNull();
    expect(el.querySelector('#calc-filter-pv')).toBeNull();

    component.onScopeChange('PROGRAM');
    expect(component.selectedScope()).toBe('SECTION');

    component.sectionSelect.onOpenChange(true);
    expect(component.sectionSelect.options().map(s => s.id)).toEqual(['sec-1', 'sec-3']);

    component.triggerRun();
    expect(toastr.warning).toHaveBeenCalledWith('Vui lòng chọn ít nhất một lớp học phần cho phạm vi lớp học phần');
    expect(calcSvc.triggerCalculation).not.toHaveBeenCalled();

    component.selectedProgramVersionId.set('pv-leaked');
    component.onSectionIdsChange(['sec-1']);
    component.triggerRun();

    expect(calcSvc.triggerCalculation).toHaveBeenCalledTimes(1);
    const payload = calcSvc.triggerCalculation.mock.calls[0][0] as Record<string, unknown>;
    expect(payload).toEqual({
      scope: 'SECTION',
      sectionIds: ['sec-1'],
      official: true,
    });
    expect(Object.keys(payload)).not.toContain('programVersionId');
    expect(Object.keys(payload)).not.toContain('cohorts');
  });

  it('LECTURER (only): mặc định cấp CLO, ẩn PI/PLO, lọc sectionId trong chi tiết và ẩn truy vết PI/PLO', async () => {
    await setup({ roles: ['LECTURER'], userId: 'lec-1' });

    expect(component.selectedLevel()).toBe('CLO');
    expect(component.availableLevelOptions.map(o => o.value)).toEqual(['CLO']);
    expect(calcSvc.getAggregateResults).toHaveBeenCalledWith('run-1', 'CLO', undefined, 0, 20);

    component.onLevelFilterChange('PLO');
    expect(component.selectedLevel()).toBe('CLO');

    component.detailSectionSelect.onOpenChange(true);
    expect(component.detailSectionSelect.options().map(s => s.id)).toEqual(['sec-1']);

    component.onDetailSectionChange('sec-1');
    expect(calcSvc.getAggregateResults).toHaveBeenLastCalledWith('run-1', 'CLO', 'sec-1', 0, 20);

    expect(component.canTraceResult('CLO')).toBe(true);
    expect(component.canTraceResult('PI')).toBe(false);
    expect(component.canTraceResult('PLO')).toBe(false);

    calcSvc.getStudentResults.mockReturnValue(of({
      ...emptyPage,
      content: [
        ...sampleStudents,
        { ...sampleStudents[0], id: 'sr-plo', level: 'PLO', subjectId: 'plo-1', subjectCode: 'PLO1' },
      ],
      totalElements: 2,
      totalPages: 1,
      last: true,
    }));
    component.onTabChange(1);
    fixture.detectChanges();
    const traceButtons = Array.from((fixture.nativeElement as HTMLElement).querySelectorAll('button'))
      .filter(b => b.textContent?.includes('Truy vết ngược'));
    expect(traceButtons.length).toBe(1);
  });

  it('DEAN / VICE_DEAN: lọc CTĐT theo facultyId và bắt buộc chọn programVersionId khi scope là PROGRAM', async () => {
    await setup({ roles: ['DEAN'], facultyId: 'fac-cntt' });

    expect(component.isFacultyScoped).toBe(true);
    component.pvSelect.onOpenChange(true);
    expect(pvSvc.getProgramVersions).toHaveBeenCalledWith(0, 20, undefined, 'fac-cntt', undefined, undefined, undefined);

    component.filterPvSelect.onOpenChange(true);
    expect(pvSvc.getProgramVersions).toHaveBeenCalledWith(0, 20, undefined, 'fac-cntt', undefined, undefined, undefined);

    component.onScopeChange('PROGRAM');
    expect(component.requiresProgramVersion()).toBe(true);
    expect(component.triggerForm.controls.programVersionId.invalid).toBe(true);

    component.triggerRun();
    expect(toastr.warning).toHaveBeenCalledWith('Vui lòng chọn phiên bản CTĐT thuộc Khoa của bạn cho phạm vi này');
    expect(calcSvc.triggerCalculation).not.toHaveBeenCalled();

    component.onProgramVersionChange('pv-1');
    expect(component.triggerForm.controls.programVersionId.valid).toBe(true);
    component.triggerRun();
    expect(calcSvc.triggerCalculation).toHaveBeenCalledWith(expect.objectContaining({
      scope: 'PROGRAM',
      programVersionId: 'pv-1',
    }));
  });

  it('phép hợp quyền: ADMIN + LECTURER dùng quyền Global, DEAN/VICE_DEAN + LECTURER dùng quyền Khoa (không phải lecturer-only)', async () => {
    await setup({ roles: ['ADMIN', 'LECTURER'], facultyId: 'fac-1' });
    expect(component.isGlobal).toBe(true);
    expect(component.isLecturerOnly).toBe(false);
    expect(component.availableScopes).toEqual(['SECTION', 'PROGRAM']);
    expect((fixture.nativeElement as HTMLElement).querySelector('#calc-cohorts')).toBeNull();
    component.onScopeChange('COHORT');
    expect(component.selectedScope()).toBe('SECTION');

    await setup({ roles: ['VICE_DEAN', 'LECTURER'], facultyId: 'fac-1' });
    expect(component.isFacultyScoped).toBe(true);
    expect(component.isLecturerOnly).toBe(false);
    expect(component.scopedFacultyId).toBe('fac-1');
  });

  it('PI COMPUTED hiển thị đúng X/Y đóng góp và ratio từ payload mẫu', () => {
    const piComputed: IStudentResultResponse = {
      id: 'sr-pi-1',
      runId: 'run-1',
      level: 'PI',
      subjectId: 'pi-1',
      subjectCode: 'PI1.1',
      studentId: 'st-1',
      studentCode: 'SV001',
      status: 'COMPUTED',
      value: 0.74,
      passThreshold: 0.6,
      passed: true,
      completeness: { requiredCount: 5, availableCount: 4, ratio: 0.8 },
    };
    calcSvc.getStudentResults.mockReturnValue(of({
      ...emptyPage,
      content: [piComputed],
      totalElements: 1,
      totalPages: 1,
      last: true,
    }));
    component.onTabChange(1);
    fixture.detectChanges();

    const text = (fixture.nativeElement as HTMLElement).textContent ?? '';
    expect(text).toContain('Đã có 4/5 đóng góp (80.0%)');
    expect(text).toContain('PI tính từ lần học gần nhất của từng môn');
  });

  it('PI INSUFFICIENT_DATA hiển thị nhãn Thiếu dữ liệu + X/Y và không hiển thị 0%', () => {
    const piInsufficient: IStudentResultResponse = {
      id: 'sr-pi-2',
      runId: 'run-1',
      level: 'PI',
      subjectId: 'pi-1',
      subjectCode: 'PI1.1',
      studentId: 'st-1',
      studentCode: 'SV001',
      status: 'INSUFFICIENT_DATA',
      completeness: { requiredCount: 5, availableCount: 2, ratio: 0.4 },
    };
    calcSvc.getStudentResults.mockReturnValue(of({
      ...emptyPage,
      content: [piInsufficient],
      totalElements: 1,
      totalPages: 1,
      last: true,
    }));
    component.onTabChange(1);
    fixture.detectChanges();

    const text = (fixture.nativeElement as HTMLElement).textContent ?? '';
    expect(text).toContain('Đã có 2/5 đóng góp (40.0%)');
    expect(text).toContain('Thiếu dữ liệu');
    const piRow = Array.from((fixture.nativeElement as HTMLElement).querySelectorAll('tr'))
      .find(r => (r.textContent ?? '').includes('PI1.1'));
    expect(piRow).toBeTruthy();
    expect(piRow?.textContent ?? '').toContain('Đã có 2/5 đóng góp (40.0%)');
    // Không hiển thị "0%" bịa cho thiếu dữ liệu ("40.0%" hợp lệ chứa substring này nên tách token).
    const piCellsText = Array.from(piRow?.querySelectorAll('td') ?? []).map(c => (c.textContent ?? '').trim());
    expect(piCellsText).not.toContain('0%');
    expect(piCellsText.join(' ')).not.toMatch(/(^|[^0-9.])0%(?![0-9])/);
  });

  it('payload thiếu completeness vẫn hiển thị placeholder và chú thích lần học gần nhất, không vỡ trang', () => {
    const piMissing: IStudentResultResponse = {
      id: 'sr-pi-3',
      runId: 'run-1',
      level: 'PI',
      subjectId: 'pi-1',
      subjectCode: 'PI1.1',
      studentId: 'st-1',
      studentCode: 'SV001',
      status: 'COMPUTED',
      value: 0.9,
      passThreshold: 0.6,
      passed: true,
    };
    calcSvc.getStudentResults.mockReturnValue(of({
      ...emptyPage,
      content: [piMissing],
      totalElements: 1,
      totalPages: 1,
      last: true,
    }));
    component.onTabChange(1);
    fixture.detectChanges();

    const text = (fixture.nativeElement as HTMLElement).textContent ?? '';
    const piRow = Array.from((fixture.nativeElement as HTMLElement).querySelectorAll('tr'))
      .find(r => (r.textContent ?? '').includes('PI1.1'));
    expect(piRow).toBeTruthy();
    expect(piRow?.textContent ?? '').not.toContain('Đã có');
    expect(text).toContain('PI tính từ lần học gần nhất của từng môn');
    expect(text).toContain('SV001');
    expect(component.formatCompletenessRatio(undefined)).toBe('-');
    expect(component.formatCompletenessRatio({ requiredCount: 0, availableCount: 0, ratio: 0 })).toBe('-');
  });

  it('xử lý deep-link /calculation-runs/:id nhận 403 Forbidden thân thiện và tắt spinner', async () => {
    await setup({ roles: ['LECTURER'], routeId: 'run-other' });
    calcSvc.getCalculationRun.mockReturnValue(throwError(() => new HttpErrorResponse({ status: 403 })));
    component.loadDeepLinkRun('run-other');
    fixture.detectChanges();

    expect(component.loadingDeepLinkRun()).toBe(false);
    expect(component.deepLinkRunError()?.kind).toBe('FORBIDDEN');
    const text = (fixture.nativeElement as HTMLElement).textContent ?? '';
    expect(text).toContain('Không có quyền truy cập');
    expect(text).toContain('Quay lại danh sách lượt tính');
  });

  it('hiển thị nhãn "Dữ liệu đã cũ" và StaleWarningComponent kèm staleReason khi lượt tính bị stale', async () => {
    await setup({ roles: ['ADMIN'] });
    const staleRun: ICalculationRunResponse = {
      ...sampleRuns[0],
      id: 'run-stale',
      stale: true,
      staleReason: 'Điểm vừa được ghi đè do phúc khảo',
    };
    calcSvc.getCalculationRuns.mockReturnValue(of({
      content: [staleRun],
      page: 0,
      size: 20,
      totalElements: 1,
      totalPages: 1,
      last: true,
    }));
    component.loadRuns();
    component.selectRun(staleRun);
    fixture.detectChanges();

    const text = (fixture.nativeElement as HTMLElement).textContent ?? '';
    expect(text).toContain('Dữ liệu đã cũ');
    expect(text).toContain('Điểm đã thay đổi sau lần tính');
    expect(text).toContain('Điểm vừa được ghi đè do phúc khảo');
  });

  it('nhận 202 PROCESSING thì mở khóa nút chạy, hiện thông báo chờ và tự polling tới khi SUCCESS', async () => {
    vi.useFakeTimers();
    try {
      await setup({ roles: ['ADMIN'] });
      const processingRun: ICalculationRunResponse = {
        ...sampleRuns[0],
        id: 'run-proc',
        status: 'PROCESSING',
        studentResultCount: 0,
        aggregateResultCount: 0,
      };
      const completedRun: ICalculationRunResponse = {
        ...sampleRuns[0],
        id: 'run-proc',
        status: 'SUCCESS',
        studentResultCount: 40,
        aggregateResultCount: 3,
      };
      calcSvc.triggerCalculation.mockReturnValue(of(processingRun));
      calcSvc.getCalculationRun.mockReturnValue(of(completedRun));
      calcSvc.getAggregateResults.mockClear();

      component.onSectionIdsChange(['sec-1']);
      component.triggerRun();
      fixture.detectChanges();

      expect(component.running()).toBe(false);
      expect(component.selectedRun()?.id).toBe('run-proc');
      expect(component.pollingRunIds()).toContain('run-proc');
      expect(toastr.info).toHaveBeenCalled();
      expect(calcSvc.getAggregateResults).not.toHaveBeenCalled();
      expect((fixture.nativeElement as HTMLElement).textContent ?? '').toContain('Lượt đo lường đang chạy nền, vui lòng chờ');

      await vi.advanceTimersByTimeAsync(3000);
      fixture.detectChanges();

      expect(calcSvc.getCalculationRun).toHaveBeenCalledWith('run-proc', { silent: true });
      expect(component.selectedRun()?.status).toBe('SUCCESS');
      expect(component.pollingRunIds()).not.toContain('run-proc');
      expect(toastr.success).toHaveBeenCalled();
      expect(calcSvc.getAggregateResults).toHaveBeenCalled();
    } finally {
      vi.useRealTimers();
    }
  });

  it('sau 5 giây HTTP chưa phản hồi thì tự nhả trạng thái chờ cứng và hiện thông báo đang chạy vui lòng chờ', async () => {
    vi.useFakeTimers();
    try {
      await setup({ roles: ['ADMIN'] });
      const pending$ = new Subject<ICalculationRunResponse>();
      calcSvc.triggerCalculation.mockReturnValue(pending$.asObservable());

      component.onSectionIdsChange(['sec-1']);
      component.triggerRun();
      fixture.detectChanges();
      expect(component.running()).toBe(true);
      expect(component.slowTriggerNotice()).toBe(false);

      await vi.advanceTimersByTimeAsync(5000);
      fixture.detectChanges();

      expect(component.running()).toBe(false);
      expect(component.slowTriggerNotice()).toBe(true);
      expect(toastr.info).toHaveBeenCalledWith('Lượt đo lường đang chạy nền, vui lòng chờ kết quả.');
      expect((fixture.nativeElement as HTMLElement).textContent ?? '').toContain('Lượt đo lường đang chạy, vui lòng chờ');

      pending$.next({ ...sampleRuns[0], id: 'run-late', status: 'SUCCESS' });
      pending$.complete();
      fixture.detectChanges();

      expect(component.slowTriggerNotice()).toBe(false);
      expect(component.selectedRun()?.id).toBe('run-late');
      expect(toastr.success).toHaveBeenCalled();
    } finally {
      vi.useRealTimers();
    }
  });

  it('hiển thị lý do lỗi ở cả bảng lịch sử, khối chi tiết và toast khi lượt đo trả về FAILED', async () => {
    await setup({ roles: ['ADMIN'] });
    const failedRun: ICalculationRunResponse = {
      ...sampleRuns[0],
      id: 'run-fail',
      status: 'FAILED',
      errorMessage: 'Chưa có lớp học phần có điểm để đo lường',
      studentResultCount: 0,
      aggregateResultCount: 0,
    };
    calcSvc.triggerCalculation.mockReturnValue(of(failedRun));
    calcSvc.getAggregateResults.mockClear();

    component.onSectionIdsChange(['sec-1']);
    component.triggerRun();
    fixture.detectChanges();

    expect(toastr.error).toHaveBeenCalledWith('Chưa có lớp học phần có điểm để đo lường');
    expect(calcSvc.getAggregateResults).not.toHaveBeenCalled();
    const host = fixture.nativeElement as HTMLElement;
    const text = host.textContent ?? '';
    expect(text).toContain('Đo lường thất bại');
    expect(text).toContain('Chưa có lớp học phần có điểm để đo lường');
    expect(text).toContain('Xem lý do lỗi');

    const failureRow = host.querySelector('[data-testid="run-failure-reason-run-fail"]');
    expect(failureRow).not.toBeNull();
    const failureCell = failureRow?.querySelector('td[colspan="8"]');
    expect(failureCell).not.toBeNull();
    expect(failureCell?.textContent ?? '').toContain('Lý do thất bại:');
    expect(failureCell?.textContent ?? '').toContain('Chưa có lớp học phần có điểm để đo lường');

    const mainRunRow = failureRow?.previousElementSibling;
    const statusCell = mainRunRow?.querySelectorAll('td')[2];
    expect(statusCell?.textContent ?? '').not.toContain('Chưa có lớp học phần có điểm để đo lường');
  });

  it('polling chuyển từ PROCESSING sang FAILED thì dừng polling và hiển thị lý do thất bại', async () => {
    vi.useFakeTimers();
    try {
      await setup({ roles: ['ADMIN'] });
      const processingRun: ICalculationRunResponse = {
        ...sampleRuns[0],
        id: 'run-poll-fail',
        status: 'PROCESSING',
        studentResultCount: 0,
        aggregateResultCount: 0,
      };
      const failedRun: ICalculationRunResponse = {
        ...processingRun,
        status: 'FAILED',
        errorMessage: 'Thiếu dữ liệu trọng số CLO',
      };
      calcSvc.triggerCalculation.mockReturnValue(of(processingRun));
      calcSvc.getCalculationRun.mockReturnValue(of(failedRun));

      component.onSectionIdsChange(['sec-1']);
      component.triggerRun();
      fixture.detectChanges();
      expect(component.pollingRunIds()).toContain('run-poll-fail');

      await vi.advanceTimersByTimeAsync(3000);
      fixture.detectChanges();

      expect(component.pollingRunIds()).not.toContain('run-poll-fail');
      expect(component.selectedRun()?.status).toBe('FAILED');
      expect(toastr.error).toHaveBeenCalledWith('Thiếu dữ liệu trọng số CLO');
      const text = (fixture.nativeElement as HTMLElement).textContent ?? '';
      expect(text).toContain('Đo lường thất bại');
      expect(text).toContain('Thiếu dữ liệu trọng số CLO');
    } finally {
      vi.useRealTimers();
    }
  });

  it('hiển thị thông báo lỗi mặc định khi lượt FAILED không có errorMessage', async () => {
    await setup({ roles: ['ADMIN'] });
    const failedWithoutMsg: ICalculationRunResponse = {
      ...sampleRuns[0],
      id: 'run-fail-empty',
      status: 'FAILED',
      errorMessage: '   ',
      studentResultCount: 0,
      aggregateResultCount: 0,
    };
    component.selectRun(failedWithoutMsg);
    fixture.detectChanges();

    const text = (fixture.nativeElement as HTMLElement).textContent ?? '';
    expect(text).toContain('Đo lường thất bại');
    expect(text).toContain('Lượt tính toán thất bại do lỗi xử lý');
  });
});
