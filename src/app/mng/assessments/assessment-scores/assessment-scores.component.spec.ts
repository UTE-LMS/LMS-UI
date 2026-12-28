import { HttpHeaders, HttpResponse } from '@angular/common/http';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { SystemConstant } from '@constants/system.constant';
import {
  IAssessment,
  IAssessmentScoreItem,
  IAssessmentScorePageResponse,
  IAssessmentScoreSummaryResponse,
  IScoreCloColumn,
  IStudentCloAttainmentCell,
} from '@models/assessment/assessment.model';
import { AssessmentService } from '@services/assessment/assessment.service';
import { AuthService } from '@services/auth/auth.service';
import { ReportService } from '@services/measurement/report.service';
import { ToastrService } from 'ngx-toastr';
import { of, throwError } from 'rxjs';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { AssessmentScoresComponent } from './assessment-scores.component';

describe('AssessmentScoresComponent', () => {
  let fixture: ComponentFixture<AssessmentScoresComponent>;
  let component: AssessmentScoresComponent;

  const mockAssessment: IAssessment = {
    id: 'ass1',
    syllabusId: 'syl1',
    sectionId: 'sec1',
    code: 'GK1',
    name: 'Giữa kỳ 1',
    scope: 'SECTION',
    status: 'SCORE_ENTERED',
    locked: true,
    cloWeights: [],
    items: [],
  };

  const mockScores: IAssessmentScoreItem[] = [
    {
      id: 'sc1',
      sectionId: 'sec1',
      assessmentId: 'ass1',
      studentId: 'st1',
      studentCode: '20110001',
      studentName: 'Nguyễn Văn A',
      itemId: 'i1',
      itemCode: 'Q1',
      bloomLevel: 2,
      cloId: 'c1',
      cloCode: 'CLO1',
      rawScore: 4,
      maxScore: 5,
      sourceRow: 2,
      updatedAt: '2026-11-17T03:00:00Z',
    },
    {
      id: 'sc2',
      sectionId: 'sec1',
      assessmentId: 'ass1',
      studentId: 'st1',
      studentCode: '20110001',
      studentName: 'Nguyễn Văn A',
      itemId: 'i2',
      itemCode: 'Q2',
      bloomLevel: 3,
      cloId: 'c2',
      cloCode: 'CLO2',
      rawScore: 4,
      maxScore: 5,
      sourceRow: 2,
      updatedAt: '2026-11-17T03:00:00Z',
    },
    {
      id: 'sc3',
      sectionId: 'sec1',
      assessmentId: 'ass1',
      studentId: 'st2',
      studentCode: '20110002',
      studentName: 'Trần Thị B',
      itemId: 'i1',
      itemCode: 'Q1',
      bloomLevel: 2,
      cloId: 'c1',
      cloCode: 'CLO1',
      rawScore: 3,
      maxScore: 5,
      sourceRow: 3,
      updatedAt: '2026-11-17T03:00:00Z',
    },
  ];

  const defaultItemColumns: IAssessmentScorePageResponse['itemColumns'] = [
    { itemId: 'i1', itemCode: 'Q1', cloId: 'c1', cloCode: 'CLO1', maxScore: 5 },
    { itemId: 'i2', itemCode: 'Q2', cloId: 'c2', cloCode: 'CLO2', maxScore: 5 },
  ];

  const pagedScores = (
    content: IAssessmentScoreItem[],
    totalElements = 2,
    page = 0,
    size = 20,
    itemColumns: IAssessmentScorePageResponse['itemColumns'] = defaultItemColumns,
    studentPassed: IAssessmentScorePageResponse['studentPassed'] = { st1: true, st2: false },
    cloColumns: IScoreCloColumn[] | null | undefined = [],
    studentCloAttainments: Record<string, Record<string, IStudentCloAttainmentCell>> | null | undefined = {},
  ): IAssessmentScorePageResponse => ({
    content,
    page,
    size,
    totalElements,
    totalPages: Math.max(1, Math.ceil(totalElements / size)),
    last: (page + 1) * size >= totalElements,
    sectionCode: 'CS101-01',
    itemColumns,
    studentPassed,
    cloColumns,
    studentCloAttainments,
  });

  const mockScoreSummary: IAssessmentScoreSummaryResponse = {
    assessmentId: 'ass1',
    sectionId: 'sec1',
    passFail: {
      enrolled: 2,
      evaluated: 2,
      passed: 1,
      failed: 1,
      insufficientData: 0,
      passRate: 0.5,
      passRateOfEnrolled: 0.5,
      byClo: [],
    },
    scoreDistribution: {
      maxTotalScore: 10,
      scoredCount: 2,
      unscoredCount: 0,
      mean: 5.5,
      min: 3,
      max: 8,
      buckets: [
        { label: '0 - <40%', minRatio: 0, maxRatio: 0.4, inclusiveMax: false, count: 1 },
        { label: '40 - <55%', minRatio: 0.4, maxRatio: 0.55, inclusiveMax: false, count: 0 },
        { label: '55 - <70%', minRatio: 0.55, maxRatio: 0.7, inclusiveMax: false, count: 0 },
        { label: '70 - <85%', minRatio: 0.7, maxRatio: 0.85, inclusiveMax: false, count: 1 },
        { label: '85 - 100%', minRatio: 0.85, maxRatio: 1, inclusiveMax: true, count: 0 },
      ],
    },
  };

  const assessmentSvc = {
    getAssessment: vi.fn(() => of(mockAssessment)),
    getScores: vi.fn(() => of(pagedScores(mockScores, 2))),
    getScoreSummary: vi.fn(() => of(mockScoreSummary)),
    exportScores: vi.fn(() => of(new HttpResponse({
      body: new Blob(['csv']),
      headers: new HttpHeaders({ 'Content-Disposition': 'attachment; filename="GK1-scores.csv"' }),
    }))),
  };

  const authSvc = {
    getRoles: vi.fn<() => string[]>(() => [SystemConstant.ROLE.LECTURER]),
    getUserId: vi.fn(() => 'gv1'),
  };

  const sectionSvc = { getSection: vi.fn() };
  const reportSvc = {
    traceAssessmentCloResult: vi.fn(() => of(null)),
  };

  beforeEach(async () => {
    vi.clearAllMocks();
    authSvc.getRoles.mockReturnValue([SystemConstant.ROLE.LECTURER]);
    assessmentSvc.getAssessment.mockReturnValue(of(mockAssessment));
    assessmentSvc.getScores.mockReturnValue(of(pagedScores(mockScores, 2)));
    assessmentSvc.getScoreSummary.mockReturnValue(of(mockScoreSummary));

    await TestBed.configureTestingModule({
      imports: [AssessmentScoresComponent],
      providers: [
        provideRouter([]),
        { provide: AssessmentService, useValue: assessmentSvc },
        { provide: AuthService, useValue: authSvc },
        { provide: ReportService, useValue: reportSvc },
        { provide: ToastrService, useValue: { success: vi.fn(), error: vi.fn(), warning: vi.fn() } },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(AssessmentScoresComponent);
    component = fixture.componentInstance;
    fixture.componentRef.setInput('id', 'ass1');
    fixture.detectChanges();
  });

  it('tải thông tin bài đánh giá và tổng hợp bảng điểm theo nhóm sinh viên (totalStudents từ totalElements); không gọi getSection', () => {
    expect(assessmentSvc.getAssessment).toHaveBeenCalledWith('ass1');
    expect(assessmentSvc.getScores).toHaveBeenCalledWith('ass1', undefined, 0, 20);
    expect(sectionSvc.getSection).not.toHaveBeenCalled();
    expect(component.sectionCode()).toBe('CS101-01');
    expect(component.totalStudents()).toBe(2);
    expect(component.uniqueStudentCount()).toBe(2);
    expect(component.matrixColumns().length).toBe(2);
    expect(component.matrixColumns().map(c => c.key)).toEqual(['i1::c1', 'i2::c2']);

    const rows = component.studentRows();
    expect(rows.length).toBe(2);
    expect(rows[0].studentCode).toBe('20110001');
    expect(rows[0].totalRaw).toBe(8);
    expect(rows[0].totalMax).toBe(10);
    expect(rows[0].percentage).toBe(80);
    expect(rows[0].passed).toBe(true);
    expect(rows[1].passed).toBe(false);

    const text = (fixture.nativeElement as HTMLElement).textContent ?? '';
    expect(text).toContain('Đạt');
    expect(text).toContain('Chưa đạt');
    expect(text).not.toContain('Chi tiết từng câu / CLO');
    expect(text).not.toContain('Tỷ lệ điểm TB');

    const headerText = (fixture.nativeElement as HTMLElement).querySelector('thead')?.textContent ?? '';
    expect(headerText).toContain('Kết quả');
    expect(headerText).not.toContain('Tổng điểm');
    expect(headerText).not.toContain('Tỷ lệ');
  });

  it('tìm kiếm server-side (debounce 300ms, reset page=0), đổi trang và xuất CSV/XLSX qua API', async () => {
    vi.useFakeTimers();
    const clickSpy = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => undefined);
    URL.createObjectURL = vi.fn(() => 'blob:scores');
    URL.revokeObjectURL = vi.fn();
    try {
      assessmentSvc.getScores.mockClear();
      assessmentSvc.getScores.mockReturnValue(of(pagedScores([mockScores[2]], 1, 0, 20)));

      component.onPageIndexChange(2);
      expect(assessmentSvc.getScores).toHaveBeenLastCalledWith('ass1', undefined, 1, 20);

      component.onSearchChange('Trần Thị B');
      await vi.advanceTimersByTimeAsync(350);
      expect(assessmentSvc.getScores).toHaveBeenLastCalledWith('ass1', 'Trần Thị B', 0, 20);
      expect(component.studentRows().map(r => r.studentCode)).toEqual(['20110002']);

      component.exportScores('xlsx');
      expect(assessmentSvc.exportScores).toHaveBeenCalledWith('ass1', 'xlsx', 'Trần Thị B');
      expect(clickSpy).toHaveBeenCalled();
    } finally {
      clickSpy.mockRestore();
      vi.useRealTimers();
    }
  });

  it('page rỗng vẫn giữ sectionCode/itemColumns; itemColumns rỗng thì hiện empty-state ma trận', () => {
    assessmentSvc.getScores.mockReturnValue(of(pagedScores([], 0, 0, 20, [])));
    component.load();
    fixture.detectChanges();
    expect(component.sectionCode()).toBe('CS101-01');
    expect(component.itemColumns()).toEqual([]);
    const text = (fixture.nativeElement as HTMLElement).textContent ?? '';
    expect(text).toContain('chưa có ma trận câu hỏi');
  });

  it('backend cũ thiếu sectionCode/itemColumns/studentPassed: không lỗi runtime, cột rỗng và passed=null', () => {
    const legacy = pagedScores(mockScores, 2);
    assessmentSvc.getScores.mockReturnValue(of({
      ...legacy,
      sectionCode: undefined,
      itemColumns: undefined,
      studentPassed: undefined,
    }));
    component.load();
    fixture.detectChanges();
    expect(component.sectionCode()).toBeNull();
    expect(component.itemColumns()).toEqual([]);
    expect(component.studentRows().every(r => r.passed === null)).toBe(true);
  });

  it('hiển thị trạng thái lỗi khi gọi API getScores thất bại', () => {
    assessmentSvc.getScores.mockReturnValue(throwError(() => new Error('Network error')));
    component.load();
    fixture.detectChanges();
    expect(component.loadError()).not.toBeNull();
  });

  it('ẩn banner hướng dẫn OVERWRITE cũ; hiện nút Import điểm cho LECTURER/ADMIN và ẩn với DEAN/VICE_DEAN', () => {
    const guide = (fixture.nativeElement as HTMLElement).querySelector('#readonly-score-guide');
    expect(guide).toBeNull();
    expect((fixture.nativeElement as HTMLElement).textContent).toContain('Import điểm');

    component.roles.set([SystemConstant.ROLE.ADMIN]);
    fixture.detectChanges();
    expect(component.canImportScores()).toBe(true);
    expect((fixture.nativeElement as HTMLElement).textContent).toContain('Import điểm');

    component.roles.set([SystemConstant.ROLE.DEAN]);
    fixture.detectChanges();
    expect(component.isLecturer()).toBe(false);
    expect(component.canImportScores()).toBe(false);
    expect((fixture.nativeElement as HTMLElement).textContent).not.toContain('Import điểm');
  });

  it('DEAN / VICE_DEAN kiêm LECTURER thấy nút Import điểm khi có role LECTURER; mất LECTURER thì ẩn', () => {
    component.roles.set([SystemConstant.ROLE.VICE_DEAN, SystemConstant.ROLE.LECTURER]);
    component.currentUserId.set('gv1');
    fixture.detectChanges();
    expect(component.canImportScores()).toBe(true);

    component.roles.set([SystemConstant.ROLE.VICE_DEAN]);
    fixture.detectChanges();
    expect(component.canImportScores()).toBe(false);
  });

  it('cố định cột MSSV, Họ tên khi cuộn ngang và tính chiều rộng cuộn theo số cột câu hỏi', () => {
    expect(component.tableScroll()).toEqual({ x: '860px' });

    const el = fixture.nativeElement as HTMLElement;
    const headers = el.querySelectorAll('thead th');
    const firstDataRow = el.querySelector('tbody tr.ant-table-row');
    const cells = firstDataRow?.querySelectorAll('td') ?? [];
    expect(headers[0]?.classList.contains('ant-table-cell-fix-left')).toBe(true);
    expect(headers[1]?.classList.contains('ant-table-cell-fix-left')).toBe(true);
    expect(cells[0]?.classList.contains('ant-table-cell-fix-left')).toBe(true);
    expect(cells[1]?.classList.contains('ant-table-cell-fix-left')).toBe(true);

    const tenColumns = Array.from({ length: 10 }, (_, idx) => ({
      itemId: `i${idx + 1}`,
      itemCode: `Q${idx + 1}`,
      cloId: `c${idx + 1}`,
      cloCode: `CLO${idx + 1}`,
      maxScore: 1,
    }));
    component.itemColumns.set(tenColumns);
    fixture.detectChanges();
    expect(component.tableScroll()).toEqual({ x: '1630px' });
  });

  /** DỮ LIỆU THỬ NGHIỆM: Mức đạt CLO giả lập theo hợp đồng Phương án 1. */
  it('hiển thị cột mức đạt CLO (cloColumns) và giá trị COMPUTED (Đạt/Chưa đạt), cập nhật tableScroll', () => {
    const cloCols: IScoreCloColumn[] = [
      { cloId: 'c1', cloCode: 'CLO1', passThreshold: 0.6 },
      { cloId: 'c2', cloCode: 'CLO2', passThreshold: 0.5 },
    ];
    const cloAttainments: Record<string, Record<string, IStudentCloAttainmentCell>> = {
      st1: {
        c1: { resultId: 'acr-1', status: 'COMPUTED', value: 0.8, passThreshold: 0.6, passed: true },
        c2: { resultId: 'acr-2', status: 'COMPUTED', value: 0.45, passThreshold: 0.5, passed: false },
      },
      st2: {
        c1: { resultId: 'acr-3', status: 'COMPUTED', value: 0.6, passThreshold: 0.6, passed: true },
      },
    };
    assessmentSvc.getScores.mockReturnValue(
      of(pagedScores(mockScores, 2, 0, 20, defaultItemColumns, { st1: true, st2: false }, cloCols, cloAttainments)),
    );
    component.load();
    fixture.detectChanges();

    expect(component.tableScroll()).toEqual({ x: '950px' });
    const el = fixture.nativeElement as HTMLElement;
    const headerText = el.querySelector('thead')?.textContent ?? '';
    expect(headerText).toContain('CLO1');
    expect(headerText).toContain('Ngưỡng 60%');
    expect(headerText).toContain('CLO2');
    expect(headerText).toContain('Ngưỡng 50%');

    const bodyText = el.querySelector('tbody')?.textContent ?? '';
    expect(bodyText).toContain('80.0%');
    expect(bodyText).toContain('45.0%');
    expect(bodyText).toContain('60.0%');
    expect(bodyText).toContain('Đạt');
    expect(bodyText).toContain('Chưa đạt');
  });

  /** DỮ LIỆU THỬ NGHIỆM: Ca biên INSUFFICIENT_DATA và NOT_APPLICABLE không hiển thị 0%. */
  it('hiển thị đúng nhãn INSUFFICIENT_DATA và NOT_APPLICABLE, tuyệt đối không hiển thị 0%', () => {
    const cloCols: IScoreCloColumn[] = [
      { cloId: 'c1', cloCode: 'CLO1', passThreshold: 0.5 },
      { cloId: 'c2', cloCode: 'CLO2', passThreshold: null },
    ];
    const cloAttainments: Record<string, Record<string, IStudentCloAttainmentCell>> = {
      st1: {
        c1: { resultId: 'acr-ins', status: 'INSUFFICIENT_DATA', value: null, passThreshold: 0.5, passed: null },
        c2: { resultId: null, status: 'NOT_APPLICABLE', value: null, passThreshold: null, passed: null },
      },
    };
    assessmentSvc.getScores.mockReturnValue(
      of(pagedScores(mockScores, 2, 0, 20, defaultItemColumns, { st1: null, st2: null }, cloCols, cloAttainments)),
    );
    component.load();
    fixture.detectChanges();

    const bodyText = (fixture.nativeElement as HTMLElement).querySelector('tbody')?.textContent ?? '';
    expect(bodyText).toContain('Thiếu dữ liệu');
    expect(bodyText).toContain('Không áp dụng');
    expect(bodyText).not.toContain('0%');
    expect(bodyText).not.toContain('0.0%');
  });

  it('tương thích ngược khi cloColumns/studentCloAttainments undefined hoặc rỗng', () => {
    const legacy = pagedScores(mockScores, 2);
    assessmentSvc.getScores.mockReturnValue(of({
      ...legacy,
      cloColumns: undefined,
      studentCloAttainments: undefined,
    }));
    component.load();
    fixture.detectChanges();

    expect(component.cloDisplayColumns()).toEqual([]);
    expect(component.studentRows().every(r => Object.keys(r.cloAttainments).length === 0)).toBe(true);
    expect(component.tableScroll()).toEqual({ x: '860px' });
  });

  /** DỮ LIỆU THỬ NGHIỆM: Mở TraceModalComponent từ resultId trên ô mức đạt CLO. */
  it('mở modal truy vết ngược khi bấm nút Truy vết trên ô có resultId và bỏ qua khi resultId rỗng', () => {
    const cloCols: IScoreCloColumn[] = [{ cloId: 'c1', cloCode: 'CLO1', passThreshold: 0.5 }];
    const cloAttainments: Record<string, Record<string, IStudentCloAttainmentCell>> = {
      st1: {
        c1: { resultId: 'acr-trace-99', status: 'COMPUTED', value: 0.75, passThreshold: 0.5, passed: true },
      },
    };
    assessmentSvc.getScores.mockReturnValue(
      of(pagedScores(mockScores, 2, 0, 20, defaultItemColumns, { st1: true, st2: false }, cloCols, cloAttainments)),
    );
    component.load();
    fixture.detectChanges();

    component.openTrace(null);
    expect(component.traceVisible()).toBe(false);

    const traceBtn = (fixture.nativeElement as HTMLElement).querySelector<HTMLButtonElement>(
      'button[aria-label="Truy vết CLO1 của 20110001"]',
    );
    expect(traceBtn).not.toBeNull();
    traceBtn?.click();
    fixture.detectChanges();

    expect(component.traceVisible()).toBe(true);
    expect(component.traceAssessmentCloResultId()).toBe('acr-trace-99');
  });

  it('US-SCORES-CHART-01: tải biểu đồ summary 1 lần khi load, không gọi lại khi đổi trang/tìm kiếm, lỗi summary không chặn bảng điểm', () => {
    expect(assessmentSvc.getScoreSummary).toHaveBeenCalledTimes(1);
    expect(assessmentSvc.getScoreSummary).toHaveBeenCalledWith('ass1');
    expect((fixture.nativeElement as HTMLElement).querySelector('[data-testid="score-charts-grid"]')).toBeTruthy();

    // Đổi trang không gọi lại getScoreSummary
    component.onPageIndexChange(2);
    expect(assessmentSvc.getScoreSummary).toHaveBeenCalledTimes(1);

    // Lỗi summary vẫn hiển thị bảng điểm bình thường và cho thử lại
    assessmentSvc.getScoreSummary.mockReturnValueOnce(throwError(() => new Error('summary fail')));
    component.load();
    fixture.detectChanges();
    expect(component.summaryError()).toBe(true);
    expect(component.loadError()).toBeNull();
    expect(component.studentRows().length).toBe(2);

    assessmentSvc.getScoreSummary.mockReturnValueOnce(of(mockScoreSummary));
    component.reloadSummary();
    fixture.detectChanges();
    expect(component.summaryError()).toBe(false);
    expect(component.scoreSummary()?.passFail.passed).toBe(1);
  });
});
