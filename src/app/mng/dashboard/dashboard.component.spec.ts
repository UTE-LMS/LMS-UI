import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { CalculationRunResponse } from '@models/measurement/measurement.model';
import { AuthService } from '@services/auth/auth.service';
import { SectionService } from '@services/course/section.service';
import { CalculationService } from '@services/measurement/calculation.service';
import { of, throwError } from 'rxjs';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { DashboardComponent, latestSuccessfulRun } from './dashboard.component';

// DỮ LIỆU THỬ NGHIỆM
const run = (id: string, status: CalculationRunResponse['status'], finishedAt?: string): CalculationRunResponse => ({
  id, scope: 'SECTION', lockKey: id, official: false, stale: false, status, finishedAt,
  studentResultCount: 0, aggregateResultCount: 0,
});

describe('DashboardComponent (Tổng quan)', () => {
  let fixture: ComponentFixture<DashboardComponent>;
  let component: DashboardComponent;
  let calcSvc: { getCalculationRuns: ReturnType<typeof vi.fn>; getAggregateResults: ReturnType<typeof vi.fn>; };
  let sectionSvc: { getSections: ReturnType<typeof vi.fn>; };

  async function setup(roles: string[]): Promise<void> {
    TestBed.resetTestingModule();
    await TestBed.configureTestingModule({
      imports: [DashboardComponent],
      providers: [
        provideRouter([]),
        { provide: CalculationService, useValue: calcSvc },
        { provide: SectionService, useValue: sectionSvc },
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

  const paged = <T>(content: T[]) => ({
    content, page: 0, size: 20, totalElements: content.length, totalPages: 1, last: true,
  });

  beforeEach(() => {
    calcSvc = {
      getCalculationRuns: vi.fn(() => of(paged([
        run('r1', 'SUCCESS', '2026-10-26T10:00:00Z'),
        run('r2', 'SUCCESS', '2026-10-27T10:00:00Z'),
        run('r3', 'FAILED', '2026-10-28T10:00:00Z'),
      ]))),
      getAggregateResults: vi.fn(() => of(paged([]))),
    };
    sectionSvc = { getSections: vi.fn(() => of(paged([{ id: 's1' }]))) };
  });

  it('chọn lần tính xong gần nhất, bỏ qua lần lỗi', () => {
    expect(latestSuccessfulRun([run('a', 'FAILED', '2026-12-01'), run('b', 'SUCCESS', '2026-11-01')])?.id).toBe('b');
    expect(latestSuccessfulRun([])).toBeNull();
  });

  it('nạp kết quả PI và PLO của lần tính gần nhất cho ADMIN/DEAN/VICE_DEAN và chỉ nạp CLO cho LECTURER thuần túy', async () => {
    sectionSvc.getSections.mockReturnValue(of({ content: [{ id: 's1' }], page: 0, size: 1, totalElements: 42, totalPages: 42, last: false }));
    await setup(['ADMIN']);
    expect(component.latestRun()?.id).toBe('r2');
    expect(component.sectionsTotal()).toBe(42);
    expect(sectionSvc.getSections).toHaveBeenCalledWith(undefined, undefined, undefined, 0, 1);
    expect((fixture.nativeElement as HTMLElement).textContent).toContain('42');
    expect(calcSvc.getAggregateResults).toHaveBeenCalledWith('r2', 'PI', undefined, 0, 100);
    expect(calcSvc.getAggregateResults).toHaveBeenCalledWith('r2', 'PLO', undefined, 0, 100);

    calcSvc.getAggregateResults.mockClear();
    await setup(['LECTURER']);
    expect(calcSvc.getAggregateResults).toHaveBeenCalledWith('r2', 'CLO', undefined, 0, 100);
    expect(calcSvc.getAggregateResults).not.toHaveBeenCalledWith('r2', 'PI', undefined, 0, 100);
    expect(calcSvc.getAggregateResults).not.toHaveBeenCalledWith('r2', 'PLO', undefined, 0, 100);
  });

  it('lối tắt lọc theo vai trò: giảng viên không thấy Nhật ký thao tác', async () => {
    await setup(['LECTURER']);
    expect(component.quickLinks.some(l => l.title === 'Nhật ký thao tác')).toBe(false);
    expect(component.quickLinks.some(l => l.title === 'Đo lường')).toBe(true);
  });

  it('chưa có lần tính: hiện hướng dẫn, không hiện số 0 cho kết quả', async () => {
    calcSvc.getCalculationRuns.mockReturnValue(of(paged([])));
    await setup(['ADMIN']);
    expect((fixture.nativeElement as HTMLElement).textContent).toContain('Chưa có lần tính nào hoàn tất');
  });

  it('cả hai nguồn lỗi: hiện thông báo lỗi có thử lại', async () => {
    calcSvc.getCalculationRuns.mockReturnValue(throwError(() => new Error('x')));
    sectionSvc.getSections.mockReturnValue(throwError(() => new Error('x')));
    await setup(['ADMIN']);
    expect(component.loadFailed()).toBe(true);
    expect((fixture.nativeElement as HTMLElement).textContent).toContain('thử lại');
  });
});
