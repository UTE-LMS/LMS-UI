import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ActivatedRoute, provideRouter } from '@angular/router';
import { SystemConstant } from '@constants/system.constant';
import {
  IPi,
  IPlo,
  IProgramCourse,
} from '@models/program/plo-pi.model';
import { IProgram } from '@models/program/program.model';
import { IProgramVersion } from '@models/program/program-version.model';
import { AuthService } from '@services/auth/auth.service';
import { PloPiService } from '@services/program/plo-pi.service';
import { ProgramVersionService } from '@services/program/program-version.service';
import { ProgramService } from '@services/program/program.service';
import { ToastrService } from 'ngx-toastr';
import { of } from 'rxjs';
import { DetailCurriculumVersionComponent } from './detail-curriculum-version.component';

describe('DetailCurriculumVersionComponent (F02 US-06, US-07, US-08 UI.pdf Trang 4)', () => {
  let fixture: ComponentFixture<DetailCurriculumVersionComponent>;
  let component: DetailCurriculumVersionComponent;

  const mockVersion: IProgramVersion = {
    id: '671dcba5f123456789abcdef',
    programId: '671dcba5f123456789abcde1',
    programCode: 'CNTT',
    programName: 'Công nghệ thông tin',
    facultyId: 'fac_cntt_01',
    facultyCode: 'FIT',
    facultyName: 'Khoa Công nghệ Thông tin',
    version: 'BM7A-2.7-Updated-2026',
    totalCredits: 132,
    durationYears: 4,
    ploCount: 2,
    piCount: 2,
    status: 'ACTIVE',
  };

  const mockProgram: IProgram = {
    id: '671dcba5f123456789abcde1',
    code: 'CNTT',
    name: 'Công nghệ thông tin',
    level: 'Đại học',
    degree: 'Kỹ sư',
    facultyId: 'fac_cntt_01',
  };

  // PLO sắp xếp mặc định theo code ASC: PLO1, PLO6
  const mockPlos: IPlo[] = [
    {
      id: 'plo_6',
      programVersionId: '671dcba5f123456789abcdef',
      code: 'PLO6',
      category: 'SPECIALIZED',
      capabilityLevelRaw: 4,
      passThreshold: 0.6,
      contentSummary: 'Làm việc nhóm',
    },
    {
      id: 'plo_1',
      programVersionId: '671dcba5f123456789abcdef',
      code: 'PLO1',
      category: 'GENERAL',
      capabilityLevelRaw: 3,
      passThreshold: 0.5,
      contentSummary: 'Kiến thức cơ bản',
    },
  ];

  const mockPis: IPi[] = [
    {
      id: 'pi_1_1',
      programVersionId: '671dcba5f123456789abcdef',
      ploId: 'plo_1',
      code: 'PI1.1',
      contentShort: 'Toán ứng dụng',
      capabilityLevelRaw: 3,
      weight: 0.4,
      passThreshold: 0.7,
      courseIds: ['course_1'],
      courses: [
        { id: 'course_1', code: 'OOPR230279', name: 'Lập trình hướng đối tượng' },
      ],
    },
    {
      id: 'pi_6_1',
      programVersionId: '671dcba5f123456789abcdef',
      ploId: 'plo_6',
      code: 'PI6.1',
      contentShort: 'Giao tiếp',
      capabilityLevelRaw: 4,
      courseIds: [],
      courses: [],
    },
  ];

  const mockCourses: IProgramCourse[] = [
    {
      id: 'pc_1',
      programVersionId: '671dcba5f123456789abcdef',
      courseId: 'course_1',
      course: {
        id: 'course_1',
        code: 'OOPR230279',
        name: 'Lập trình hướng đối tượng',
        credits: 3,
      },
    },
  ];

  const versionSvc = {
    getProgramVersionById: vi.fn(() => of(mockVersion)),
    lockProgramVersion: vi.fn(() => of({ ...mockVersion, status: 'ARCHIVED' as const })),
  };

  const programSvc = {
    getProgramById: vi.fn(() => of(mockProgram)),
  };

  const ploPiSvc = {
    getPlos: vi.fn(() => of(mockPlos)),
    getPis: vi.fn(() => of(mockPis)),
    getProgramCourses: vi.fn(() => of({
      content: mockCourses,
      page: 0,
      size: 20,
      totalElements: mockCourses.length,
      totalPages: 1,
      last: true,
    })),
  };

  const authSvc = {
    getRoles: vi.fn<() => string[]>(() => [SystemConstant.ROLE.DEAN]),
    getFacultyId: vi.fn<() => string | undefined>(() => 'fac_cntt_01'),
  };

  const alertSvc = {
    success: vi.fn(),
    error: vi.fn(),
  };

  const modalSvc = {
    confirm: vi.fn((opts: { nzOnOk?: () => void; }) => {
      opts.nzOnOk?.();
    }),
  };

  beforeEach(async () => {
    vi.clearAllMocks();
    versionSvc.getProgramVersionById.mockReturnValue(of(mockVersion));

    await TestBed.configureTestingModule({
      imports: [DetailCurriculumVersionComponent],
      providers: [
        provideRouter([]),
        {
          provide: ActivatedRoute,
          useValue: {
            snapshot: {
              paramMap: {
                get: (key: string) => (key === 'versionId' ? '671dcba5f123456789abcdef' : null),
              },
            },
          },
        },
        { provide: ProgramVersionService, useValue: versionSvc },
        { provide: ProgramService, useValue: programSvc },
        { provide: PloPiService, useValue: ploPiSvc },
        { provide: AuthService, useValue: authSvc },
        { provide: ToastrService, useValue: alertSvc },
        { provide: (await import('ng-zorro-antd/modal')).NzModalService, useValue: modalSvc },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(DetailCurriculumVersionComponent);
    component = fixture.componentInstance;
    const realModal = fixture.debugElement.injector.get(
      (await import('ng-zorro-antd/modal')).NzModalService,
    );
    vi.spyOn(realModal, 'confirm').mockImplementation(((opts?: { nzOnOk?: () => unknown; }) => {
      opts?.nzOnOk?.();
      return {} as never;
    }) as never);
    fixture.detectChanges();
  });

  it('khởi tạo và tải dữ liệu phiên bản, PLO, PI, ma trận thành công mà không gọi getProgramById', () => {
    expect(component).toBeTruthy();
    expect(programSvc.getProgramById).not.toHaveBeenCalled();
    expect(component.version()?.version).toBe('BM7A-2.7-Updated-2026');
    expect(component.version()?.programCode).toBe('CNTT');
    expect(component.plos().length).toBe(2);
    expect(component.pis().length).toBe(2);
    expect(component.courses().length).toBe(1);
    const text = (fixture.nativeElement as HTMLElement).textContent ?? '';
    expect(text).toContain('Công nghệ thông tin (CNTT)');
  });

  it('sắp xếp danh sách PLO theo code tăng dần', () => {
    const sorted = component.sortedPlos();
    expect(sorted[0].code).toBe('PLO1');
    expect(sorted[1].code).toBe('PLO6');
  });

  it('dựng cấu trúc cây treeRows đúng với cấp PLO và PI', () => {
    const rows = component.treeRows();
    expect(rows.length).toBe(4); // 2 PLO + 2 PI
    expect(rows[0].code).toBe('PLO1');
    expect(rows[0].isPlo).toBe(true);
    expect(rows[0].categoryLabel).toBe('Kiến thức chung');
    expect(rows[0].passThreshold).toBe(0.5);
    expect(rows[1].code).toBe('PI1.1');
    expect(rows[1].isPlo).toBe(false);
    expect(rows[1].weight).toBe(0.4);
    expect(rows[1].passThreshold).toBe(0.7);
    expect(rows[2].code).toBe('PLO6');
    expect(rows[2].categoryLabel).toBe('Chuyên ngành');
    expect(rows[2].passThreshold).toBe(0.6);
    expect(rows[3].code).toBe('PI6.1');
    expect(rows[3].weight).toBeUndefined();
    expect(rows[3].passThreshold).toBeUndefined();

    const el = fixture.nativeElement as HTMLElement;
    expect(el.textContent).toContain('Bậc 3');
    expect(el.textContent).toContain('Bậc 4');
    expect(el.textContent).toContain('Kiến thức chung');
    expect(el.textContent).toContain('Chuyên ngành');
    expect(el.textContent).toContain('40%');
    expect(el.textContent).toContain('50%');
    expect(el.textContent).toContain('60%');
    expect(el.textContent).toContain('70%');
    expect(el.textContent).not.toContain('Mục tiêu');
  });

  it('canImportProgramCourses và canManageCloPiLinks chỉ bật khi phiên bản ACTIVE và đúng quyền (ADMIN hoặc DEAN/VICE_DEAN cùng Khoa)', () => {
    // Mặc định mockVersion đang ACTIVE và user là DEAN cùng Khoa
    expect(component.canImportProgramCourses()).toBe(true);
    expect(component.canManageCloPiLinks()).toBe(true);

    // Khi đã khóa (ARCHIVED) thì không cho phép thao tác nữa
    component.version.set({ ...mockVersion, status: 'ARCHIVED' });
    fixture.detectChanges();
    expect(component.canImportProgramCourses()).toBe(false);
    expect(component.canManageCloPiLinks()).toBe(false);

    // ADMIN có toàn quyền import khung học phần và import liên kết CLO-PI khi ACTIVE
    component.version.set({ ...mockVersion, status: 'ACTIVE' });
    component.userRoles.set([SystemConstant.ROLE.ADMIN]);
    expect(component.canManage()).toBe(true);
    expect(component.canImportProgramCourses()).toBe(true);
    expect(component.canManageCloPiLinks()).toBe(true);

    // LECTURER không có quyền quản lý
    component.version.set({ ...mockVersion, status: 'ACTIVE' });
    component.userRoles.set([SystemConstant.ROLE.LECTURER]);
    expect(component.canImportProgramCourses()).toBe(false);
    expect(component.canManageCloPiLinks()).toBe(false);
  });

  it('confirmLockVersion mở modal xác nhận và gọi lockProgramVersion chuyển phiên bản sang ARCHIVED', async () => {
    expect(component.canManage()).toBe(true);
    const realModal = fixture.debugElement.injector.get(
      (await import('ng-zorro-antd/modal')).NzModalService,
    );
    component.confirmLockVersion();
    expect(realModal.confirm).toHaveBeenCalled();
    expect(versionSvc.lockProgramVersion).toHaveBeenCalledWith('671dcba5f123456789abcdef');
    expect(component.version()?.status).toBe('ARCHIVED');
    expect(alertSvc.success).toHaveBeenCalled();
  });

  it('hiển thị thông báo khóa PLO/PI (chỉ xem, cần import phiên bản CTĐT mới) khi phiên bản ở trạng thái ACTIVE hoặc ARCHIVED', () => {
    component.version.set({ ...mockVersion, status: 'ACTIVE' });
    fixture.detectChanges();
    expect(component.isPloPiLocked()).toBe(true);
    let notice = (fixture.nativeElement as HTMLElement).querySelector('[data-testid="plo-pi-locked-notice"]');
    expect(notice).toBeTruthy();
    expect(notice?.textContent).toContain('import phiên bản CTĐT mới');

    component.version.set({ ...mockVersion, status: 'ARCHIVED' });
    fixture.detectChanges();
    expect(component.isPloPiLocked()).toBe(true);
    notice = (fixture.nativeElement as HTMLElement).querySelector('[data-testid="plo-pi-locked-notice"]');
    expect(notice).toBeTruthy();
  });

  it('hiển thị danh sách học phần gắn với từng PI (code - name) và cho phép bấm mở ma trận CLO × PI theo học phần', () => {
    const el = fixture.nativeElement as HTMLElement;
    const piCells = el.querySelectorAll('[data-testid="pi-courses-cell"]');
    expect(piCells.length).toBe(2);
    expect(piCells[0].textContent).toContain('OOPR230279');
    expect(piCells[0].textContent).toContain('Lập trình hướng đối tượng');
    expect(piCells[1].textContent?.trim()).toBe('Chưa có học phần ánh xạ CLO–PI');

    const courseBtn = piCells[0].querySelector<HTMLButtonElement>('button');
    expect(courseBtn).toBeTruthy();
    courseBtn?.click();
    fixture.detectChanges();
    expect(component.activeTab()).toBe('CLO_PI_MATRIX');
    expect(component.selectedMatrixCourseId()).toBe('course_1');
  });

  it('reloadPis gọi lại getPis để cập nhật danh sách học phần đóng góp cho PI sau khi import CLO–PI (ADR 0030)', () => {
    const updatedPis: IPi[] = [
      mockPis[0],
      {
        ...mockPis[1],
        courseIds: ['course_1'],
        courses: [{ id: 'course_1', code: 'OOPR230279', name: 'Lập trình hướng đối tượng' }],
      },
    ];
    ploPiSvc.getPis.mockReturnValueOnce(of(updatedPis));

    component.reloadPis();
    fixture.detectChanges();

    expect(ploPiSvc.getPis).toHaveBeenCalledWith('671dcba5f123456789abcdef');
    expect(component.pis()[1].courses?.length).toBe(1);
    const piCells = (fixture.nativeElement as HTMLElement).querySelectorAll('[data-testid="pi-courses-cell"]');
    expect(piCells[1].textContent).toContain('OOPR230279');
  });
});
