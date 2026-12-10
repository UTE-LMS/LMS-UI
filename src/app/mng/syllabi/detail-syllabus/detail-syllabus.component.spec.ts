import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ActivatedRoute, provideRouter } from '@angular/router';
import { SystemConstant } from '@constants/system.constant';
import { IClo, ICloPiLink } from '@models/course/clo.model';
import { ICourse } from '@models/course/course.model';
import { ISyllabus, ISyllabusDetailResponse } from '@models/course/syllabus.model';
import { IPi, IPlo } from '@models/program/plo-pi.model';
import { IProgramVersion } from '@models/program/program-version.model';
import { AuthService } from '@services/auth/auth.service';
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

  let detailResponse: ISyllabusDetailResponse;

  const syllabusSvc = {
    getSyllabusDetail: vi.fn(() => of(detailResponse)),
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
  };

  const courseSvc = {
    getCourseById: vi.fn(() => of(mockCourse)),
  };

  // DỮ LIỆU THỬ NGHIỆM: nội dung PI/PLO giả để kiểm tra hiển thị từ payload gộp.
  const mockPvs: IProgramVersion[] = [
    { id: 'pv1', programId: 'p1', programCode: 'CNTT-K24', version: '2024-v1', status: 'ACTIVE' },
    { id: 'pv2', programId: 'p1', programCode: 'CNTT-K24', version: '2025-v2', status: 'ACTIVE' },
  ];

  const mockPis: IPi[] = [
    {
      id: 'pi1', programVersionId: 'pv1', ploId: 'plo1', ploCode: 'PLO1', code: 'PI1.1',
      contentOriginal: 'Nội dung PI1.1 thử nghiệm', contentShort: 'Tóm tắt PI1.1',
    },
    {
      id: 'pi2', programVersionId: 'pv2', ploId: 'plo2', ploCode: 'PLO2', code: 'PI2.3',
      contentOriginal: '', contentShort: 'Tóm tắt PI2.3',
    },
  ];

  const mockPlos: IPlo[] = [
    { id: 'plo1', programVersionId: 'pv1', code: 'PLO1', contentOriginal: 'Nội dung PLO1 thử nghiệm' },
    { id: 'plo2', programVersionId: 'pv2', code: 'PLO2', contentOriginal: 'Nội dung PLO2 thử nghiệm' },
  ];

  const mockLinks: ICloPiLink[] = [
    { id: 'l1', programVersionId: 'pv1', syllabusId, cloId: 'clo_1', piId: 'pi1', piCode: 'PI1.1', weight: 0.5 },
    { id: 'l2', programVersionId: 'pv2', syllabusId, cloId: 'clo_1', piId: 'pi2', piCode: 'PI2.3', weight: 0.5 },
  ];

  function buildDetail(links: ICloPiLink[] = mockLinks): ISyllabusDetailResponse {
    return {
      syllabus: mockActiveSyllabus,
      clos: mockClos,
      chapters: [
        {
          id: 'ch_2', syllabusId, code: 'CH2', title: 'Chương 2: Kế thừa', cloIds: ['clo_2'],
          clos: [{ id: 'clo_2', code: 'CLO2', contentOriginal: 'Phân tích thiết kế lớp', bloomLevel: 4 }],
        },
        {
          id: 'ch_1', syllabusId, code: 'CH1', title: 'Chương 1: Tổng quan', cloIds: ['clo_1'],
          clos: [{ id: 'clo_1', code: 'CLO1', contentOriginal: 'Áp dụng đóng gói và kế thừa', bloomLevel: 3 }],
        },
      ],
      programVersions: links.length === 0 ? [] : [
        {
          programVersion: mockPvs[0],
          pis: links.filter(l => l.programVersionId === 'pv1').map(l => mockPis.find(p => p.id === l.piId)!),
          plos: mockPlos.filter(p => p.programVersionId === 'pv1'),
          cloPiLinks: links.filter(l => l.programVersionId === 'pv1'),
        },
        {
          programVersion: mockPvs[1],
          pis: links.filter(l => l.programVersionId === 'pv2').map(l => mockPis.find(p => p.id === l.piId)!),
          plos: mockPlos.filter(p => p.programVersionId === 'pv2'),
          cloPiLinks: links.filter(l => l.programVersionId === 'pv2'),
        },
      ],
    };
  }

  const termSvc = {
    getTerms: vi.fn(() => of({ content: [], page: 0, size: 20, totalElements: 0, totalPages: 0, last: true })),
    getTermById: vi.fn(),
  };

  const authSvc = {
    getRoles: vi.fn<() => string[]>(() => [SystemConstant.ROLE.DEAN]),
    getFacultyId: vi.fn<() => string | undefined>(() => 'fac_cntt_01'),
    getUserId: vi.fn<() => string | undefined>(() => 'u_lec_1'),
  };

  const alertSvc = {
    success: vi.fn(),
    error: vi.fn(),
  };

  let confirmSpy: ReturnType<typeof vi.spyOn>;

  beforeEach(async () => {
    vi.clearAllMocks();
    detailResponse = buildDetail();
    syllabusSvc.getSyllabusDetail.mockReturnValue(of(detailResponse));
    authSvc.getRoles.mockReturnValue([SystemConstant.ROLE.DEAN]);
    authSvc.getUserId.mockReturnValue('u_lec_1');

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

  it('hiển thị học phần, học kỳ hiệu lực và piCode trực tiếp từ DTO mà không gọi getTerms / getTermById (ADMIN không gọi getCourseById)', () => {
    expect(courseSvc.getCourseById).toHaveBeenCalledWith(courseId);
    expect(termSvc.getTerms).not.toHaveBeenCalled();
    expect(termSvc.getTermById).not.toHaveBeenCalled();

    courseSvc.getCourseById.mockClear();
    syllabusSvc.getSyllabusDetail.mockClear();
    component.userRoles.set([SystemConstant.ROLE.ADMIN]);
    component.loadSyllabusData();
    fixture.detectChanges();

    expect(courseSvc.getCourseById).not.toHaveBeenCalled();
    expect(syllabusSvc.getSyllabusDetail).toHaveBeenCalledTimes(1);
    expect(syllabusSvc.getSyllabusDetail).toHaveBeenCalledWith(syllabusId);
    const text = (fixture.nativeElement as HTMLElement).textContent ?? '';
    expect(text).toContain('OOPR230279');
    expect(text).toContain('Lập trình hướng đối tượng');
    expect(text).toContain('HK1-2526');
    expect(text).toContain('PI1.1:');
    expect(text).toContain('PI2.3:');
    expect(text).not.toContain('Import liên kết CLO-PI');

    syllabusSvc.getSyllabusDetail.mockClear();
    component.onProgramVersionFilterChange('pv1');
    expect(syllabusSvc.getSyllabusDetail).not.toHaveBeenCalled();
    expect(component.cloPiLinks().map(l => l.id)).toEqual(['l1']);
  });

  it('ADMIN và DEAN / VICE_DEAN cùng Khoa được phép Khóa đề cương (canLockSyllabus = true)', () => {
    expect(component.canLockSyllabus()).toBe(true);

    component.userRoles.set([SystemConstant.ROLE.ADMIN]);
    fixture.detectChanges();
    expect(component.canLockSyllabus()).toBe(true);
  });

  it('LECTURER không được khóa đề cương (canLockSyllabus = false), kể cả khi được phân công soạn đề cương', () => {
    component.userRoles.set([SystemConstant.ROLE.LECTURER]);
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

  it('một request getSyllabusDetail cho nhiều PV: PI hiện ploCode/link hiện piCode từ cùng payload, đổi filter không gọi lại API', () => {
    syllabusSvc.getSyllabusDetail.mockClear();
    component.loadSyllabusData();
    fixture.detectChanges();

    expect(syllabusSvc.getSyllabusDetail).toHaveBeenCalledTimes(1);
    expect(component.availableProgramVersions().map(o => o.id)).toEqual(['pv1', 'pv2']);
    expect(component.availableProgramVersions()[0].label).toContain('CNTT-K24');

    const text = (fixture.nativeElement as HTMLElement).textContent ?? '';
    // PI1.1 có nội dung nguyên văn; PI2.3 rỗng nguyên văn nên rơi xuống bản tóm tắt.
    expect(text).toContain('Nội dung PI1.1 thử nghiệm');
    expect(text).toContain('Tóm tắt PI2.3');
    // PLO cha: mã lấy từ ploCode trên PI, nội dung tra từ plos cùng block.
    expect(text).toContain('PLO1');
    expect(text).toContain('Nội dung PLO1 thử nghiệm');
    expect(text).toContain('PLO2');
    expect(text).toContain('Nội dung PLO2 thử nghiệm');

    syllabusSvc.getSyllabusDetail.mockClear();
    component.onProgramVersionFilterChange('pv1');
    fixture.detectChanges();
    expect(syllabusSvc.getSyllabusDetail).not.toHaveBeenCalled();
    expect(component.cloPiLinks().map(l => l.id)).toEqual(['l1']);
    expect(component.getPloCodeForLink(mockLinks[0])).toBe('PLO1');
  });

  it('links rỗng → programVersions rỗng không lỗi runtime', () => {
    syllabusSvc.getSyllabusDetail.mockReturnValue(of(buildDetail([])));
    component.loadSyllabusData();
    fixture.detectChanges();
    expect(component.availableProgramVersions()).toEqual([]);
    expect(component.cloPiLinks()).toEqual([]);
    expect(component.sortedClos().length).toBe(2);
  });

  it('backend cũ thiếu field mới (ploCode undefined, programVersion null): suy pvId từ link, hiển thị không lỗi', () => {
    const legacy = buildDetail();
    const legacyPis = legacy.programVersions[0].pis.map(pi => ({ ...pi, ploCode: undefined }));
    syllabusSvc.getSyllabusDetail.mockReturnValue(of({
      ...legacy,
      programVersions: [{ programVersion: null, pis: legacyPis, plos: legacy.programVersions[0].plos, cloPiLinks: legacy.programVersions[0].cloPiLinks }],
    }));
    component.loadSyllabusData();
    fixture.detectChanges();
    expect(component.availableProgramVersions().map(o => o.id)).toEqual(['pv1']);
    expect(component.getPloCodeForLink(mockLinks[0])).toBe('PLO1');
  });

  it('F04: có liên kết sang khung bài đánh giá của đề cương (mở được ở mọi trạng thái đề cương)', () => {
    const link = (fixture.nativeElement as HTMLElement).querySelector('a[href$="/mng/assessments/syllabi/' + syllabusId + '"]');
    expect(link).not.toBeNull();
    expect(link?.textContent).toContain('Khung bài đánh giá');
  });

  it('sắp xếp danh sách chương theo code ASC, hiển thị CLO được gán, gỡ bỏ nút Import chương rời và hiện hướng dẫn Import lại đề cương', () => {
    expect(component.sortedChapters().map(c => c.code)).toEqual(['CH1', 'CH2']);
    const compiled = fixture.nativeElement as HTMLElement;
    const text = compiled.textContent ?? '';
    expect(text).toContain('CH1');
    expect(text).toContain('CH2');
    expect(text).toContain('CLO1');
    expect(text).toContain('CLO2');
    expect(text).toContain('Import lại đề cương');
    expect(text).not.toContain('Import chương');
    expect(text).not.toContain('Tải mẫu chương');
    expect(text).not.toContain('Thêm chương');
    expect(text).not.toContain('Thao tác');
  });
});
