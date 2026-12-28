import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { SystemConstant } from '@constants/system.constant';
import {
  AssessmentStatus, IAssessment, IAssessmentItem, ICoverage,
} from '@models/assessment/assessment.model';
import { AssessmentService } from '@services/assessment/assessment.service';
import { AuthService } from '@services/auth/auth.service';
import { CloService } from '@services/course/clo.service';
import { SectionService } from '@services/course/section.service';
import { SyllabusService } from '@services/course/syllabus.service';
import { ModalOptions, NzModalService } from 'ng-zorro-antd/modal';
import { ToastrService } from 'ngx-toastr';
import { of, throwError } from 'rxjs';
import { DetailAssessmentComponent } from './detail-assessment.component';

function invokeConfirm(cfg: ModalOptions): void {
  const handler = cfg.nzOnOk;
  if (typeof handler === 'function') {
    (handler as (e?: unknown) => unknown)({});
  }
}

/** DỮ LIỆU THỬ NGHIỆM: ID, mã câu, CLO và điểm giả. */
describe('DetailAssessmentComponent (F04 US-15, US-16, ADR 0014)', () => {
  let fixture: ComponentFixture<DetailAssessmentComponent>;
  let component: DetailAssessmentComponent;

  const item = (code: string, maxScore: number, cloId = 'clo1'): IAssessmentItem => ({
    id: `id-${code}`, code, bloomLevel: 3, outcomeMappings: [{ cloId, maxScore }],
  });
  const baseItems = [item('C1', 4), item('C2', 6, 'clo2')];
  const make = (status: AssessmentStatus, extra: Partial<IAssessment> = {}): IAssessment => ({
    id: 'a1', syllabusId: 'syl1', sectionId: 'sec1', code: 'CK', name: 'Cuối kỳ', scope: 'SECTION',
    status, locked: status === 'LOCKED' || status === 'SCORE_ENTERED',
    cloWeights: [{ cloId: 'clo1', weight: 0.5 }, { cloId: 'clo2', weight: 0.5 }],
    items: baseItems, ...extra,
  });

  const defaultCoverage: ICoverage = {
    totalItemsSum: 10,
    byClo: [
      { cloId: 'clo1', cloCode: 'CLO1', points: 5, percentage: 50 },
      { cloId: 'clo2', cloCode: 'CLO2', points: 5, percentage: 50 },
    ],
    byBloom: [],
    sectionCloWeightTotals: [
      { cloId: 'clo1', cloCode: 'CLO1', ownWeight: 0.5, totalWeight: 0.9, status: 'UNDER' },
      { cloId: 'clo2', cloCode: 'CLO2', ownWeight: 0.5, totalWeight: 1, status: 'EXACT' },
    ],
  };

  const assessmentSvc = {
    getAssessment: vi.fn(),
    getCoverage: vi.fn(() => of(defaultCoverage)),
    getSectionAssessmentAttainment: vi.fn(() => of({
      assessmentId: 'a1',
      assessmentCode: 'CK',
      assessmentName: 'Cuối kỳ',
      sectionId: 'sec1',
      attainmentSummary: null,
      studentResults: { content: [], page: 0, size: 20, totalElements: 0, totalPages: 0, last: true },
    })),
    updateAssessment: vi.fn(),
    replaceItems: vi.fn(),
    lock: vi.fn(),
    unlock: vi.fn(),
    deleteAssessment: vi.fn(),
  };
  const cloSvc = {
    getClosBySyllabus: vi.fn(() => of([
      { id: 'clo1', syllabusId: 'syl1', courseId: 'c1', code: 'CLO1', bloomLevel: 2 },
      { id: 'clo2', syllabusId: 'syl1', courseId: 'c1', code: 'CLO2', bloomLevel: 3 },
    ])),
  };
  const authSvc = { getRoles: vi.fn<() => string[]>(), getUserId: vi.fn(() => 'gv1') };
  const sectionSvc = {
    getSection: vi.fn(() => of({
      id: 'sec1', code: 'TEST101-01', courseId: 'c1', syllabusId: 'syl1', termId: 't1',
      lecturerIds: ['gv1'], status: 'OPEN',
    })),
  };
  const alertSvc = { success: vi.fn(), error: vi.fn(), warning: vi.fn() };
  const modalSvc = { confirm: vi.fn() };

  async function setup(roles: string[], assessment: IAssessment = make('DRAFT')): Promise<void> {
    vi.clearAllMocks();
    authSvc.getRoles.mockReturnValue(roles);
    authSvc.getUserId.mockReturnValue('gv1');
    sectionSvc.getSection.mockReturnValue(of({
      id: 'sec1', code: 'TEST101-01', courseId: 'c1', syllabusId: 'syl1', termId: 't1',
      lecturerIds: ['gv1'], status: 'OPEN',
    }));
    assessmentSvc.getAssessment.mockReturnValue(of(assessment));
    assessmentSvc.getCoverage.mockReturnValue(of(defaultCoverage));
    await TestBed.configureTestingModule({
      imports: [DetailAssessmentComponent],
      providers: [
        provideRouter([]),
        { provide: AssessmentService, useValue: assessmentSvc },
        { provide: CloService, useValue: cloSvc },
        { provide: SectionService, useValue: sectionSvc },
        { provide: SyllabusService, useValue: { getChapters: vi.fn(() => of([])) } },
        { provide: AuthService, useValue: authSvc },
        { provide: ToastrService, useValue: alertSvc },
        { provide: NzModalService, useValue: modalSvc },
      ],
    })
      .overrideProvider(NzModalService, { useValue: modalSvc })
      .compileComponents();
    fixture = TestBed.createComponent(DetailAssessmentComponent);
    component = fixture.componentInstance;
    fixture.componentRef.setInput('id', 'a1');
    fixture.detectChanges();
  }

  it('soạn ở Nháp với quyền LECTURER: cho phép sửa cấu trúc', async () => {
    await setup([SystemConstant.ROLE.LECTURER], make('DRAFT'));
    expect(component.editable()).toBe(true);
    expect(component.infoForm.enabled).toBe(true);
  });

  it('bài đã LOCKED: không cho sửa cấu trúc', async () => {
    await setup([SystemConstant.ROLE.LECTURER], make('LOCKED'));
    expect(component.editable()).toBe(false);
    expect(component.infoForm.disabled).toBe(true);
  });

  it('lưu thông tin chung gọi updateAssessment với dữ liệu form', async () => {
    await setup([SystemConstant.ROLE.LECTURER], make('DRAFT'));
    assessmentSvc.updateAssessment.mockReturnValue(of(make('DRAFT', { name: 'Tên mới' })));
    component.infoForm.patchValue({ name: 'Tên mới' });
    component.saveInfo();
    expect(assessmentSvc.updateAssessment).toHaveBeenCalledWith('a1', expect.objectContaining({ name: 'Tên mới' }));
  });

  it('lưu cấu trúc câu hỏi gọi replaceItems giữ thứ tự mảng và không gửi orderIndex', async () => {
    await setup([SystemConstant.ROLE.LECTURER], make('DRAFT'));
    assessmentSvc.replaceItems.mockReturnValue(of(make('DRAFT')));
    component.onItemSaved(item('C3', 2, 'clo1'));
    expect(component.itemsDirty()).toBe(true);
    component.saveItems();
    expect(assessmentSvc.replaceItems).toHaveBeenCalledWith('a1', {
      items: [
        expect.objectContaining({ code: 'C1' }),
        expect.objectContaining({ code: 'C2' }),
        expect.objectContaining({ code: 'C3' }),
      ],
    });
    const sentPayload = assessmentSvc.replaceItems.mock.calls[0][1] as { items: Record<string, unknown>[]; };
    expect(sentPayload.items.every(it => !('orderIndex' in it))).toBe(true);
  });

  it('khóa ma trận mở hộp thoại xác nhận và gọi lock', async () => {
    await setup([SystemConstant.ROLE.LECTURER], make('DRAFT'));
    assessmentSvc.lock.mockReturnValue(of(make('LOCKED')));
    modalSvc.confirm.mockImplementation(invokeConfirm);
    component.lockAssessment();
    expect(modalSvc.confirm).toHaveBeenCalled();
    expect(assessmentSvc.lock).toHaveBeenCalledWith('a1');
  });

  it('mở khóa ma trận mở hộp thoại và gọi unlock', async () => {
    await setup([SystemConstant.ROLE.LECTURER], make('LOCKED'));
    assessmentSvc.unlock.mockReturnValue(of(make('DRAFT')));
    modalSvc.confirm.mockImplementation(invokeConfirm);
    component.unlockAssessment();
    expect(modalSvc.confirm).toHaveBeenCalled();
    expect(assessmentSvc.unlock).toHaveBeenCalledWith('a1');
  });

  it('xóa câu hỏi giảm số lượng items và đánh dấu itemsDirty', async () => {
    await setup([SystemConstant.ROLE.LECTURER], make('DRAFT'));
    expect(component.items().length).toBe(2);
    component.removeItem(0);
    expect(component.items().length).toBe(1);
    expect(component.itemsDirty()).toBe(true);
  });

  it('hiển thị totals từ /coverage (own/total/status) và cloCode trực tiếp từ payload, không tự cộng ở frontend', async () => {
    const current = make('DRAFT', {
      cloWeights: [
        { cloId: 'clo1', cloCode: 'CLO1', weight: 0.5 },
        { cloId: 'clo2', cloCode: 'CLO2', weight: 0.5 },
      ],
      items: [
        { id: 'id-C1', code: 'C1', bloomLevel: 3, outcomeMappings: [{ cloId: 'clo1', cloCode: 'CLO1', maxScore: 4 }] },
        { id: 'id-C2', code: 'C2', bloomLevel: 3, outcomeMappings: [{ cloId: 'clo2', cloCode: 'CLO2', maxScore: 6 }] },
      ] as IAssessmentItem[],
    });
    await setup([SystemConstant.ROLE.LECTURER], current);
    fixture.detectChanges();

    expect(assessmentSvc.getCoverage).toHaveBeenCalledWith('a1');
    const total = component.sectionCloWeightTotalsByClo().get('clo1');
    expect(total?.ownWeight).toBe(0.5);
    expect(total?.totalWeight).toBe(0.9);
    expect(total?.status).toBe('UNDER');
    expect(component.sectionCloTotalWeights().get('clo1')).toBe(0.9);

    const text = (fixture.nativeElement as HTMLElement).textContent ?? '';
    expect(text).toContain('90%');
    expect(text).toContain('Còn 10%');
    expect(text).toContain('CLO1 (4 đ)');
  });

  it('totals báo OVER: panel cảnh báo hiển thị theo dữ liệu đã lưu, không tự cộng lại khi đang sửa chưa lưu', async () => {
    const current = make('DRAFT');
    await setup([SystemConstant.ROLE.LECTURER], current);
    assessmentSvc.getCoverage.mockReturnValue(of({
      totalItemsSum: 10,
      byClo: [],
      byBloom: [],
      sectionCloWeightTotals: [
        { cloId: 'clo1', cloCode: 'CLO1', ownWeight: 0.6, totalWeight: 1.15, status: 'OVER' },
      ],
    }));
    component.load();
    component.updateCloWeight('clo1', 0.55);
    fixture.detectChanges();

    expect(component.overflowingClos().map(o => o.cloCode)).toEqual(['CLO1']);
    const alertEl = (fixture.nativeElement as HTMLElement).querySelector('[role="alert"]');
    expect(alertEl?.textContent).toContain('Cảnh báo vượt quá 100%');
    expect(alertEl?.textContent).toContain('vượt 15%');
  });

  it('khung theo đề cương (SYLLABUS_TEMPLATE) không gọi /coverage để lấy totals và không lỗi khi totals thiếu', async () => {
    const template = make('DRAFT', { scope: 'SYLLABUS_TEMPLATE', sectionId: null });
    await setup([SystemConstant.ROLE.LECTURER], template);
    expect(assessmentSvc.getCoverage).not.toHaveBeenCalled();
    expect(component.isSectionScope()).toBe(false);
    expect(component.sectionCloWeightTotals()).toBeNull();
  });

  it('lỗi tải coverage totals: hiện thông báo rõ ràng và cho phép thử lại, không nuốt thành rỗng im lặng', async () => {
    const current = make('DRAFT');
    await setup([SystemConstant.ROLE.LECTURER], current);
    assessmentSvc.getCoverage.mockReturnValue(throwError(() => new Error('network')));
    component.load();
    fixture.detectChanges();

    expect(component.sectionTotalsError()).toBe(true);
    expect(component.sectionCloWeightTotals()).toBeNull();
    expect((fixture.nativeElement as HTMLElement).textContent).toContain('Không tải được tổng trọng số CLO');

    assessmentSvc.getCoverage.mockReturnValue(of({
      totalItemsSum: 10,
      byClo: [],
      byBloom: [],
      sectionCloWeightTotals: [{ cloId: 'clo1', cloCode: 'CLO1', ownWeight: 0.5, totalWeight: 0.5, status: 'UNDER' }],
    }));
    component.reloadSectionTotals();
    fixture.detectChanges();
    expect(component.sectionTotalsError()).toBe(false);
    expect(component.sectionCloWeightTotalsByClo().get('clo1')?.totalWeight).toBe(0.5);
  });

  it('ADR 0028: gợi ý trọng số chỉ vào form khi bấm Áp dụng, vẫn sửa lại được và không tự gọi API lưu', async () => {
    await setup([SystemConstant.ROLE.LECTURER], make('DRAFT'));
    const suggestions = [
      { cloId: 'clo1', cloCode: 'CLO1', otherWeight: 0.4, suggestedWeight: 0.6 },
      { cloId: 'clo2', cloCode: 'CLO2', otherWeight: 1, suggestedWeight: null },
    ];
    assessmentSvc.getCoverage.mockReturnValue(of({ ...defaultCoverage, cloWeightSuggestions: suggestions }));
    component.load();
    fixture.detectChanges();

    const weightOf = (cloId: string) => component.cloWeights().find(c => c.cloId === cloId)?.weight;
    const root = fixture.nativeElement as HTMLElement;
    expect(weightOf('clo1')).toBe(0.5);
    expect(component.cloWeightsDirty()).toBe(false);
    expect(root.textContent).toContain('Không có gợi ý: các bài khác đã dùng 100%');

    root.querySelector<HTMLButtonElement>('app-clo-weight-suggestion button')?.click();
    fixture.detectChanges();
    expect(weightOf('clo1')).toBe(0.6);
    expect(component.cloWeightsDirty()).toBe(true);
    expect(assessmentSvc.updateAssessment).not.toHaveBeenCalled();
    expect(root.querySelector<HTMLInputElement>('input[aria-label="Trọng số bài này cho CLO1"]')?.value).toBe('0.6');

    component.updateCloWeight('clo1', 0.3);
    expect(weightOf('clo1')).toBe(0.3);
  });

  it('ADR 0028: lưu trọng số xong tải lại tổng và gợi ý theo dữ liệu mới; bài đã khóa không hiện gợi ý', async () => {
    await setup([SystemConstant.ROLE.LECTURER], make('DRAFT'));
    assessmentSvc.updateAssessment.mockReturnValue(of(make('DRAFT')));
    expect(assessmentSvc.getCoverage).toHaveBeenCalledTimes(1);
    component.saveInfo();
    expect(assessmentSvc.getCoverage).toHaveBeenCalledTimes(2);

    component.cloWeightSuggestions.set([{ cloId: 'clo1', otherWeight: 0.4, suggestedWeight: 0.6 }]);
    component.assessment.set(make('LOCKED'));
    fixture.detectChanges();
    expect((fixture.nativeElement as HTMLElement).querySelector('app-clo-weight-suggestion')).toBeNull();
  });

  it('updateCloWeight chuẩn hóa NaN hoặc số âm về 0', async () => {
    await setup([SystemConstant.ROLE.LECTURER], make('DRAFT'));
    component.updateCloWeight('clo1', Number.NaN);
    expect(component.cloWeights().find(c => c.cloId === 'clo1')?.weight).toBe(0);
    component.updateCloWeight('clo1', -0.2);
    expect(component.cloWeights().find(c => c.cloId === 'clo1')?.weight).toBe(0);
  });

  it('ADMIN và LECTURER thấy nút Import điểm và khóa/mở khóa; DEAN / VICE_DEAN chỉ sửa cấu trúc chứ không khóa hoặc import điểm', async () => {
    await setup([SystemConstant.ROLE.ADMIN], make('LOCKED'));
    expect(component.canWrite()).toBe(true);
    expect(component.canLockUnlock()).toBe(true);
    expect(component.canImportScores()).toBe(true);
    expect((fixture.nativeElement as HTMLElement).textContent ?? '').toContain('Import điểm');

    component.roles.set([SystemConstant.ROLE.DEAN]);
    fixture.detectChanges();
    expect(component.canLockUnlock()).toBe(false);
    expect(component.canImportScores()).toBe(false);
    expect((fixture.nativeElement as HTMLElement).textContent ?? '').not.toContain('Import điểm');

    component.roles.set([SystemConstant.ROLE.LECTURER]);
    fixture.detectChanges();
    expect(component.canWrite()).toBe(true);
    expect(component.canLockUnlock()).toBe(true);
    expect(component.canImportScores()).toBe(true);
    expect((fixture.nativeElement as HTMLElement).textContent ?? '').toContain('Import điểm');
  });

  it('DEAN/VICE_DEAN kiêm LECTURER được khóa/import trên lớp mình dạy (kể cả liên Khoa) nhưng bị chặn trên lớp GV khác hoặc khi đã gỡ LECTURER', async () => {
    await setup([SystemConstant.ROLE.DEAN, SystemConstant.ROLE.LECTURER], make('LOCKED'));
    component.currentUserId.set('u_dean');

    // Lớp của chính mình (cùng Khoa)
    component.section.set({
      id: 'sec1', code: 'TEST101-01', courseId: 'c1', syllabusId: 'syl1', termId: 't1',
      lecturerIds: ['u_dean'], status: 'OPEN',
    });
    expect(component.canWrite()).toBe(true);
    expect(component.canLockUnlock()).toBe(true);
    expect(component.canImportScores()).toBe(true);

    // Lớp liên Khoa do mình trực tiếp giảng dạy
    component.course.set({ id: 'c_other', code: 'OTH101', name: 'Môn khoa khác', facultyId: 'fac_other' });
    expect(component.canWrite()).toBe(true);
    expect(component.canLockUnlock()).toBe(true);

    // Lớp của giảng viên khác
    component.section.set({
      id: 'sec1', code: 'TEST101-01', courseId: 'c1', syllabusId: 'syl1', termId: 't1',
      lecturerIds: ['u_other'], status: 'OPEN',
    });
    expect(component.canLockUnlock()).toBe(false);
    expect(component.canImportScores()).toBe(false);

    // Đã gỡ role LECTURER dù còn ID trong lớp cũ -> không được lock/import
    component.roles.set([SystemConstant.ROLE.VICE_DEAN]);
    component.section.set({
      id: 'sec1', code: 'TEST101-01', courseId: 'c1', syllabusId: 'syl1', termId: 't1',
      lecturerIds: ['u_dean'], status: 'OPEN',
    });
    expect(component.canLockUnlock()).toBe(false);
    expect(component.canImportScores()).toBe(false);
  });

  it('ADR0020(4): chi tiết hiển thị cảnh báo từ chapterCoverage backend (covered=false) khi không có chương được chọn lại', async () => {
    const backfilled = make('DRAFT', {
      chapterIds: ['ch1'],
      chapterCoverage: {
        chapters: [{ id: 'ch1', code: 'CH1', title: 'Chương 1', cloIds: ['clo1'], cloCodes: ['CLO1'] }],
        requiredCloIds: ['clo1'],
        requiredCloCodes: ['CLO1'],
        coveredCloIds: [],
        coveredCloCodes: [],
        missingCloIds: ['clo1'],
        missingCloCodes: ['CLO1'],
        covered: false,
        warnings: ['Bài đánh giá gắn với chương [CH1] nhưng chưa bao phủ các CLO: CLO1.'],
      },
    });
    await setup([SystemConstant.ROLE.LECTURER], backfilled);
    const text = (fixture.nativeElement as HTMLElement).textContent ?? '';
    expect(text).toContain('Cảnh báo bao phủ CLO theo chương');
    expect(text).toContain('Bài đánh giá gắn với chương [CH1] nhưng chưa bao phủ các CLO: CLO1.');
  });

  it('ADR 0024: hiển thị tóm tắt attainmentSummary.byClo ngay trên trang chi tiết bài kiểm tra', async () => {
    const scored = make('SCORE_ENTERED', {
      attainmentSummary: {
        calculatedAt: '2026-12-16T06:00:00Z',
        enrolledCount: 40,
        byClo: [
          {
            cloId: 'clo1',
            cloCode: 'CLO1',
            passed: 30,
            failed: 8,
            insufficientData: 2,
            mean: 0.725,
            passRate: 0.789,
            passThreshold: 0.5,
            dataCompleteness: 0.95,
          },
        ],
      },
    });
    await setup([SystemConstant.ROLE.LECTURER], scored);
    const text = (fixture.nativeElement as HTMLElement).textContent ?? '';
    expect(text).toContain('Mức đạt CLO của bài kiểm tra');
    expect(text).toContain('CLO1');
    expect(text).toContain('Đạt 30');
    expect(text).toContain('Chưa đạt 8');
    expect(text).toContain('Thiếu DL 2');
    expect(text).toContain('78.9% đạt');
    expect(text).toContain('72.5%');
  });
});
