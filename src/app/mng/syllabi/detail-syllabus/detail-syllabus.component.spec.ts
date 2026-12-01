import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ActivatedRoute, provideRouter } from '@angular/router';
import { SystemConstant } from '@constants/system.constant';
import { IClo, ICloPiLink } from '@models/course/clo.model';
import { ICourse } from '@models/course/course.model';
import { ISyllabus } from '@models/course/syllabus.model';
import { AuthService } from '@services/auth/auth.service';
import { CloService } from '@services/course/clo.service';
import { CourseService } from '@services/course/course.service';
import { SyllabusService } from '@services/course/syllabus.service';
import { TermService } from '@services/course/term.service';
import { NzModalService } from 'ng-zorro-antd/modal';
import { ToastrService } from 'ngx-toastr';
import { of } from 'rxjs';
import { DetailSyllabusComponent } from './detail-syllabus.component';

describe('DetailSyllabusComponent (F03 US-10, US-11, TD-27, ADR 0010)', () => {
  let fixture: ComponentFixture<DetailSyllabusComponent>;
  let component: DetailSyllabusComponent;

  const courseId = '671dcba5f123456789abcde1';
  const syllabusId = '671dcba5f123456789abcde2';

  const mockCourse: ICourse = {
    id: courseId,
    code: 'OOPR230279',
    name: 'Lập trình hướng đối tượng',
    credits: 3,
  };

  const mockActiveSyllabus: ISyllabus = {
    id: syllabusId,
    courseId,
    courseCode: 'OOPR230279',
    courseName: 'Lập trình hướng đối tượng',
    version: '2026-v1',
    status: 'CONFIRMED',
    effectiveFromTermId: 'term-1',
    effectiveFromTermCode: 'HK1-2526',
    effectiveToTermId: null,
    effectiveToTermCode: null,
  };

  const mockClos: IClo[] = [
    {
      id: 'clo_2',
      syllabusId,
      courseId,
      code: 'CLO2',
      bloomLevel: 4,
      contentOriginal: 'Phân tích thiết kế lớp',
      measurement: null,
    },
    {
      id: 'clo_1',
      syllabusId,
      courseId,
      code: 'CLO1',
      bloomLevel: 3,
      contentOriginal: 'Áp dụng đóng gói và kế thừa',
      measurement: null,
    },
  ];

  const syllabusSvc = {
    getSyllabusById: vi.fn(() => of(mockActiveSyllabus)),
    lockSyllabus: vi.fn(
      (id: string) => of({ ...mockActiveSyllabus, id, status: 'ARCHIVED' as const }),
    ),
    getChapters: vi.fn(() => of([
      {
        id: 'ch_2',
        syllabusId,
        code: 'CH2',
        title: 'Chương 2: Kế thừa',
        cloIds: ['clo_2'],
        clos: [{ id: 'clo_2', code: 'CLO2', contentOriginal: 'Phân tích thiết kế lớp', bloomLevel: 4 }],
      },
      {
        id: 'ch_1',
        syllabusId,
        code: 'CH1',
        title: 'Chương 1: Tổng quan',
        cloIds: ['clo_1'],
        clos: [{ id: 'clo_1', code: 'CLO1', contentOriginal: 'Áp dụng đóng gói và kế thừa', bloomLevel: 3 }],
      },
    ])),
    downloadChaptersImportTemplate: vi.fn(() => of(new Blob(['code,title,description,cloCodes\n']))),
    importChapters: vi.fn(() => of({
      syllabusId,
      totalRows: 1,
      importedCount: 1,
      updatedCount: 0,
      warnings: [],
      chapters: [],
    })),
    updateChapter: vi.fn(() => of({
      id: 'ch_1',
      syllabusId,
      code: 'CH1',
      title: 'Chương 1 cập nhật',
      cloIds: ['clo_1', 'clo_2'],
      clos: [],
    })),
    deleteChapter: vi.fn(() => of(undefined)),
  };

  const courseSvc = {
    getCourseById: vi.fn(() => of(mockCourse)),
  };

  const cloSvc = {
    getClosBySyllabus: vi.fn(() => of(mockClos)),
    getCloPiLinks: vi.fn(() => of([] as ICloPiLink[])),
    createClo: vi.fn(),
    updateClo: vi.fn(),
    deleteClo: vi.fn(() => of(undefined)),
  };

  const termSvc = {
    getTerms: vi.fn(() => of({ content: [], page: 0, size: 20, totalElements: 0, totalPages: 0, last: true })),
    getTermById: vi.fn(),
  };

  const authSvc = {
    getRoles: vi.fn<() => string[]>(() => [SystemConstant.ROLE.PROGRAM_MANAGER]),
    getFacultyId: vi.fn<() => string | undefined>(() => 'fac_cntt_01'),
  };

  const alertSvc = {
    success: vi.fn(),
    error: vi.fn(),
  };

  let confirmSpy: ReturnType<typeof vi.spyOn>;

  beforeEach(async () => {
    vi.clearAllMocks();
    syllabusSvc.getSyllabusById.mockReturnValue(of(mockActiveSyllabus));
    authSvc.getRoles.mockReturnValue([SystemConstant.ROLE.PROGRAM_MANAGER]);

    await TestBed.configureTestingModule({
      imports: [DetailSyllabusComponent],
      providers: [
        provideRouter([]),
        {
          provide: ActivatedRoute,
          useValue: {
            snapshot: {
              paramMap: {
                get: (k: string) => (k === 'syllabusId' ? syllabusId : null),
              },
            },
          },
        },
        { provide: SyllabusService, useValue: syllabusSvc },
        { provide: CourseService, useValue: courseSvc },
        { provide: CloService, useValue: cloSvc },
        { provide: TermService, useValue: termSvc },
        { provide: AuthService, useValue: authSvc },
        { provide: ToastrService, useValue: alertSvc },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(DetailSyllabusComponent);
    component = fixture.componentInstance;
    const realModal = fixture.debugElement.injector.get(NzModalService);
    confirmSpy = vi.spyOn(realModal, 'confirm').mockImplementation(((opts?: { nzOnOk?: () => unknown; }) => {
      opts?.nzOnOk?.();
      return {} as never;
    }) as never);
    fixture.detectChanges();
  });

  it('sắp xếp danh sách CLO theo thứ tự số học của mã (CLO1 trước CLO2)', () => {
    const sorted = component.sortedClos();
    expect(sorted.map(c => c.code)).toEqual(['CLO1', 'CLO2']);
  });

  it('hiển thị học phần, học kỳ hiệu lực và piCode trực tiếp từ DTO mà không gọi getCourseById / getTerms / getTermById', () => {
    expect(courseSvc.getCourseById).not.toHaveBeenCalled();
    expect(termSvc.getTerms).not.toHaveBeenCalled();
    expect(termSvc.getTermById).not.toHaveBeenCalled();

    cloSvc.getCloPiLinks.mockReturnValue(of([
      { id: 'l1', programVersionId: 'pv1', syllabusId, cloId: 'clo_1', piId: 'pi1', piCode: 'PI1.1', weight: 0.5 },
      { id: 'l2', programVersionId: 'pv2', syllabusId, cloId: 'clo_1', piId: 'pi2', piCode: 'PI2.3', weight: 0.5 },
    ]));
    component.loadSyllabusData();
    fixture.detectChanges();

    const text = (fixture.nativeElement as HTMLElement).textContent ?? '';
    expect(text).toContain('OOPR230279');
    expect(text).toContain('Lập trình hướng đối tượng');
    expect(text).toContain('HK1-2526');
    expect(text).toContain('PI1.1:');
    expect(text).toContain('PI2.3:');
  });

  it('PROGRAM_MANAGER trong scope được phép Khóa đề cương (canLockSyllabus = true)', () => {
    expect(component.canLockSyllabus()).toBe(true);
  });

  it('LECTURER, ADMIN và QA chỉ được xem (canLockSyllabus = false, QA strictly read-only)', () => {
    component.userRoles.set([SystemConstant.ROLE.LECTURER]);
    fixture.detectChanges();
    expect(component.canLockSyllabus()).toBe(false);

    component.userRoles.set([SystemConstant.ROLE.ADMIN]);
    fixture.detectChanges();
    expect(component.canLockSyllabus()).toBe(false);

    component.userRoles.set([SystemConstant.ROLE.QA]);
    fixture.detectChanges();
    expect(component.canLockSyllabus()).toBe(false);
    const compiled = fixture.nativeElement as HTMLElement;
    expect(compiled.textContent).not.toContain('Phê duyệt Đề cương');
    expect(compiled.textContent).not.toContain('Khóa đề cương');
  });

  it('confirmLockSyllabus mở modal xác nhận và gọi lockSyllabus chuyển sang ARCHIVED (TD-27)', () => {
    component.confirmLockSyllabus();
    fixture.detectChanges();

    expect(confirmSpy).toHaveBeenCalled();
    expect(syllabusSvc.lockSyllabus).toHaveBeenCalledWith(syllabusId);
    expect(component.syllabus()?.status).toBe('ARCHIVED');
    const compiled = fixture.nativeElement as HTMLElement;
    expect(compiled.textContent).toContain('Đề cương đã khóa lưu trữ');
    expect(compiled.textContent).not.toContain('TD-27');
  });

  it('F04: có liên kết sang khung bài đánh giá của đề cương (mở được ở mọi trạng thái đề cương)', () => {
    const link = (fixture.nativeElement as HTMLElement).querySelector('a[href$="/mng/assessments/syllabi/' + syllabusId + '"]');
    expect(link).not.toBeNull();
    expect(link?.textContent).toContain('Khung bài đánh giá');
  });

  it('sắp xếp danh sách chương theo code ASC và cho phép ADMIN hoặc PROGRAM_MANAGER trong scope import/sửa/xóa chương', () => {
    expect(component.sortedChapters().map(c => c.code)).toEqual(['CH1', 'CH2']);
    expect(component.canManageChapters()).toBe(true);
    const compiled = fixture.nativeElement as HTMLElement;
    expect(compiled.textContent).toContain('Import chương (CSV / Excel)');
    expect(compiled.textContent).not.toContain('Thêm chương');

    // Mở modal import chương và tải lại danh sách khi import xong
    component.openChapterImportModal();
    expect(component.isChapterImportModalVisible()).toBe(true);
    syllabusSvc.getChapters.mockClear();
    component.onChaptersImported();
    expect(syllabusSvc.getChapters).toHaveBeenCalledWith(syllabusId);

    // Sửa chương không gửi orderIndex
    const ch1 = component.sortedChapters()[0];
    component.openEditChapterModal(ch1);
    component.chapterTitle.set('Chương 1 cập nhật');
    component.chapterCloIds.set(['clo_1', 'clo_2']);
    component.saveChapter();

    expect(syllabusSvc.updateChapter).toHaveBeenCalledWith(syllabusId, 'ch_1', {
      code: 'CH1',
      title: 'Chương 1 cập nhật',
      description: undefined,
      cloIds: ['clo_1', 'clo_2'],
    });

    // Xóa chương
    component.confirmDeleteChapter(ch1);
    expect(syllabusSvc.deleteChapter).toHaveBeenCalledWith(syllabusId, 'ch_1');

    // ADMIN được quản lý chương khi đề cương chưa ARCHIVED
    component.userRoles.set([SystemConstant.ROLE.ADMIN]);
    fixture.detectChanges();
    expect(component.canManageChapters()).toBe(true);

    // LECTURER, QA và đề cương ARCHIVED bị khóa thao tác ghi chương
    component.userRoles.set([SystemConstant.ROLE.LECTURER]);
    expect(component.canManageChapters()).toBe(false);
    component.userRoles.set([SystemConstant.ROLE.QA]);
    expect(component.canManageChapters()).toBe(false);

    component.userRoles.set([SystemConstant.ROLE.PROGRAM_MANAGER]);
    component.syllabus.set({ ...mockActiveSyllabus, status: 'ARCHIVED' });
    fixture.detectChanges();
    expect(component.canManageChapters()).toBe(false);
  });
});
