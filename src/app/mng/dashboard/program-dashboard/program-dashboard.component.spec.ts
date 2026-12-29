import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { SystemConstant } from '@constants/system.constant';
import { IFaculty } from '@models/faculty/faculty.model';
import { IAggregateResultResponse, ICalculationRunResponse } from '@models/measurement/measurement.model';
import { IProgramVersion } from '@models/program/program-version.model';
import { IProgram } from '@models/program/program.model';
import { AuthService } from '@services/auth/auth.service';
import { FacultyService } from '@services/faculty/faculty.service';
import { CalculationService } from '@services/measurement/calculation.service';
import { ProgramVersionService } from '@services/program/program-version.service';
import { ProgramService } from '@services/program/program.service';
import { of, Subject, throwError } from 'rxjs';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ProgramDashboardComponent } from './program-dashboard.component';

// DỮ LIỆU THỬ NGHIỆM
const FACULTIES: IFaculty[] = [
  { id: 'f-cntt', code: 'CNTT', name: 'Công nghệ thông tin', isActive: true },
  { id: 'f-dien', code: 'DDT', name: 'Điện tử', isActive: true },
];
const program = (id: string, code: string, name: string, facultyId: string): IProgram => ({ id, code, name, facultyId, level: 'Đại học', degree: 'Kỹ sư' });
const PROGRAMS = [
  program('p-ktpm', 'KTPM', 'Kỹ thuật phần mềm', 'f-cntt'),
  program('p-httt', 'HTTT', 'Hệ thống thông tin', 'f-cntt'),
  program('p-dt', 'DT', 'Kỹ thuật điện tử', 'f-dien'),
];
const VERSIONS: IProgramVersion[] = [
  { id: 'v-2022', programId: 'p-ktpm', version: '2022', status: 'ACTIVE', applicableCohort: 'K22', ploCount: 2, piCount: 3 },
  { id: 'v-2018', programId: 'p-ktpm', version: '2018', status: 'ARCHIVED', ploCount: 1, piCount: 1 },
];
const RUN: ICalculationRunResponse = {
  id: 'r1', scope: 'PROGRAM', lockKey: 'r1', programVersionId: 'v-2022', official: false, stale: false,
  status: 'SUCCESS', finishedAt: '2026-10-27T10:00:00Z', studentResultCount: 40, aggregateResultCount: 5,
};
// 45 ghi danh = 32 đạt + 8 chưa đạt + 5 thiếu dữ liệu; tỷ lệ trên đủ dữ liệu 32/40 = 80%
const agg = (code: string, level: 'PLO' | 'PI', extra: Partial<IAggregateResultResponse> = {}): IAggregateResultResponse => ({
  id: code, runId: 'r1', level, subjectId: code, subjectCode: code,
  counts: { enrolled: 45, passed: 32, failed: 8 }, evaluated: 40, insufficientData: 5,
  mean: 0.72, passRate: 0.8, passRateOfEnrolled: 0.711, dataCompleteness: 0.889, ...extra,
});
const NO_DATA: Partial<IAggregateResultResponse> = {
  counts: { enrolled: 45, passed: 0, failed: 0 }, evaluated: 0, insufficientData: 45,
  mean: undefined, passRate: undefined, passRateOfEnrolled: undefined, dataCompleteness: 0,
};
const pageOf = <T>(content: T[]) => ({ content, totalElements: content.length });

describe('ProgramDashboardComponent (Tổng quan theo CTĐT)', () => {
  let fixture: ComponentFixture<ProgramDashboardComponent>;
  let component: ProgramDashboardComponent;
  let host: HTMLElement;
  const calcSvc = { getCalculationRuns: vi.fn(), getAggregateResults: vi.fn() };
  const facultySvc = { getFaculties: vi.fn() };
  const programSvc = { getPrograms: vi.fn() };
  const versionSvc = { getProgramVersions: vi.fn() };

  function setup(scopedFacultyId?: string): void {
    TestBed.configureTestingModule({
      imports: [ProgramDashboardComponent],
      providers: [
        provideRouter([]),
        { provide: CalculationService, useValue: calcSvc },
        { provide: FacultyService, useValue: facultySvc },
        { provide: ProgramService, useValue: programSvc },
        { provide: ProgramVersionService, useValue: versionSvc },
        { provide: AuthService, useValue: { getScopedFacultyId: () => scopedFacultyId } },
      ],
    });
    fixture = TestBed.createComponent(ProgramDashboardComponent);
    component = fixture.componentInstance;
    host = fixture.nativeElement as HTMLElement;
    fixture.detectChanges();
  }

  const byId = (id: string) => host.querySelector<HTMLElement>(`[data-testid="${id}"]`);
  const textOf = (id: string) => byId(id)?.textContent?.replace(/\s+/g, ' ').trim() ?? '';

  function click(column: string, label: string): void {
    const button = [...(byId(column)?.querySelectorAll('button') ?? [])].find(b => b.textContent?.includes(label));
    if (!button) {
      throw new Error(`Không thấy nút "${label}" trong ${column}`);
    }
    button.click();
    fixture.detectChanges();
  }

  function confirm(): void {
    byId('scope-confirm')?.click();
    fixture.detectChanges();
  }

  function chooseAll(): void {
    click('scope-faculty', 'Công nghệ thông tin');
    click('scope-program', 'Kỹ thuật phần mềm');
    click('scope-version', '2022');
    confirm();
  }

  beforeEach(() => {
    vi.resetAllMocks();
    sessionStorage.clear();
    facultySvc.getFaculties.mockReturnValue(of(pageOf(FACULTIES)));
    programSvc.getPrograms.mockImplementation((_p, _s, facultyId) => of(pageOf(PROGRAMS.filter(p => p.facultyId === facultyId))));
    versionSvc.getProgramVersions.mockImplementation((_p, _s, programId) => of(pageOf(VERSIONS.filter(v => v.programId === programId))));
    calcSvc.getCalculationRuns.mockReturnValue(of(pageOf([RUN])));
    calcSvc.getAggregateResults.mockImplementation((_run, level) => of(pageOf(level === 'PLO'
      ? [agg('PLO1', 'PLO'), agg('PLO2', 'PLO', NO_DATA)]
      : [agg('PI1.1', 'PI'), agg('PI1.2', 'PI', { passRate: 0.4 }), agg('PI2.1', 'PI', NO_DATA)])));
  });

  it('US-DASH-02/AC-2: ADMIN phải chọn đủ khoa, CTĐT, phiên bản; trước đó không tải kết quả', () => {
    setup();
    const confirmButton = () => byId('scope-confirm') as HTMLButtonElement;
    expect(byId('current-scope')).toBeNull();
    expect(confirmButton().disabled).toBe(true);
    expect(textOf('scope-program')).toContain('Chọn khoa để xem');

    click('scope-faculty', 'Công nghệ thông tin');
    expect(programSvc.getPrograms).toHaveBeenCalledWith(0, 100, 'f-cntt');
    expect(textOf('scope-program')).not.toContain('Kỹ thuật điện tử');
    click('scope-program', 'Kỹ thuật phần mềm');
    expect(versionSvc.getProgramVersions).toHaveBeenCalledWith(0, 100, 'p-ktpm');
    expect(confirmButton().disabled).toBe(true);
    expect(textOf('scope-summary')).toBe('Còn thiếu phiên bản.');

    click('scope-version', '2022');
    expect(confirmButton().disabled).toBe(false);
    expect(textOf('scope-summary')).toBe('KTPM - Kỹ thuật phần mềm, phiên bản 2022');
    expect(calcSvc.getCalculationRuns).not.toHaveBeenCalled();
  });

  it('US-DASH-02/AC-3: DEAN/VICE_DEAN không có cột Khoa, khoa cố định theo tài khoản', () => {
    setup('f-cntt');
    expect(byId('scope-faculty')).toBeNull();
    expect(textOf('locked-faculty')).toContain('CNTT - Công nghệ thông tin');
    expect(programSvc.getPrograms).toHaveBeenCalledWith(0, 100, 'f-cntt');

    click('scope-program', 'Kỹ thuật phần mềm');
    click('scope-version', '2022');
    confirm();
    expect(textOf('current-scope')).toContain('CNTT - Công nghệ thông tin');
  });

  it('US-DASH-02/AC-2: đổi khoa hoặc CTĐT thì xóa các lựa chọn phía sau', () => {
    setup();
    click('scope-faculty', 'Công nghệ thông tin');
    click('scope-program', 'Kỹ thuật phần mềm');
    click('scope-version', '2022');
    click('scope-program', 'Hệ thống thông tin');
    expect(component.versionId()).toBeNull();
    expect(textOf('scope-version')).toContain('chưa có phiên bản');

    click('scope-faculty', 'Điện tử');
    expect(component.programId()).toBeNull();
    expect(component.versions().status).toBe('idle');
  });

  it('US-DASH-02/AC-2: phản hồi về trễ của khoa cũ không đè danh sách của khoa mới', () => {
    const slow = new Subject<ReturnType<typeof pageOf<IProgram>>>();
    programSvc.getPrograms.mockImplementation((_p, _s, id) => (id === 'f-cntt' ? slow : of(pageOf([PROGRAMS[2]]))));
    setup();
    click('scope-faculty', 'Công nghệ thông tin');
    click('scope-faculty', 'Điện tử');
    slow.next(pageOf(PROGRAMS.slice(0, 2)));
    expect(component.programs().items.map(p => p.id)).toEqual(['p-dt']);
  });

  it('US-DASH-02/AC-2: tìm khoa không phân biệt dấu và chữ hoa', () => {
    setup();
    const input = byId('scope-faculty')?.querySelector('input') as HTMLInputElement;
    input.value = 'dien TU';
    input.dispatchEvent(new Event('input'));
    fixture.detectChanges();
    expect(textOf('scope-faculty')).toContain('Điện tử');
    expect(textOf('scope-faculty')).not.toContain('Công nghệ thông tin');
  });

  it('US-DASH-02/AC-4: hiện kết quả của đúng phiên bản, tỷ lệ luôn kèm mẫu số và nhãn Không chính thức', () => {
    setup();
    chooseAll();
    expect(calcSvc.getCalculationRuns).toHaveBeenCalledWith('v-2022', 0, 100);
    expect(calcSvc.getAggregateResults).toHaveBeenCalledWith('r1', 'PLO', undefined, 0, 100);
    expect(calcSvc.getAggregateResults).toHaveBeenCalledWith('r1', 'PI', undefined, 0, 100);
    expect(textOf('current-scope')).toContain('KTPM - Kỹ thuật phần mềm');
    expect(textOf('dashboard-run-context')).toContain('Không chính thức');
    expect(textOf('dashboard-run-context')).toContain('3 PI, 2 PLO');
    const headings = [...host.querySelectorAll('h2')].map(h => h.id);
    expect(headings.indexOf('pi-heading')).toBeGreaterThanOrEqual(0);
    expect(headings.indexOf('plo-heading')).toBeGreaterThan(headings.indexOf('pi-heading'));
    const plo = textOf('plo-table');
    expect(plo).toContain('45 ghi danh: 32 đạt, 8 chưa đạt, 5 thiếu dữ liệu');
    expect(plo).toContain('80.0%');
    expect(plo).toContain('71.1%');
  });

  it('US-DASH-02/AC-4: thiếu dữ liệu hiện "Chưa đủ dữ liệu", không hiện 0% và không xếp hạng', () => {
    setup();
    chooseAll();
    const rows = [...(byId('plo-table')?.querySelectorAll('tbody tr') ?? [])];
    const noData = rows.find(r => r.textContent?.includes('PLO2'));
    expect(noData?.textContent).toContain('Chưa đủ dữ liệu');
    expect(noData?.textContent).not.toContain('0.0%');
    expect([...(noData?.querySelectorAll('[data-part]') ?? [])].map(e => e.getAttribute('data-part'))).toEqual(['missing']);

    expect(component.lowestPis().map(r => r.subjectCode)).toEqual(['PI1.2', 'PI1.1']);
    expect(textOf('lowest-pi')).toContain('1 PI chưa đủ dữ liệu');
  });

  it('US-DASH-02/AC-4: phiên bản chưa có lần tính hoàn tất thì hiện trạng thái trống, không phải lỗi', () => {
    calcSvc.getCalculationRuns.mockReturnValue(of(pageOf([{ ...RUN, status: 'FAILED' }])));
    setup();
    chooseAll();
    expect(host.textContent).toContain('Phiên bản này chưa có lần tính nào hoàn tất');
    expect(calcSvc.getAggregateResults).not.toHaveBeenCalled();
    expect(host.querySelector('app-error-state')).toBeNull();
  });

  it('US-DASH-02/AC-6: lỗi tải kết quả có nút thử lại và thử lại thành công', () => {
    calcSvc.getCalculationRuns.mockReturnValueOnce(throwError(() => new Error('network')));
    setup();
    chooseAll();
    const error = host.querySelector('app-error-state');
    expect(error?.textContent).toContain('Không tải được kết quả');
    error?.querySelector('button')?.click();
    fixture.detectChanges();
    expect(byId('plo-table')).not.toBeNull();
  });

  it('US-DASH-02/AC-6: lỗi ở từng cột có thử lại, không ảnh hưởng cột khác', () => {
    facultySvc.getFaculties.mockReturnValueOnce(throwError(() => new Error('x')));
    programSvc.getPrograms.mockReturnValueOnce(throwError(() => new Error('x')));
    versionSvc.getProgramVersions.mockReturnValueOnce(throwError(() => new Error('x')));
    setup();
    expect(textOf('scope-faculty')).toContain('Không tải được danh sách');
    click('scope-faculty', 'Thử lại');
    click('scope-faculty', 'Công nghệ thông tin');
    click('scope-program', 'Thử lại');
    click('scope-program', 'Kỹ thuật phần mềm');
    click('scope-version', 'Thử lại');
    expect(textOf('scope-version')).toContain('2022');
  });

  it('US-DASH-02/AC-5: "Đổi phạm vi" quay lại bước chọn và giữ lựa chọn hiện tại', () => {
    setup();
    chooseAll();
    byId('change-scope')?.click();
    fixture.detectChanges();
    expect(byId('current-scope')).toBeNull();
    expect(textOf('scope-summary')).toContain('phiên bản 2022');
  });

  it('US-DASH-02/AC-5: mở lại trang trong cùng phiên thì vào thẳng phạm vi đã chọn', () => {
    setup();
    chooseAll();
    TestBed.resetTestingModule();
    setup();
    expect(textOf('current-scope')).toContain('KTPM - Kỹ thuật phần mềm');
    expect(byId('plo-table')).not.toBeNull();
  });

  describe('phạm vi đã nhớ', () => {
    const remember = (facultyId: string, programId: string, programVersionId: string) => sessionStorage.setItem(SystemConstant.DASHBOARD_SCOPE, JSON.stringify({ facultyId, programId, programVersionId }));

    it('US-DASH-02/AC-5: phiên bản không còn trong danh mục thì phải chọn lại', () => {
      remember('f-cntt', 'p-ktpm', 'v-da-xoa');
      setup();
      expect(byId('scope-faculty')).not.toBeNull();
      expect(sessionStorage.getItem(SystemConstant.DASHBOARD_SCOPE)).toBeNull();
      expect(calcSvc.getCalculationRuns).not.toHaveBeenCalled();
    });

    it('US-DASH-02/AC-3: trưởng khoa không khôi phục phạm vi của khoa khác', () => {
      remember('f-cntt', 'p-ktpm', 'v-2022');
      setup('f-dien');
      expect(component.view()).toBe('picking');
      expect(component.facultyId()).toBe('f-dien');
      expect(calcSvc.getCalculationRuns).not.toHaveBeenCalled();
    });

    it('US-DASH-02/AC-6: lỗi mạng khi khôi phục thì về bước chọn nhưng không quên lựa chọn', () => {
      remember('f-cntt', 'p-ktpm', 'v-2022');
      versionSvc.getProgramVersions.mockReturnValueOnce(throwError(() => new Error('network')));
      setup();
      expect(component.view()).toBe('picking');
      expect(sessionStorage.getItem(SystemConstant.DASHBOARD_SCOPE)).not.toBeNull();
    });
  });
});
