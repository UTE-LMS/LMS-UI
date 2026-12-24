import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { IFaculty } from '@models/faculty/faculty.model';
import {
  IAggregateResultResponse, ICalculationRunResponse, IDashboardSummaryResponse,
} from '@models/measurement/measurement.model';
import { IProgramVersion } from '@models/program/program-version.model';
import { IProgram } from '@models/program/program.model';
import { AuthService } from '@services/auth/auth.service';
import { FacultyService } from '@services/faculty/faculty.service';
import { CalculationService } from '@services/measurement/calculation.service';
import { ProgramVersionService } from '@services/program/program-version.service';
import { ProgramService } from '@services/program/program.service';
import { of, throwError } from 'rxjs';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import {
  DashboardComponent, latestSuccessfulRun, matchesRunScopeFilter, resolveRunClassification,
} from './dashboard.component';

// DỮ LIỆU THỬ NGHIỆM
const FACULTIES: IFaculty[] = [
  { id: 'fac-cntt', code: 'CNTT', name: 'Công nghệ thông tin', isActive: true },
  { id: 'fac-dtvt', code: 'DTVT', name: 'Điện tử viễn thông', isActive: true },
];

const PROGRAMS: IProgram[] = [
  {
    id: 'prog-ktpm', code: 'KTPM', name: 'Kỹ thuật phần mềm', level: 'Đại học', degree: 'Kỹ sư',
    facultyId: 'fac-cntt', facultyCode: 'CNTT', facultyName: 'Công nghệ thông tin',
  },
  {
    id: 'prog-httt', code: 'HTTT', name: 'Hệ thống thông tin', level: 'Đại học', degree: 'Kỹ sư',
    facultyId: 'fac-cntt', facultyCode: 'CNTT', facultyName: 'Công nghệ thông tin',
  },
  {
    id: 'prog-dt', code: 'DT', name: 'Kỹ thuật điện tử', level: 'Đại học', degree: 'Kỹ sư',
    facultyId: 'fac-dtvt', facultyCode: 'DTVT', facultyName: 'Điện tử viễn thông',
  },
];

const PROGRAM_VERSIONS: IProgramVersion[] = [
  {
    id: 'pv-ktpm-2023', programId: 'prog-ktpm', programCode: 'KTPM', programName: 'Kỹ thuật phần mềm',
    version: 'K2023', status: 'ACTIVE', facultyId: 'fac-cntt', facultyCode: 'CNTT', facultyName: 'Công nghệ thông tin',
  },
  {
    id: 'pv-dt-2023', programId: 'prog-dt', programCode: 'DT', programName: 'Kỹ thuật điện tử',
    version: 'K2023', status: 'ACTIVE', facultyId: 'fac-dtvt', facultyCode: 'DTVT', facultyName: 'Điện tử viễn thông',
  },
];

const run = (
  id: string,
  status: ICalculationRunResponse['status'],
  finishedAt?: string,
  extra: Partial<ICalculationRunResponse> = {},
): ICalculationRunResponse => ({
  id,
  scope: 'PROGRAM',
  lockKey: id,
  programVersionId: 'pv-ktpm-2023',
  programCode: 'KTPM',
  programName: 'Kỹ thuật phần mềm',
  programVersion: 'K2023',
  official: false,
  stale: false,
  status,
  finishedAt,
  studentResultCount: 40,
  aggregateResultCount: 3,
  ...extra,
});

const agg = (
  id: string,
  level: IAggregateResultResponse['level'],
  extra: Partial<IAggregateResultResponse> = {},
): IAggregateResultResponse => ({
  id,
  runId: 'r2',
  level,
  subjectId: id,
  subjectCode: id.toUpperCase(),
  counts: { enrolled: 45, passed: 32, failed: 8 },
  evaluated: 40,
  insufficientData: 5,
  mean: 0.72,
  passRate: 0.8,
  passRateOfEnrolled: 0.711,
  dataCompleteness: 0.889,
  ...extra,
});

const pageOf = <T>(content: T[]) => ({
  content,
  totalElements: content.length,
  totalPages: 1,
  size: 100,
  number: 0,
  numberOfElements: content.length,
  first: true,
  last: true,
  empty: content.length === 0,
});

describe('DashboardComponent (Tổng quan)', () => {
  let fixture: ComponentFixture<DashboardComponent>;
  let component: DashboardComponent;
  let calcSvc: {
    getDashboardSummary: ReturnType<typeof vi.fn>;
    getCalculationRuns: ReturnType<typeof vi.fn>;
    getAggregateResults: ReturnType<typeof vi.fn>;
  };
  let facultySvc: { getFaculties: ReturnType<typeof vi.fn>; };
  let programSvc: { getPrograms: ReturnType<typeof vi.fn>; };
  let programVersionSvc: { getProgramVersions: ReturnType<typeof vi.fn>; };

  async function setup(roles: string[], scopedFacultyId?: string): Promise<void> {
    TestBed.resetTestingModule();
    const isAdmin = roles.includes('ADMIN');
    const isFacultyManager = roles.includes('DEAN') || roles.includes('VICE_DEAN');
    await TestBed.configureTestingModule({
      imports: [DashboardComponent],
      providers: [
        provideRouter([]),
        { provide: CalculationService, useValue: calcSvc },
        { provide: FacultyService, useValue: facultySvc },
        { provide: ProgramService, useValue: programSvc },
        { provide: ProgramVersionService, useValue: programVersionSvc },
        {
          provide: AuthService,
          useValue: {
            getUsername: () => 'gv.test',
            hasAnyRole: (r: readonly string[]) => r.some(x => roles.includes(x)),
            isLecturerOnly: () => roles.includes('LECTURER') && !isAdmin && !isFacultyManager,
            getScopedFacultyId: () => (!isAdmin && isFacultyManager ? scopedFacultyId : undefined),
          },
        },
      ],
    }).compileComponents();
    fixture = TestBed.createComponent(DashboardComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  }

  function summaryFor(roles: readonly string[]): IDashboardSummaryResponse {
    const lecturerOnly = roles.includes('LECTURER')
      && !roles.includes('ADMIN')
      && !roles.includes('DEAN')
      && !roles.includes('VICE_DEAN');
    return {
      sectionCount: 42,
      totalRuns: 3,
      successfulRuns: 2,
      failedRuns: 1,
      runningRuns: 0,
      latestSuccessfulRun: run('r2', 'SUCCESS', '2026-10-27T10:00:00Z'),
      aggregatesByClo: [agg('clo1', 'CLO')],
      aggregatesByPi: lecturerOnly ? [] : [agg('pi1', 'PI')],
      aggregatesByPlo: lecturerOnly ? [] : [agg('plo1', 'PLO')],
    };
  }

  beforeEach(() => {
    calcSvc = {
      getDashboardSummary: vi.fn(() => of(summaryFor(['ADMIN']))),
      getCalculationRuns: vi.fn(() => of(pageOf([
        run('r2', 'SUCCESS', '2026-10-27T10:00:00Z'),
        run('r-dt', 'SUCCESS', '2026-10-28T10:00:00Z', {
          programVersionId: 'pv-dt-2023',
          programCode: 'DT',
          programName: 'Kỹ thuật điện tử',
          programVersion: 'K2023',
        }),
      ]))),
      getAggregateResults: vi.fn(() => of(pageOf([
        agg('pi-dt', 'PI', { runId: 'r-dt', subjectCode: 'PI1.1', mean: 0.65, passRate: 0.75 }),
        agg('plo-dt', 'PLO', { runId: 'r-dt', subjectCode: 'PLO1', mean: 0.68, passRate: 0.78 }),
      ]))),
    };
    facultySvc = { getFaculties: vi.fn(() => of(pageOf(FACULTIES))) };
    programSvc = { getPrograms: vi.fn(() => of(pageOf(PROGRAMS))) };
    programVersionSvc = { getProgramVersions: vi.fn(() => of(pageOf(PROGRAM_VERSIONS))) };
  });

  it('hàm cũ latestSuccessfulRun vẫn đúng cho tương thích ngược', () => {
    expect(latestSuccessfulRun([run('a', 'FAILED', '2026-12-01'), run('b', 'SUCCESS', '2026-11-01')])?.id).toBe('b');
    expect(latestSuccessfulRun([])).toBeNull();
  });

  it('US-DASH-01/AC-1: resolveRunClassification xác định đúng Khoa và Ngành (CTĐT), thiếu dữ liệu trả Chưa có', () => {
    const resolved = resolveRunClassification(
      run('r2', 'SUCCESS', '2026-10-27T10:00:00Z'),
      FACULTIES,
      PROGRAMS,
      PROGRAM_VERSIONS,
    );
    expect(resolved.facultyId).toBe('fac-cntt');
    expect(resolved.facultyLabel).toBe('CNTT - Công nghệ thông tin');
    expect(resolved.programId).toBe('prog-ktpm');
    expect(resolved.programLabel).toBe('KTPM - Kỹ thuật phần mềm');
    expect(resolved.programVersionLabel).toBe('K2023');

    const unknownRun = run('r-none', 'SUCCESS', '2026-10-27T10:00:00Z', {
      programVersionId: undefined,
      programCode: null,
      programName: null,
      programVersion: null,
    });
    const fallback = resolveRunClassification(unknownRun, FACULTIES, PROGRAMS, PROGRAM_VERSIONS);
    expect(fallback.facultyLabel).toBe('Chưa có');
    expect(fallback.programLabel).toBe('Chưa có');
    expect(fallback.programVersionLabel).toBeNull();
  });

  it('US-DASH-01/AC-1 & AC-3: hiển thị thông tin Khoa/Ngành của lần tính và bảng số liệu PI/PLO (không dùng thanh biểu đồ)', async () => {
    await setup(['ADMIN']);
    expect(calcSvc.getDashboardSummary).toHaveBeenCalledTimes(1);
    expect(component.latestRun()?.id).toBe('r2');
    expect(component.sectionsTotal()).toBe(42);
    expect(component.totalRuns()).toBe(3);
    expect(component.failedRuns()).toBe(1);

    const host = fixture.nativeElement as HTMLElement;
    const text = host.textContent ?? '';
    expect(text).toContain('CNTT - Công nghệ thông tin');
    expect(text).toContain('KTPM - Kỹ thuật phần mềm');
    expect(text).toContain('K2023');
    // Không còn component biểu đồ thanh tiến độ
    expect(host.querySelector('app-attainment-meter-list')).toBeNull();
    // Hiển thị bảng dữ liệu đo được với đầy đủ cột số liệu & mẫu số
    expect(host.querySelectorAll('app-aggregate-results-table').length).toBe(2);
    expect(text).toContain('PI1');
    expect(text).toContain('PLO1');
    expect(text).toContain('72.0%');
    expect(text).toContain('80.0%');
    expect(text).toContain('71.1%');
    expect(text).toContain('45');
    expect(text).toContain('40');
  });

  it('US-DASH-01/AC-2: chọn Khoa lọc danh sách Ngành tương ứng và tải đúng lần tính + bảng dữ liệu của Khoa đó', async () => {
    await setup(['ADMIN']);

    component.onFacultyChange('fac-dtvt');
    fixture.detectChanges();

    expect(component.filteredPrograms().map(p => p.id)).toEqual(['prog-dt']);
    expect(calcSvc.getCalculationRuns).toHaveBeenCalledWith('pv-dt-2023', 0, 100);
    expect(calcSvc.getAggregateResults).toHaveBeenCalledWith('r-dt', undefined, undefined, 0, 100);
    expect(component.latestRun()?.id).toBe('r-dt');
    expect(component.latestRunClassification()?.facultyLabel).toBe('DTVT - Điện tử viễn thông');
    expect(component.latestRunClassification()?.programLabel).toBe('DT - Kỹ thuật điện tử');
    expect(component.piResults().map(r => r.subjectCode)).toEqual(['PI1.1']);
    expect(component.ploResults().map(r => r.subjectCode)).toEqual(['PLO1']);
  });

  it('US-DASH-01/AC-2: đổi Khoa sẽ xóa Ngành đang chọn nếu Ngành không thuộc Khoa mới và resetFilters khôi phục summary', async () => {
    await setup(['ADMIN']);

    component.onProgramChange('prog-ktpm');
    expect(component.selectedProgramId()).toBe('prog-ktpm');

    component.onFacultyChange('fac-dtvt');
    expect(component.selectedProgramId()).toBeNull();

    component.resetFilters();
    fixture.detectChanges();
    expect(component.selectedFacultyId()).toBeNull();
    expect(component.selectedProgramId()).toBeNull();
    expect(component.latestRun()?.id).toBe('r2');
    expect(component.piResults().map(r => r.id)).toEqual(['pi1']);
  });

  it('US-DASH-01/AC-2 & AC-4: khoa/ngành đã chọn không có lần tính hoàn tất thì hiện trạng thái trống rõ ràng', async () => {
    calcSvc.getCalculationRuns.mockReturnValue(of(pageOf([])));
    await setup(['ADMIN']);

    component.onProgramChange('prog-httt');
    fixture.detectChanges();

    expect(component.latestRun()).toBeNull();
    expect(component.filterLoadFailed()).toBe(false);
    const text = (fixture.nativeElement as HTMLElement).textContent ?? '';
    expect(text).toContain('Chưa có lần tính nào hoàn tất cho khoa/ngành đã chọn');
  });

  it('US-DASH-01/AC-4: lỗi tải dữ liệu khi lọc khoa/ngành hiện thông báo lỗi có nút thử lại', async () => {
    calcSvc.getCalculationRuns.mockReturnValue(throwError(() => new Error('network')));
    await setup(['ADMIN']);

    component.onFacultyChange('fac-dtvt');
    fixture.detectChanges();

    expect(component.filterLoadFailed()).toBe(true);
    expect((fixture.nativeElement as HTMLElement).textContent).toContain('Không tải được dữ liệu theo khoa/ngành');
  });

  it('US-DASH-01/AC-3: lecturer-only chỉ hiển thị bảng CLO, ẩn bảng PI/PLO theo quyền backend', async () => {
    calcSvc.getDashboardSummary.mockReturnValue(of(summaryFor(['LECTURER'])));
    await setup(['LECTURER']);

    expect(component.piResults()).toEqual([]);
    expect(component.ploResults()).toEqual([]);
    expect(component.cloResults().map(r => r.id)).toEqual(['clo1']);
    const host = fixture.nativeElement as HTMLElement;
    expect(host.querySelectorAll('app-aggregate-results-table').length).toBe(1);
    expect(host.textContent).toContain('Mức đạt theo CLO');
    expect(host.textContent).not.toContain('Mức đạt theo PI');
  });

  it('US-DASH-01/AC-2: DEAN/VICE_DEAN thuộc phạm vi một khoa thì tự khóa bộ lọc Khoa theo khoa của mình', async () => {
    await setup(['DEAN'], 'fac-cntt');

    expect(component.isFacultyLocked).toBe(true);
    expect(component.selectedFacultyId()).toBe('fac-cntt');
    expect(component.faculties().map(f => f.id)).toEqual(['fac-cntt']);
    expect(component.hasCustomFilter()).toBe(false);
  });

  it('lối tắt lọc theo vai trò: giảng viên không thấy Nhật ký thao tác', async () => {
    await setup(['LECTURER']);
    expect(component.quickLinks.some(l => l.title === 'Nhật ký thao tác')).toBe(false);
    expect(component.quickLinks.some(l => l.title === 'Đo lường')).toBe(true);
  });

  it('latestSuccessfulRun null: hiện trạng thái trống đúng, không phải lỗi', async () => {
    calcSvc.getDashboardSummary.mockReturnValue(of({
      sectionCount: 0, totalRuns: 0, successfulRuns: 0, failedRuns: 0, runningRuns: 0,
      latestSuccessfulRun: null, aggregatesByClo: [], aggregatesByPi: [], aggregatesByPlo: [],
    }));
    await setup(['ADMIN']);
    expect(component.loadFailed()).toBe(false);
    expect(component.latestRun()).toBeNull();
    expect((fixture.nativeElement as HTMLElement).textContent).toContain('Chưa có lần tính nào hoàn tất');
  });

  it('summary lỗi: hiện thông báo lỗi có thử lại', async () => {
    calcSvc.getDashboardSummary.mockReturnValue(throwError(() => new Error('x')));
    await setup(['ADMIN']);
    expect(component.loadFailed()).toBe(true);
    expect((fixture.nativeElement as HTMLElement).textContent).toContain('thử lại');
  });

  it('matchesRunScopeFilter lọc đúng theo facultyId và programId', () => {
    const rKtpm = run('r1', 'SUCCESS');
    expect(matchesRunScopeFilter(rKtpm, 'fac-cntt', null, FACULTIES, PROGRAMS, PROGRAM_VERSIONS)).toBe(true);
    expect(matchesRunScopeFilter(rKtpm, 'fac-dtvt', null, FACULTIES, PROGRAMS, PROGRAM_VERSIONS)).toBe(false);
    expect(matchesRunScopeFilter(rKtpm, null, 'prog-ktpm', FACULTIES, PROGRAMS, PROGRAM_VERSIONS)).toBe(true);
    expect(matchesRunScopeFilter(rKtpm, null, 'prog-dt', FACULTIES, PROGRAMS, PROGRAM_VERSIONS)).toBe(false);
  });
});
