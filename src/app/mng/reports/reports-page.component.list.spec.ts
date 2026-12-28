import { HttpErrorResponse } from '@angular/common/http';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ActivatedRoute, convertToParamMap, Router } from '@angular/router';
import { ICalculationRunResponse, IReportResponse } from '@models/measurement/measurement.model';
import { AuthService } from '@services/auth/auth.service';
import { CourseService } from '@services/course/course.service';
import { SectionService } from '@services/course/section.service';
import { TermService } from '@services/course/term.service';
import { CalculationService } from '@services/measurement/calculation.service';
import { ReportService } from '@services/measurement/report.service';
import { ProgramVersionService } from '@services/program/program-version.service';
import { Paginate } from '@widget/paginate/paginate.model';
import { ToastrService } from 'ngx-toastr';
import { EMPTY, of, Subject, throwError } from 'rxjs';
import { describe, expect, it, vi } from 'vitest';
import { ReportsPageComponent } from './reports-page.component';

const emptyPage = { content: [], page: 0, size: 20, totalElements: 0, totalPages: 0, last: true };

// DỮ LIỆU THỬ NGHIỆM
const report = (id: string): IReportResponse => ({
  id, type: 'PROGRAM_PLO', title: `Báo cáo ${id}`, runId: 'run-1', summary: { scope: 'PROGRAM', items: [] }, createdAt: '2026-12-01T00:00:00Z',
});
const run = (id: string, extra: Partial<ICalculationRunResponse> = {}): ICalculationRunResponse => ({
  id, scope: 'PROGRAM', lockKey: `k-${id}`, programVersionId: 'pv-1', official: true, stale: false, status: 'SUCCESS',
  studentResultCount: 10, aggregateResultCount: 2, startedAt: '2026-12-01T02:00:00', ...extra,
});
const section = (id: string, courseId: string, termId = 'term-1'): Record<string, unknown> => ({
  id, code: `LOP-${id}`, courseId, courseCode: `HP-${courseId}`, courseName: 'Học phần thử', syllabusId: 'sy1', termId, lecturerIds: ['lec-1'], status: 'OPEN',
});
const httpError = (status: number, message = 'x'): HttpErrorResponse => new HttpErrorResponse({
  status, error: { status, code: 'X', message, fieldErrors: [] },
});

describe('ReportsPageComponent: danh sách, quyền và lỗi báo cáo (F07 US-31, US-32)', () => {
  let fixture: ComponentFixture<ReportsPageComponent>;
  let component: ReportsPageComponent;
  let reportSvc: Record<'listReports' | 'getReport' | 'generateReport' | 'exportReportCsv' | 'exportReportExcel', ReturnType<typeof vi.fn>>;
  let courseSvc: Record<'getCourses' | 'getProgramCourses' | 'getCourseById', ReturnType<typeof vi.fn>>;
  let sectionSvc: Record<'getSections' | 'getSection', ReturnType<typeof vi.fn>>;
  let toastr: Record<'success' | 'error' | 'warning', ReturnType<typeof vi.fn>>;
  let router: { navigate: ReturnType<typeof vi.fn>; };

  async function setup(options: {
    lecturerOnly?: boolean; runs?: ICalculationRunResponse[]; query?: Record<string, string>; prepare?: () => void;
  } = {}): Promise<void> {
    const lecturerOnly = options.lecturerOnly ?? false;
    reportSvc = {
      listReports: vi.fn(() => of({ ...emptyPage, content: [report('r1'), report('r2')], totalElements: 2, totalPages: 1 })),
      getReport: vi.fn(() => EMPTY),
      generateReport: vi.fn(() => EMPTY),
      exportReportCsv: vi.fn(() => EMPTY),
      exportReportExcel: vi.fn(() => EMPTY),
    };
    courseSvc = { getCourses: vi.fn(() => of(emptyPage)), getProgramCourses: vi.fn(() => of(emptyPage)), getCourseById: vi.fn(() => EMPTY) };
    sectionSvc = { getSections: vi.fn(() => of(emptyPage)), getSection: vi.fn(() => EMPTY) };
    toastr = { success: vi.fn(), error: vi.fn(), warning: vi.fn() };
    router = { navigate: vi.fn(() => Promise.resolve(true)) };
    options.prepare?.();
    await TestBed.configureTestingModule({
      imports: [ReportsPageComponent],
      providers: [
        {
          provide: AuthService,
          useValue: {
            getUserId: () => 'lec-1',
            isGlobalAnalyticsReader: () => !lecturerOnly,
            isFacultyManager: () => false,
            isFacultyManagerScoped: () => false,
            isLecturerOnly: () => lecturerOnly,
            canAccessProgramScope: () => !lecturerOnly,
            getScopedFacultyId: () => undefined,
          },
        },
        { provide: ReportService, useValue: reportSvc },
        { provide: CalculationService, useValue: { getCalculationRuns: () => of({ ...emptyPage, content: options.runs ?? [run('run-1')] }) } },
        { provide: ProgramVersionService, useValue: { getProgramVersions: () => of(emptyPage), getProgramVersionById: () => EMPTY } },
        { provide: CourseService, useValue: courseSvc },
        { provide: SectionService, useValue: sectionSvc },
        { provide: TermService, useValue: { getGroupedTerms: () => of([]), getTerms: () => of(emptyPage), getTermById: () => EMPTY } },
        {
          provide: ActivatedRoute,
          useValue: { snapshot: { paramMap: convertToParamMap({}), queryParamMap: convertToParamMap(options.query ?? {}) } },
        },
        { provide: Router, useValue: router },
        { provide: ToastrService, useValue: toastr },
      ],
    }).compileComponents();
    fixture = TestBed.createComponent(ReportsPageComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  }

  describe('danh sách báo cáo', () => {
    it('đổi trang, cỡ trang và bộ lọc gửi đúng tham số; đổi lọc quay về trang đầu và ghi vào URL', async () => {
      await setup({ query: { page: '1', size: '10' } });
      expect(reportSvc.listReports).toHaveBeenCalledWith(undefined, undefined, undefined, 1, 10);

      component.onReportPageChange(new Paginate<IReportResponse>(4, 5, 100, 10));
      expect(reportSvc.listReports).toHaveBeenLastCalledWith(undefined, undefined, undefined, 3, 10);
      component.onListFilterTypeChange('COURSE_PI');
      expect(reportSvc.listReports).toHaveBeenLastCalledWith('COURSE_PI', undefined, undefined, 0, 10);
      component.onListFilterProgramVersionChange('pv-1');
      expect(reportSvc.listReports).toHaveBeenLastCalledWith('COURSE_PI', 'pv-1', undefined, 0, 10);
      component.onReportSizeChange(new Paginate<IReportResponse>(4, 5, 100, 50));
      expect(reportSvc.listReports).toHaveBeenLastCalledWith('COURSE_PI', 'pv-1', undefined, 0, 50);
      expect(router.navigate).toHaveBeenLastCalledWith([], expect.objectContaining({ queryParams: { page: 0, size: 50 } }));
    });

    it('giảng viên không lọc được theo CTĐT hay loại báo cáo ngoài quyền', async () => {
      await setup({ lecturerOnly: true });
      component.onListFilterTypeChange('PROGRAM_PLO');
      component.onListFilterProgramVersionChange('pv-1');
      component.onTypeChange('PROGRAM_PLO');
      component.onProgramVersionChange('pv-1');
      expect(reportSvc.listReports).toHaveBeenCalledTimes(1);
      expect(component.selectedType()).toBe('SECTION_CLO');
      expect(component.selectedProgramVersionId()).toBeNull();
    });

    it('lỗi tải danh sách: hiện trạng thái lỗi và Thử lại lấy được dữ liệu', async () => {
      await setup({ prepare: () => reportSvc.listReports.mockReturnValueOnce(throwError(() => httpError(500))) });
      expect(component.reportsUserError()).not.toBeNull();
      expect((fixture.nativeElement as HTMLElement).querySelector('app-error-state')).not.toBeNull();
      component.loadReports();
      expect(component.reportsUserError()).toBeNull();
      expect(component.reports().map(r => r.id)).toEqual(['r1', 'r2']);
    });
  });

  describe('liên kết trực tiếp tới một báo cáo', () => {
    it('mở đúng báo cáo trong liên kết, không bị báo cáo đầu danh sách thay thế', async () => {
      const detail = new Subject<IReportResponse>();
      await setup({ query: { reportId: 'r2' }, prepare: () => reportSvc.getReport.mockReturnValue(detail) });
      expect(reportSvc.getReport).toHaveBeenCalledWith('r2');
      // Danh sách về trước trong khi báo cáo của liên kết còn đang tải
      expect(component.reports().map(r => r.id)).toEqual(['r1', 'r2']);
      expect(component.activeReport()).toBeNull();
      detail.next(report('r2'));
      expect(component.activeReport()?.id).toBe('r2');
    });

    it('404: hiện lỗi, không âm thầm hiện báo cáo khác', async () => {
      await setup({ query: { reportId: 'mat' }, prepare: () => reportSvc.getReport.mockReturnValue(throwError(() => httpError(404))) });
      expect(component.reportDetailError()?.kind).toBe('NOT_FOUND');
      expect(component.activeReport()).toBeNull();
      component.selectReport(report('r1'));
      expect(component.reportDetailError()).toBeNull();
    });
  });

  describe('tạo báo cáo', () => {
    it('422: hiện lý do backend, nhả nút tạo, giữ tiêu đề đã nhập và không thêm vào danh sách', async () => {
      await setup();
      reportSvc.generateReport.mockReturnValue(throwError(() => httpError(422, 'Lượt tính đã cũ, cần tính lại.')));
      component.onRunChange('run-1');
      component.reportTitle.set('Báo cáo học kỳ');
      component.generate();
      expect(toastr.error).toHaveBeenCalledWith('Lượt tính đã cũ, cần tính lại.');
      expect(component.generating()).toBe(false);
      expect(component.reportTitle()).toBe('Báo cáo học kỳ');
      expect(component.reports()).toHaveLength(2);
    });

    it('chọn lượt tính của lớp khác thì bỏ lớp và học phần đang chọn để không gửi cặp không khớp', async () => {
      await setup({ runs: [run('run-1', { scope: 'SECTION', scopeRef: { sectionIds: ['sec-1'], courseIds: ['c1'] } })] });
      component.selectedCourseId.set('c2');
      component.selectedSectionId.set('sec-2');
      component.onRunChange('run-1');
      expect(component.selectedCourseId()).toBeNull();
      expect(component.selectedSectionId()).toBeNull();
    });
  });

  describe('danh sách học phần theo lượt tính', () => {
    it('lượt theo lớp: chỉ còn học phần của các lớp trong lượt, không lặp', async () => {
      await setup({ runs: [run('run-1', { scope: 'SECTION', scopeRef: { sectionIds: ['s1', 's2'], termId: 'term-1' } })] });
      sectionSvc.getSections.mockReturnValue(of({ ...emptyPage, content: [section('s1', 'c1'), section('s2', 'c1'), section('s3', 'c3')] }));
      component.onRunChange('run-1');
      component.courseSelect.onOpenChange(true);
      expect(component.courseSelect.options().map(c => c.id)).toEqual(['c1']);
      expect(courseSvc.getCourses).not.toHaveBeenCalled();
    });

    it('lượt theo học phần: chỉ còn học phần trong lượt, lấy từ khung CTĐT của lượt', async () => {
      await setup({ runs: [run('run-1', { scopeRef: { courseIds: ['c2'] } })] });
      courseSvc.getProgramCourses.mockReturnValue(of({
        ...emptyPage,
        content: ['c1', 'c2'].map(id => ({ id: `pc-${id}`, courseId: id, course: { id, code: id.toUpperCase(), name: 'Thử' } })),
      }));
      component.onRunChange('run-1');
      component.courseSelect.onOpenChange(true);
      expect(component.courseSelect.options().map(c => c.id)).toEqual(['c2']);
      expect(courseSvc.getProgramCourses.mock.calls[0][0]).toBe('pv-1');
    });
  });

  it('chọn năm học: danh sách lớp gửi academicYear; chọn học kỳ cụ thể thì gửi termId thay thế', async () => {
    await setup();
    component.onTermSelectionChange({ academicYear: '2025-2026', termId: null, termIds: [] });
    component.sectionSelect.onOpenChange(true);
    expect(sectionSvc.getSections).toHaveBeenLastCalledWith(undefined, undefined, undefined, 0, 20, undefined, '2025-2026');
    component.onTermSelectionChange({ academicYear: '2025-2026', termId: 'term-1', termIds: ['term-1'] });
    expect(sectionSvc.getSections).toHaveBeenLastCalledWith('term-1', undefined, undefined, 0, 20, undefined);
  });

  it('xuất CSV: bấm liên tiếp chỉ gửi một yêu cầu; lỗi thì báo và cho xuất lại', async () => {
    await setup();
    const pending = new Subject<Blob>();
    reportSvc.exportReportCsv.mockReturnValue(pending);
    component.exportCsv(report('r1'));
    component.exportCsv(report('r1'));
    expect(reportSvc.exportReportCsv).toHaveBeenCalledTimes(1);
    pending.error(httpError(500));
    expect(toastr.error).toHaveBeenCalledWith('Không thể xuất tệp CSV');
    expect(component.exportingKey()).toBeNull();
    component.exportCsv(report('r1'));
    expect(reportSvc.exportReportCsv).toHaveBeenCalledTimes(2);
  });
});
