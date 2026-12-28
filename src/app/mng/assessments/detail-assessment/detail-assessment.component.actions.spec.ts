import { HttpErrorResponse } from '@angular/common/http';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { SystemConstant } from '@constants/system.constant';
import { UrlConstant } from '@constants/url.constant';
import { AssessmentStatus, IAssessment, IAssessmentItem } from '@models/assessment/assessment.model';
import { ISyllabusChapter } from '@models/course/syllabus.model';
import { AssessmentService } from '@services/assessment/assessment.service';
import { AuthService } from '@services/auth/auth.service';
import { CloService } from '@services/course/clo.service';
import { CourseService } from '@services/course/course.service';
import { SectionService } from '@services/course/section.service';
import { SyllabusService } from '@services/course/syllabus.service';
import { ModalOptions, NzModalService } from 'ng-zorro-antd/modal';
import { ToastrService } from 'ngx-toastr';
import { of, throwError } from 'rxjs';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { DetailAssessmentComponent } from './detail-assessment.component';

// DỮ LIỆU THỬ NGHIỆM
const item = (code: string, cloId: string): IAssessmentItem => ({
  id: `id-${code}`, code, bloomLevel: 3, outcomeMappings: [{ cloId, maxScore: 5 }],
});
const make = (status: AssessmentStatus = 'DRAFT', extra: Partial<IAssessment> = {}): IAssessment => ({
  id: 'a1', syllabusId: 'syl1', sectionId: 'sec1', code: 'CK', name: 'Cuối kỳ', scope: 'SECTION', status,
  locked: status !== 'DRAFT', cloWeights: [{ cloId: 'clo1', weight: 0.5 }], items: [item('C1', 'clo1')], ...extra,
});
const template = make('DRAFT', { scope: 'SYLLABUS_TEMPLATE', sectionId: undefined });
const chapters: ISyllabusChapter[] = [
  { id: 'ch1', syllabusId: 'syl1', code: 'CH1', title: 'Chương 1', cloIds: ['clo1'], clos: [{ id: 'clo1', code: 'CLO1' }] },
  { id: 'ch2', syllabusId: 'syl1', code: 'CH2', title: 'Chương 2', cloIds: ['clo2', 'clo3'], clos: [{ id: 'clo2', code: 'CLO2' }] },
];
const conflict = new HttpErrorResponse({
  status: 409, error: { status: 409, code: 'CONFLICT', message: 'Bài đánh giá đã được người khác cập nhật.' },
});

describe('DetailAssessmentComponent: thao tác, lỗi và quyền (F04 US-15, US-16)', () => {
  let fixture: ComponentFixture<DetailAssessmentComponent>;
  let component: DetailAssessmentComponent;
  let svc: Record<
    'getAssessment' | 'getCoverage' | 'updateAssessment' | 'replaceItems' | 'lock' | 'unlock' | 'deleteAssessment'
    | 'getSectionAssessmentAttainment',
    ReturnType<typeof vi.fn>
  >;
  let alert: Record<'success' | 'error' | 'warning', ReturnType<typeof vi.fn>>;
  let modal: { confirm: ReturnType<typeof vi.fn>; };
  let navigateByUrl: ReturnType<typeof vi.spyOn>;

  async function setup(
    options: {
      roles?: string[]; assessment?: IAssessment; userFaculty?: string; courseFaculty?: string; assignedLecturerIds?: string[];
    } = {},
  ): Promise<void> {
    svc = {
      getAssessment: vi.fn(() => of(options.assessment ?? make())),
      getCoverage: vi.fn(() => of({ totalItemsSum: 5, byClo: [], byBloom: [], sectionCloWeightTotals: [] })),
      updateAssessment: vi.fn(() => throwError(() => conflict)),
      replaceItems: vi.fn(() => throwError(() => conflict)),
      lock: vi.fn(() => throwError(() => conflict)),
      unlock: vi.fn(() => throwError(() => conflict)),
      deleteAssessment: vi.fn(() => of(undefined)),
      getSectionAssessmentAttainment: vi.fn(() => of({ attainmentSummary: null, studentResults: { content: [] } })),
    };
    alert = { success: vi.fn(), error: vi.fn(), warning: vi.fn() };
    // Người dùng bấm đồng ý trong hộp xác nhận
    modal = {
      confirm: vi.fn((cfg: ModalOptions) => {
        (cfg.nzOnOk as (() => void) | undefined)?.();
      }),
    };
    const course = {
      id: 'c1', code: 'TEST101', name: 'Học phần thử', facultyId: options.courseFaculty ?? 'f1',
      assignedLecturerIds: options.assignedLecturerIds ?? [],
    };
    await TestBed.configureTestingModule({
      imports: [DetailAssessmentComponent],
      providers: [
        provideRouter([]),
        { provide: AssessmentService, useValue: svc },
        { provide: CloService, useValue: { getClosBySyllabus: () => of([{ id: 'clo3', syllabusId: 'syl1', courseId: 'c1', code: 'CLO3', bloomLevel: 2 }]) } },
        {
          provide: SectionService,
          useValue: {
            getSection: () => of({ id: 'sec1', code: 'TEST101-01', courseId: 'c1', syllabusId: 'syl1', termId: 't1', lecturerIds: ['gv1'], status: 'OPEN' }),
          },
        },
        { provide: SyllabusService, useValue: { getChapters: () => of(chapters), getSyllabusById: () => of({ id: 'syl1', courseId: 'c1' }) } },
        { provide: CourseService, useValue: { getCourseById: () => of(course) } },
        {
          provide: AuthService,
          useValue: {
            getRoles: () => options.roles ?? [SystemConstant.ROLE.LECTURER],
            getUserId: () => 'gv1',
            getFacultyId: () => options.userFaculty ?? 'f1',
          },
        },
        { provide: ToastrService, useValue: alert },
      ],
    })
      .overrideProvider(NzModalService, { useValue: modal })
      .compileComponents();
    navigateByUrl = vi.spyOn(TestBed.inject(Router), 'navigateByUrl').mockResolvedValue(true);
    fixture = TestBed.createComponent(DetailAssessmentComponent);
    component = fixture.componentInstance;
    fixture.componentRef.setInput('id', 'a1');
    fixture.detectChanges();
  }

  describe('409 khi ghi dữ liệu', () => {
    beforeEach(async () => {
      await setup();
    });

    it('lưu câu hỏi: hiện xung đột ở thanh dưới, giữ nguyên câu hỏi chưa lưu và cho lưu lại', () => {
      component.onItemSaved(item('C2', 'clo1'));
      component.saveItems();
      expect(component.isConflict()).toBe(true);
      expect(component.dock()).toEqual({ tone: 'error', message: 'Bài đánh giá đã được người khác cập nhật.' });
      expect(component.items().map(i => i.code)).toEqual(['C1', 'C2']);
      expect(component.itemsDirty()).toBe(true);
      expect(component.isSavingItems()).toBe(false);
      expect(alert.success).not.toHaveBeenCalled();
    });

    it('lưu thông tin chung: giữ giá trị đã gõ', () => {
      component.infoForm.controls.name.setValue('Tên mới');
      component.saveInfo();
      expect(component.isConflict()).toBe(true);
      expect(component.infoForm.controls.name.value).toBe('Tên mới');
      expect(component.isSavingInfo()).toBe(false);
    });

    it('khóa ma trận: bài vẫn ở Bản nháp, không báo thành công', () => {
      component.lockAssessment();
      expect(svc.lock).toHaveBeenCalledWith('a1');
      expect(component.assessment()?.status).toBe('DRAFT');
      expect(component.isLocking()).toBe(false);
      expect(component.isConflict()).toBe(true);
      expect(alert.success).not.toHaveBeenCalled();
    });
  });

  it('lưu nhưng chưa bao phủ đủ CLO của chương: báo cảnh báo nêu CLO thiếu, không báo thành công trơn', async () => {
    await setup();
    svc.replaceItems.mockReturnValue(of(make('DRAFT', {
      chapterCoverage: { covered: false, missingCloCodes: ['CLO2'], warnings: [] } as unknown as IAssessment['chapterCoverage'],
    })));
    component.onItemSaved(item('C2', 'clo1'));
    component.saveItems();
    expect(alert.warning).toHaveBeenCalledWith(expect.stringContaining('chưa bao phủ CLO2'));
    expect(alert.success).not.toHaveBeenCalled();
    expect(component.itemsDirty()).toBe(false);
  });

  it('còn thay đổi chưa lưu: không cho khóa, và rời trang phải hỏi lại', async () => {
    await setup();
    expect(component.canDeactivate()).toBe(true);

    const confirmSpy = vi.spyOn(window, 'confirm').mockReturnValue(false);
    component.onItemSaved(item('C2', 'clo1'));
    component.lockAssessment();
    expect(modal.confirm).not.toHaveBeenCalled();
    expect(svc.lock).not.toHaveBeenCalled();
    expect(alert.warning).toHaveBeenCalledTimes(1);
    expect(component.canDeactivate()).toBe(false);
    expect(confirmSpy).toHaveBeenCalledTimes(1);
    confirmSpy.mockRestore();
  });

  it('sửa câu hỏi thay đúng vị trí; câu gắn CLO mới thì thêm dòng trọng số cho CLO đó đúng một lần', async () => {
    await setup();
    component.openEditItemModal(0);
    expect(component.editingItem()?.code).toBe('C1');
    component.onItemSaved(item('C1b', 'clo2'));
    expect(component.items().map(i => i.code)).toEqual(['C1b']);
    expect(component.cloWeights().map(c => c.cloId)).toEqual(['clo1', 'clo2']);

    component.openCreateItemModal();
    expect(component.editingItem()).toBeNull();
    component.onItemSaved(item('C2', 'clo2'));
    expect(component.items().map(i => i.code)).toEqual(['C1b', 'C2']);
    expect(component.cloWeights().map(c => c.cloId)).toEqual(['clo1', 'clo2']);
    expect(component.cloWeightsDirty()).toBe(true);
  });

  it('chọn chương: xem trước nêu đúng CLO còn thiếu và cập nhật khi thêm câu hỏi phủ CLO đó', async () => {
    await setup();
    expect(component.chapterCoveragePreview()).toBeNull();
    component.infoForm.controls.chapterIds.setValue(['ch1', 'ch2']);
    expect(component.chapterCoveragePreview()).toMatchObject({
      requiredCloCodes: ['CLO1', 'CLO2', 'CLO3'],
      coveredCloCodes: ['CLO1'],
      missingCloCodes: ['CLO2', 'CLO3'],
      covered: false,
      warnings: ['Bài đánh giá gắn với chương [CH1, CH2] nhưng chưa bao phủ các CLO: CLO2, CLO3.'],
    });

    component.onItemSaved(item('C2', 'clo2'));
    component.onItemSaved(item('C3', 'clo3'));
    expect(component.chapterCoveragePreview()).toMatchObject({ missingCloCodes: [], covered: true, warnings: [] });
  });

  describe('xóa bài', () => {
    it('bài của lớp: xác nhận, xóa rồi về danh sách của lớp', async () => {
      await setup();
      component.deleteAssessment();
      expect(svc.deleteAssessment).toHaveBeenCalledWith('a1');
      expect(navigateByUrl).toHaveBeenCalledWith(UrlConstant.ROUTE.MANAGEMENT.ASSESSMENTS_OF_SECTION('sec1'));
    });

    it('khung theo đề cương: về danh sách khung của đề cương', async () => {
      await setup({ roles: [SystemConstant.ROLE.ADMIN], assessment: template });
      component.deleteAssessment();
      expect(navigateByUrl).toHaveBeenCalledWith(UrlConstant.ROUTE.MANAGEMENT.ASSESSMENT_TEMPLATES('syl1'));
    });

    it('xóa lỗi: ở lại trang và hiện lỗi', async () => {
      await setup();
      svc.deleteAssessment.mockReturnValue(throwError(() => conflict));
      component.deleteAssessment();
      expect(component.isConflict()).toBe(true);
      expect(navigateByUrl).not.toHaveBeenCalled();
      expect(alert.success).not.toHaveBeenCalled();
    });

    it.each(['LOCKED', 'SCORE_ENTERED'] as const)('bài %s không xóa được', async status => {
      await setup({ assessment: make(status) });
      component.deleteAssessment();
      expect(modal.confirm).not.toHaveBeenCalled();
      expect(svc.deleteAssessment).not.toHaveBeenCalled();
    });
  });

  describe('quyền trên khung theo đề cương (US-02)', () => {
    it.each([
      ['DEAN cùng khoa', { roles: [SystemConstant.ROLE.DEAN], courseFaculty: 'f1' }, true],
      ['DEAN khác khoa', { roles: [SystemConstant.ROLE.DEAN], courseFaculty: 'f2' }, false],
      ['LECTURER được phân công soạn đề cương', { assignedLecturerIds: ['gv1'] }, true],
      ['LECTURER không được phân công', { assignedLecturerIds: ['gv2'] }, false],
      ['không có vai trò phù hợp', { roles: [] }, false],
    ])('%s', async (_label, options, allowed) => {
      await setup({ ...options, assessment: template });
      expect(component.canWrite()).toBe(allowed);
      expect(component.editable()).toBe(allowed);
      expect(component.infoForm.enabled).toBe(allowed);
      // Khung không có điểm nên không ai được khóa ma trận hay nhập điểm từ đây
      expect(component.canImportScores()).toBe(false);
      const labels = [...(fixture.nativeElement as HTMLElement).querySelectorAll('button')].map(b => b.textContent?.trim());
      expect(labels.includes('Xóa bài')).toBe(allowed);
    });
  });

  it('không tải được bài: hiện lỗi và Thử lại nạp lại được', async () => {
    await setup();
    svc.getAssessment.mockReturnValueOnce(throwError(() => new HttpErrorResponse({ status: 503 })));
    component.load();
    expect(component.loadError()?.retryable).toBe(true);
    expect(component.isLoading()).toBe(false);
    component.load();
    expect(component.loadError()).toBeNull();
  });
});
