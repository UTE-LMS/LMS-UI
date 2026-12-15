import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import {
  IAggregateResultResponse, ICalculationRunResponse, IDashboardSummaryResponse,
} from '@models/measurement/measurement.model';
import { AuthService } from '@services/auth/auth.service';
import { CalculationService } from '@services/measurement/calculation.service';
import { of, throwError } from 'rxjs';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { DashboardComponent, latestSuccessfulRun } from './dashboard.component';

// DỮ LIỆU THỬ NGHIỆM
const run = (id: string, status: ICalculationRunResponse['status'], finishedAt?: string): ICalculationRunResponse => ({
  id, scope: 'SECTION', lockKey: id, official: false, stale: false, status, finishedAt,
  studentResultCount: 0, aggregateResultCount: 0,
});
const agg = (id: string, level: IAggregateResultResponse['level']): IAggregateResultResponse => ({
  id, runId: 'r2', level, subjectId: id, subjectCode: id.toUpperCase(), evaluated: 10, insufficientData: 0,
});

describe('DashboardComponent (Tổng quan)', () => {
  let fixture: ComponentFixture<DashboardComponent>;
  let component: DashboardComponent;
  let calcSvc: { getDashboardSummary: ReturnType<typeof vi.fn>; };

  async function setup(roles: string[]): Promise<void> {
    TestBed.resetTestingModule();
    await TestBed.configureTestingModule({
      imports: [DashboardComponent],
      providers: [
        provideRouter([]),
        { provide: CalculationService, useValue: calcSvc },
        { provide: AuthService, useValue: {
          getUsername: () => 'gv.test',
          hasAnyRole: (r: readonly string[]) => r.some(x => roles.includes(x)),
          isLecturerOnly: () => roles.includes('LECTURER')
            && !roles.includes('ADMIN')
            && !roles.includes('DEAN')
            && !roles.includes('VICE_DEAN'),
        } },
      ],
    }).compileComponents();
    fixture = TestBed.createComponent(DashboardComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  }

  function summaryFor(roles: readonly string[]): IDashboardSummaryResponse {
    const lecturerOnly = roles.includes('LECTURER') && !roles.includes('ADMIN') && !roles.includes('DEAN') && !roles.includes('VICE_DEAN');
    return {
      sectionCount: 42,
      totalRuns: 3,
      successfulRuns: 2,
      failedRuns: 1,
      runningRuns: 0,
      latestSuccessfulRun: run('r2', 'SUCCESS', '2026-10-27T10:00:00Z'),
      aggregatesByAssessmentClo: [],
      aggregatesByClo: [agg('clo1', 'CLO')],
      aggregatesByPi: lecturerOnly ? [] : [agg('pi1', 'PI')],
      aggregatesByPlo: lecturerOnly ? [] : [agg('plo1', 'PLO')],
    };
  }

  beforeEach(() => {
    calcSvc = { getDashboardSummary: vi.fn(() => of(summaryFor(['ADMIN']))) };
  });

  it('hàm cũ latestSuccessfulRun vẫn đúng cho tương thích ngược', () => {
    expect(latestSuccessfulRun([run('a', 'FAILED', '2026-12-01'), run('b', 'SUCCESS', '2026-11-01')])?.id).toBe('b');
    expect(latestSuccessfulRun([])).toBeNull();
  });

  it('đúng 1 lần gọi dashboard-summary: đếm số và aggregates lấy nguyên từ backend, ADMIN thấy PI/PLO', async () => {
    await setup(['ADMIN']);
    expect(calcSvc.getDashboardSummary).toHaveBeenCalledTimes(1);
    expect(component.latestRun()?.id).toBe('r2');
    expect(component.sectionsTotal()).toBe(42);
    expect(component.totalRuns()).toBe(3);
    expect(component.failedRuns()).toBe(1);
    expect(component.cloResults().map(r => r.id)).toEqual(['clo1']);
    expect(component.piResults().map(r => r.id)).toEqual(['pi1']);
    expect(component.ploResults().map(r => r.id)).toEqual(['plo1']);
    const text = (fixture.nativeElement as HTMLElement).textContent ?? '';
    expect(text).toContain('42');
  });

  it('lecturer-only: PI/PLO rỗng theo thiết kế backend, ẩn khối kèm ghi chú quyền (CLO chỉ hiển thị qua nhánh lecturer riêng)', async () => {
    // Dashboard template nhánh isLecturerOnly chỉ render khối CLO; PI/PLO rỗng là đúng hợp đồng summary.
    calcSvc.getDashboardSummary.mockReturnValue(of(summaryFor(['LECTURER'])));
    await setup(['LECTURER']);
    expect(calcSvc.getDashboardSummary).toHaveBeenCalledTimes(1);
    expect(component.piResults()).toEqual([]);
    expect(component.ploResults()).toEqual([]);
    expect(component.cloResults().map(r => r.id)).toEqual(['clo1']);
  });

  it('lối tắt lọc theo vai trò: giảng viên không thấy Nhật ký thao tác', async () => {
    await setup(['LECTURER']);
    expect(component.quickLinks.some(l => l.title === 'Nhật ký thao tác')).toBe(false);
    expect(component.quickLinks.some(l => l.title === 'Đo lường')).toBe(true);
  });

  it('latestSuccessfulRun null: hiện trạng thái trống đúng, không phải lỗi', async () => {
    calcSvc.getDashboardSummary.mockReturnValue(of({
      sectionCount: 0, totalRuns: 0, successfulRuns: 0, failedRuns: 0, runningRuns: 0,
      latestSuccessfulRun: null, aggregatesByAssessmentClo: [], aggregatesByClo: [], aggregatesByPi: [], aggregatesByPlo: [],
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
});
