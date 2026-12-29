import { HttpErrorResponse } from '@angular/common/http';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ActivatedRoute, convertToParamMap, Router } from '@angular/router';
import {
  CalculationStatus,
  ICalculationRunResponse,
  IExcludedStudentResponse,
} from '@models/measurement/measurement.model';
import { AuthService } from '@services/auth/auth.service';
import { SectionService } from '@services/course/section.service';
import { TermService } from '@services/course/term.service';
import { CalculationService } from '@services/measurement/calculation.service';
import { ReportService } from '@services/measurement/report.service';
import { ProgramVersionService } from '@services/program/program-version.service';
import { Paginate } from '@widget/paginate/paginate.model';
import { ToastrService } from 'ngx-toastr';
import { EMPTY, of, throwError } from 'rxjs';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { CalculationsPageComponent } from './calculations-page.component';

const emptyPage = { content: [], page: 0, size: 20, totalElements: 0, totalPages: 0, last: true };

// DỮ LIỆU THỬ NGHIỆM
const run = (id: string, status: CalculationStatus = 'SUCCESS'): ICalculationRunResponse => ({
  id, scope: 'SECTION', scopeRef: { sectionIds: ['sec-1'], termId: 'term-1' }, lockKey: `k-${id}`, official: true, stale: false, status,
  studentResultCount: 40, aggregateResultCount: 3, startedAt: '2026-12-01T02:00:00',
});
const httpError = (status: number, message = 'x'): HttpErrorResponse => new HttpErrorResponse({
  status, error: { status, code: 'X', message, fieldErrors: [] },
});

describe('CalculationsPageComponent: lọc, phân trang và lỗi kết quả đo lường (F06 US-27, US-29)', () => {
  let fixture: ComponentFixture<CalculationsPageComponent>;
  let component: CalculationsPageComponent;
  let calcSvc: Record<
    | 'getCalculationRuns'
    | 'getCalculationRun'
    | 'getAggregateResults'
    | 'getStudentResults'
    | 'getExcludedStudents'
    | 'triggerCalculation',
    ReturnType<typeof vi.fn>
  >;
  let toastr: Record<'success' | 'error' | 'warning' | 'info', ReturnType<typeof vi.fn>>;
  let router: { navigate: ReturnType<typeof vi.fn>; };

  async function setup(options: {
    lecturerOnly?: boolean; runs?: ICalculationRunResponse[]; query?: Record<string, string>; prepare?: () => void;
  } = {}): Promise<void> {
    const lecturerOnly = options.lecturerOnly ?? false;
    calcSvc = {
      getCalculationRuns: vi.fn(() => of({ ...emptyPage, content: options.runs ?? [run('run-1')], totalElements: 1, totalPages: 1 })),
      getCalculationRun: vi.fn(() => EMPTY),
      getAggregateResults: vi.fn(() => of(emptyPage)),
      getStudentResults: vi.fn(() => of(emptyPage)),
      getExcludedStudents: vi.fn(() => of(emptyPage)),
      triggerCalculation: vi.fn(() => EMPTY),
    };
    toastr = { success: vi.fn(), error: vi.fn(), warning: vi.fn(), info: vi.fn() };
    router = { navigate: vi.fn(() => Promise.resolve(true)) };
    options.prepare?.();
    await TestBed.configureTestingModule({
      imports: [CalculationsPageComponent],
      providers: [
        {
          provide: AuthService,
          useValue: {
            getRoles: () => [lecturerOnly ? 'LECTURER' : 'ADMIN'],
            getUserId: () => 'lec-1',
            isGlobalAnalyticsReader: () => !lecturerOnly,
            isFacultyManager: () => false,
            isFacultyManagerScoped: () => false,
            isLecturerOnly: () => lecturerOnly,
            canAccessProgramScope: () => !lecturerOnly,
            getScopedFacultyId: () => undefined,
          },
        },
        { provide: CalculationService, useValue: calcSvc },
        { provide: ProgramVersionService, useValue: { getProgramVersions: () => of(emptyPage), getProgramVersionById: () => EMPTY } },
        { provide: SectionService, useValue: { getSections: () => of(emptyPage), getSection: () => EMPTY } },
        { provide: TermService, useValue: { getGroupedTerms: () => of([]), getTerms: () => of(emptyPage), getTermById: () => EMPTY } },
        { provide: ReportService, useValue: { traceStudentResult: () => EMPTY, traceAssessmentCloResult: () => EMPTY, traceScore: () => EMPTY } },
        {
          provide: ActivatedRoute,
          useValue: { snapshot: { paramMap: convertToParamMap({}), queryParamMap: convertToParamMap(options.query ?? {}) } },
        },
        { provide: Router, useValue: router },
        { provide: ToastrService, useValue: toastr },
      ],
    }).compileComponents();
    fixture = TestBed.createComponent(CalculationsPageComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  }

  const pageText = (): string => {
    fixture.detectChanges();
    return (fixture.nativeElement as HTMLElement).textContent ?? '';
  };

  afterEach(() => {
    vi.useRealTimers();
  });

  describe('danh sách lượt tính', () => {
    it('đọc page, size từ URL; giá trị không hợp lệ bị bỏ qua', async () => {
      await setup({ query: { page: '2', size: '50' } });
      expect(calcSvc.getCalculationRuns).toHaveBeenCalledWith(undefined, 2, 50);

      TestBed.resetTestingModule();
      await setup({ query: { page: '-1', size: '1000' } });
      expect(calcSvc.getCalculationRuns).toHaveBeenCalledWith(undefined, 0, 20);
    });

    it('đổi trang gửi page zero-indexed; đổi cỡ trang hoặc lọc CTĐT quay về trang đầu và ghi vào URL', async () => {
      await setup();
      component.onRunsPageChange(new Paginate<ICalculationRunResponse>(3, 5, 100, 20));
      expect(calcSvc.getCalculationRuns).toHaveBeenLastCalledWith(undefined, 2, 20);

      component.onRunsSizeChange(new Paginate<ICalculationRunResponse>(3, 5, 100, 50));
      expect(calcSvc.getCalculationRuns).toHaveBeenLastCalledWith(undefined, 0, 50);

      component.onRunsPageChange(new Paginate<ICalculationRunResponse>(2, 5, 100, 50));
      component.onRunsFilterProgramVersionChange('pv-1');
      expect(calcSvc.getCalculationRuns).toHaveBeenLastCalledWith('pv-1', 0, 50);
      expect(router.navigate).toHaveBeenLastCalledWith([], expect.objectContaining({ queryParams: { page: 0, size: 50 } }));
    });

    it('giảng viên: đổi bộ lọc CTĐT không có tác dụng, không gửi programVersionId', async () => {
      await setup({ lecturerOnly: true });
      component.onRunsFilterProgramVersionChange('pv-1');
      component.onProgramVersionChange('pv-1');
      expect(calcSvc.getCalculationRuns).toHaveBeenCalledTimes(1);
      expect(component.selectedProgramVersionId()).toBeNull();
    });

    it('lỗi tải: hiện trạng thái lỗi, không hiện như danh sách rỗng', async () => {
      await setup({ prepare: () => calcSvc.getCalculationRuns.mockReturnValue(throwError(() => httpError(500))) });
      expect(component.loadingRuns()).toBe(false);
      expect(component.runsUserError()).not.toBeNull();
      expect((fixture.nativeElement as HTMLElement).querySelector('app-error-state')).not.toBeNull();
    });

    it('lượt đang chạy có sẵn trong danh sách được theo dõi tới khi xong, kể cả khi không phải lượt đang xem', async () => {
      vi.useFakeTimers();
      await setup({ runs: [run('run-1'), run('run-2', 'PROCESSING')] });
      expect(component.pollingRunIds()).toEqual(['run-2']);
      calcSvc.getCalculationRun.mockReturnValue(of(run('run-2')));
      calcSvc.getAggregateResults.mockClear();

      await vi.advanceTimersByTimeAsync(3000);
      expect(component.runs().find(r => r.id === 'run-2')?.status).toBe('SUCCESS');
      expect(component.pollingRunIds()).toEqual([]);
      expect(component.selectedRun()?.id).toBe('run-1');
      expect(calcSvc.getAggregateResults).not.toHaveBeenCalled();
    });

    it('rời trang thì dừng hỏi trạng thái', async () => {
      vi.useFakeTimers();
      await setup({ runs: [run('run-2', 'PROCESSING')] });
      fixture.destroy();
      await vi.advanceTimersByTimeAsync(9000);
      expect(calcSvc.getCalculationRun).not.toHaveBeenCalled();
    });
  });

  describe('chạy đo lường', () => {
    it('gửi đúng học kỳ, lớp và cờ "không chính thức"', async () => {
      await setup();
      component.onTermSelectionChange({ academicYear: '2025-2026', termId: 'term-1', termIds: ['term-1'] });
      component.onSectionIdsChange(['sec-1']);
      component.onOfficialChange(false);
      component.triggerRun();
      expect(calcSvc.triggerCalculation).toHaveBeenCalledWith({
        scope: 'SECTION', sectionIds: ['sec-1'], official: false, termId: 'term-1',
      });
    });

    it('422: hiện lý do backend, nhả nút chạy và không thêm lượt vào danh sách', async () => {
      await setup();
      calcSvc.triggerCalculation.mockReturnValue(throwError(() => httpError(422, 'Lớp chưa có điểm.')));
      component.onSectionIdsChange(['sec-1']);
      component.triggerRun();
      expect(toastr.error).toHaveBeenCalledWith('Lớp chưa có điểm.');
      expect(component.running()).toBe(false);
      expect(component.runs().map(r => r.id)).toEqual(['run-1']);
    });
  });

  describe('bấm làm mới lượt đang xem', () => {
    it.each<[CalculationStatus, 'success' | 'error']>([['SUCCESS', 'success'], ['FAILED', 'error']])(
      'chuyển sang %s thì dừng theo dõi và báo kết quả',
      async (status, toast) => {
        await setup({ runs: [run('run-1', 'PROCESSING')] });
        calcSvc.getCalculationRun.mockReturnValue(of(run('run-1', status)));
        component.refreshSelectedRun();
        expect(component.selectedRun()?.status).toBe(status);
        expect(component.pollingRunIds()).toEqual([]);
        expect(toastr[toast]).toHaveBeenCalledTimes(1);
        expect(calcSvc.getAggregateResults).toHaveBeenCalledTimes(status === 'SUCCESS' ? 1 : 0);
      },
    );

    it('lỗi mạng: báo lỗi, vẫn tiếp tục theo dõi lượt đang chạy', async () => {
      await setup({ runs: [run('run-1', 'PROCESSING')] });
      calcSvc.getCalculationRun.mockReturnValue(throwError(() => httpError(503)));
      component.refreshSelectedRun();
      expect(toastr.error).toHaveBeenCalledTimes(1);
      expect(component.refreshingSelectedRun()).toBe(false);
      expect(component.pollingRunIds()).toEqual(['run-1']);
    });
  });

  describe('kết quả chi tiết', () => {
    it('403 ở bảng tổng hợp và bảng sinh viên: báo không đủ quyền thay vì hiện bảng rỗng', async () => {
      await setup();
      calcSvc.getAggregateResults.mockReturnValue(throwError(() => httpError(403)));
      calcSvc.getStudentResults.mockReturnValue(throwError(() => httpError(403)));
      component.onLevelFilterChange('PLO');
      expect(pageText()).toContain('Bạn không có quyền xem kết quả tổng hợp ở phạm vi hoặc cấp độ này.');

      component.onTabChange(1);
      expect(pageText()).toContain('Bạn không có quyền xem kết quả sinh viên ở phạm vi hoặc cấp độ này.');
      expect(component.loadingStudents()).toBe(false);
    });

    it('lỗi 500 xóa kết quả cũ để không đọc nhầm số liệu của bộ lọc trước', async () => {
      await setup();
      component.aggregateResults.set([{ id: 'agg-cu' } as never]);
      calcSvc.getAggregateResults.mockReturnValue(throwError(() => httpError(500)));
      component.onLevelFilterChange('PI');
      expect(component.aggregateResults()).toEqual([]);
      expect(component.aggregatesError()).not.toBeNull();
    });

    it('bộ lọc sinh viên: "Chưa đạt" gửi passed=false (không bị bỏ như giá trị rỗng), mã được cắt khoảng trắng, về trang đầu', async () => {
      await setup();
      component.onTabChange(1);
      component.onStuPageChange(new Paginate(3, 5, 100, 20));
      expect(calcSvc.getStudentResults).toHaveBeenLastCalledWith('run-1', expect.objectContaining({ page: 2, passed: undefined }));

      component.passedFilter.set('false');
      component.studentIdFilter.set('  st-1  ');
      component.selectedSubjectId.set('clo-1');
      component.onStudentFilterChange();
      expect(calcSvc.getStudentResults).toHaveBeenLastCalledWith('run-1', {
        level: undefined, sectionId: undefined, subjectId: 'clo-1', studentId: 'st-1', passed: false, page: 0, size: 20,
      });

      component.onStuSizeChange(new Paginate(1, 5, 100, 50));
      expect(calcSvc.getStudentResults).toHaveBeenLastCalledWith('run-1', expect.objectContaining({ page: 0, size: 50 }));
    });

    it('phân trang bảng tổng hợp giữ cấp độ đang lọc', async () => {
      await setup();
      component.onLevelFilterChange('PI');
      component.onAggPageChange(new Paginate(2, 5, 100, 20));
      expect(calcSvc.getAggregateResults).toHaveBeenLastCalledWith('run-1', 'PI', undefined, 1, 20);
      component.onAggSizeChange(new Paginate(2, 5, 100, 50));
      expect(calcSvc.getAggregateResults).toHaveBeenLastCalledWith('run-1', 'PI', undefined, 0, 50);
    });

    it('giảng viên không mở được truy vết cấp PI, PLO; quản trị viên mở được', async () => {
      await setup({ lecturerOnly: true });
      component.openTrace('sr-1', 'PLO');
      expect(component.traceVisible()).toBe(false);
      component.openTrace('sr-1', 'CLO');
      expect(component.traceVisible()).toBe(true);

      TestBed.resetTestingModule();
      await setup();
      component.openTrace('sr-2', 'PLO');
      expect(component.traceVisible()).toBe(true);
      expect(component.traceStudentResultId()).toBe('sr-2');
    });
  });

  it('liên kết tới lượt không tồn tại: hiện lỗi; quay lại thì xóa lỗi và về trang danh sách', async () => {
    await setup({
      query: { runId: 'mat' },
      prepare: () => calcSvc.getCalculationRun.mockReturnValue(throwError(() => httpError(404))),
    });
    expect(component.deepLinkRunError()?.kind).toBe('NOT_FOUND');
    expect(component.selectedRun()).toBeNull();
    component.clearDeepLinkAndBack();
    expect(component.deepLinkRunError()).toBeNull();
    expect(router.navigate).toHaveBeenCalledTimes(1);
  });

  describe('ADR 0029: mẫu số GRADUATED cho PI/PLO, eligibilitySummary và sinh viên bị loại', () => {
    const sampleExcluded: IExcludedStudentResponse[] = [
      {
        studentId: 'stu-1',
        studentCode: '21110001',
        fullName: 'Sinh viên Thử Nghiệm 1 (DỮ LIỆU THỬ NGHIỆM)',
        cohort: 'K2021',
        programVersionId: 'pv-1',
        statusAtRun: 'ACTIVE',
        reason: 'Sinh viên đang học, chưa tốt nghiệp tại thời điểm tính PI/PLO',
      },
      {
        studentId: 'stu-2',
        studentCode: '21110002',
        fullName: 'Sinh viên Thử Nghiệm 2 (DỮ LIỆU THỬ NGHIỆM)',
        cohort: 'K2021',
        programVersionId: 'pv-1',
        statusAtRun: 'SUSPENDED',
        reason: 'Sinh viên đang bảo lưu',
      },
    ];

    it('hiển thị ghi chú phạm vi mẫu số CLO (ENROLLED) và PI/PLO (GRADUATED) trên khung khởi chạy', async () => {
      await setup();
      const note = (fixture.nativeElement as HTMLElement).querySelector('[data-testid="calculation-denominator-note"]');
      expect(note).toBeTruthy();
      expect(note?.textContent).toContain('ENROLLED');
      expect(note?.textContent).toContain('GRADUATED');
    });

    it('hiển thị eligibilitySummary cho lượt SUCCESS, tải/lọc/phân trang sinh viên bị loại cho ADMIN và xử lý lỗi 403', async () => {
      const successRun: ICalculationRunResponse = {
        ...run('run-adr29', 'SUCCESS'),
        eligibilitySummary: {
          eligibleGraduatedCount: 15,
          excludedActiveCount: 8,
          excludedSuspendedCount: 2,
          excludedDroppedOutCount: 1,
        },
      };
      await setup({
        runs: [successRun],
        prepare: () => {
          calcSvc.getExcludedStudents.mockReturnValue(of({
            content: sampleExcluded,
            page: 0,
            size: 20,
            totalElements: 11,
            totalPages: 1,
            last: true,
          }));
        },
      });

      const el = fixture.nativeElement as HTMLElement;
      expect(el.querySelector('[data-testid="eligibility-graduated-count"]')?.textContent).toContain('15');
      expect(el.querySelector('[data-testid="eligibility-active-count"]')?.textContent).toContain('8');
      expect(el.querySelector('[data-testid="eligibility-suspended-count"]')?.textContent).toContain('2');
      expect(el.querySelector('[data-testid="eligibility-dropped-out-count"]')?.textContent).toContain('1');
      expect(pageText()).toContain('Sinh viên bị loại (chưa tốt nghiệp)');

      // Chưa bấm tab 2 thì chưa gọi API
      expect(calcSvc.getExcludedStudents).not.toHaveBeenCalled();

      // Chuyển sang tab 2: tải danh sách sinh viên bị loại
      component.onTabChange(2);
      expect(calcSvc.getExcludedStudents).toHaveBeenCalledWith('run-adr29', undefined, 0, 20);
      expect(component.excludedStudents().length).toBe(2);

      // Lọc theo statusAtRun = SUSPENDED quay về trang 0
      component.onExcludedStatusFilterChange('SUSPENDED');
      expect(calcSvc.getExcludedStudents).toHaveBeenLastCalledWith('run-adr29', 'SUSPENDED', 0, 20);

      // Phân trang giữ nguyên bộ lọc status
      component.onExcludedPageChange(new Paginate<IExcludedStudentResponse>(2, 3, 50, 20));
      expect(calcSvc.getExcludedStudents).toHaveBeenLastCalledWith('run-adr29', 'SUSPENDED', 1, 20);
      component.onExcludedSizeChange(new Paginate<IExcludedStudentResponse>(2, 3, 50, 50));
      expect(calcSvc.getExcludedStudents).toHaveBeenLastCalledWith('run-adr29', 'SUSPENDED', 0, 50);

      // Ca âm: lỗi 403 hiển thị thông báo không có quyền
      calcSvc.getExcludedStudents.mockReturnValueOnce(throwError(() => httpError(403)));
      component.loadExcludedStudents();
      expect(component.excludedStudents()).toEqual([]);
      expect(component.excludedStudentsError()).toContain('không có quyền');
    });

    it('lượt FAILED (do 0 SV GRADUATED) vẫn hiển thị lý do lỗi, khối eligibilitySummary và danh sách sinh viên bị loại cho ADMIN', async () => {
      const failedRun: ICalculationRunResponse = {
        ...run('run-fail-0grad', 'FAILED'),
        scope: 'PROGRAM',
        errorMessage: 'Không có sinh viên GRADUATED nào thuộc phiên bản CTĐT để tính PI/PLO.',
        eligibilitySummary: {
          eligibleGraduatedCount: 0,
          excludedActiveCount: 12,
          excludedSuspendedCount: 1,
          excludedDroppedOutCount: 2,
        },
      };
      await setup({
        runs: [failedRun],
        prepare: () => {
          calcSvc.getExcludedStudents.mockReturnValue(of({
            content: sampleExcluded,
            page: 0,
            size: 20,
            totalElements: 15,
            totalPages: 1,
            last: true,
          }));
        },
      });

      const el = fixture.nativeElement as HTMLElement;
      expect(pageText()).toContain('Không có sinh viên GRADUATED nào thuộc phiên bản CTĐT');
      expect(el.querySelector('[data-testid="eligibility-summary-box"]')).toBeTruthy();
      expect(el.querySelector('[data-testid="eligibility-graduated-count"]')?.textContent).toContain('0');
      expect(el.querySelector('[data-testid="eligibility-active-count"]')?.textContent).toContain('12');
      expect(el.querySelector('[data-testid="failed-run-excluded-students"]')).toBeTruthy();
      expect(calcSvc.getExcludedStudents).toHaveBeenCalledWith('run-fail-0grad', undefined, 0, 20);
      expect(pageText()).toContain('21110001');
      expect(pageText()).toContain('Sinh viên đang học, chưa tốt nghiệp');
    });

    it('LECTURER bị ẩn tab/khu vực sinh viên bị loại ở cả lượt SUCCESS lẫn FAILED và không bao giờ gọi API excluded-students', async () => {
      const failedRun: ICalculationRunResponse = {
        ...run('run-lec-fail', 'FAILED'),
        errorMessage: 'Lỗi tính toán',
        eligibilitySummary: {
          eligibleGraduatedCount: 0,
          excludedActiveCount: 5,
          excludedSuspendedCount: 0,
          excludedDroppedOutCount: 0,
        },
      };
      await setup({ lecturerOnly: true, runs: [failedRun] });
      expect(component.canViewExcludedStudents).toBe(false);
      expect(calcSvc.getExcludedStudents).not.toHaveBeenCalled();
      expect((fixture.nativeElement as HTMLElement).querySelector('[data-testid="failed-run-excluded-students"]')).toBeNull();

      // Thử chuyển sang lượt SUCCESS và gọi onTabChange(2) cũng không gọi API
      component.selectRun(run('run-lec-ok', 'SUCCESS'));
      fixture.detectChanges();
      expect(pageText()).not.toContain('Sinh viên bị loại (chưa tốt nghiệp)');
      component.onTabChange(2);
      expect(calcSvc.getExcludedStudents).not.toHaveBeenCalled();
    });
  });
});
