import { HttpErrorResponse } from '@angular/common/http';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ActivatedRoute, convertToParamMap, provideRouter } from '@angular/router';
import { SystemConstant } from '@constants/system.constant';
import { ICourse } from '@models/course/course.model';
import { IAcademicYearGroup, ITerm } from '@models/course/term.model';
import { AuthService } from '@services/auth/auth.service';
import { CourseService } from '@services/course/course.service';
import { SectionService } from '@services/course/section.service';
import { TermService } from '@services/course/term.service';
import { ModalOptions, NzModalService } from 'ng-zorro-antd/modal';
import { ToastrService } from 'ngx-toastr';
import { of, Subject, throwError } from 'rxjs';
import { ListCoursesComponent } from './list-courses.component';

describe('ListCoursesComponent (F03 US-09/AC-1 & F05a US-18 ADR 0018)', () => {
  let fixture: ComponentFixture<ListCoursesComponent>;
  let component: ListCoursesComponent;

  const mockCourses: ICourse[] = [
    {
      id: '671dcba5f123456789abcde1',
      code: 'OOPR230279',
      name: 'Lập trình hướng đối tượng',
      credits: 3,
    },
    {
      id: '671dcba5f123456789abcde2',
      code: 'APCM220307',
      name: 'Ứng dụng công nghệ thông tin trong thị trường vốn',
      credits: undefined,
    },
  ];

  const mockTerms: ITerm[] = [
    {
      id: '671dcba5f123456789abcde0',
      code: '2026-2027-HK1',
      academicYear: '2026-2027',
      semester: 1,
      sortOrder: 20261,
      status: 'CLOSED',
    },
    {
      id: '671dcba5f123456789abcde9',
      code: '2026-2027-HK2',
      academicYear: '2026-2027',
      semester: 2,
      sortOrder: 20262,
      status: 'OPEN',
    },
  ];

  const mockGroups: IAcademicYearGroup[] = [
    {
      academicYear: '2026-2027',
      terms: mockTerms,
    },
  ];

  const courseSvc = {
    getCourses: vi.fn(() => of({
      content: mockCourses,
      page: 0,
      size: 10,
      totalElements: 2,
      totalPages: 1,
      last: true,
    })),
    deleteCourse: vi.fn(() => of(undefined)),
    createCourse: vi.fn(),
    updateCourse: vi.fn(),
    updateSyllabusLecturers: vi.fn(() => of({ ...mockCourses[0], assignedLecturerIds: ['lec1'] })),
  };

  const sectionSvc = {
    getLecturers: vi.fn(() => of([
      { id: 'lec1', username: 'gv.a', fullName: 'Giảng viên A', status: 'ACTIVE', roles: ['LECTURER'] },
      { id: 'lec2', username: 'gv.b', fullName: 'Giảng viên B', status: 'LOCKED', roles: ['LECTURER'] },
    ])),
  };

  const termSvc = {
    getGroupedTerms: vi.fn(() => of(mockGroups)),
    createAcademicYear: vi.fn(() => of(mockGroups[0])),
    updateTermStatus: vi.fn(() => of(mockTerms[0])),
    deleteTerm: vi.fn(() => of(undefined)),
    deleteAcademicYear: vi.fn(() => of(undefined)),
  };

  const authSvc = {
    getRoles: vi.fn<() => string[]>(() => [SystemConstant.ROLE.ADMIN]),
    getFacultyId: vi.fn<() => string | undefined>(() => 'fac_cntt_01'),
  };

  const alertSvc = {
    success: vi.fn(),
    error: vi.fn(),
  };

  const modalSvc = {
    confirm: vi.fn((opts: ModalOptions) => {
      if (typeof opts.nzOnOk === 'function') {
        (opts.nzOnOk as (e?: unknown) => unknown)({});
      }
    }),
    warning: vi.fn(),
    create: vi.fn(() => ({
      close: vi.fn(),
      destroy: vi.fn(),
      updateConfig: vi.fn(),
      _finishDialogClose: vi.fn(),
      afterOpen: new Subject<void>(),
      afterClose: new Subject<unknown>(),
    })),
  };

  beforeEach(async () => {
    vi.clearAllMocks();
    authSvc.getRoles.mockReturnValue([SystemConstant.ROLE.ADMIN]);
    authSvc.getFacultyId.mockReturnValue('fac_cntt_01');
    termSvc.getGroupedTerms.mockReturnValue(of(mockGroups));
    termSvc.deleteTerm.mockReturnValue(of(undefined));
    termSvc.deleteAcademicYear.mockReturnValue(of(undefined));

    await TestBed.configureTestingModule({
      imports: [ListCoursesComponent],
      providers: [
        provideRouter([]),
        { provide: CourseService, useValue: courseSvc },
        { provide: SectionService, useValue: sectionSvc },
        { provide: TermService, useValue: termSvc },
        { provide: AuthService, useValue: authSvc },
        { provide: ToastrService, useValue: alertSvc },
        { provide: NzModalService, useValue: modalSvc },
      ],
    })
      .overrideProvider(NzModalService, { useValue: modalSvc })
      .compileComponents();

    fixture = TestBed.createComponent(ListCoursesComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('khởi tạo và hiển thị danh sách học phần kèm nút Thêm/Sửa/Xóa cho ADMIN', () => {
    expect(component.isAdmin()).toBe(true);
    expect(component.manager.listData().data.length).toBe(2);
    const compiled = fixture.nativeElement as HTMLElement;
    expect(compiled.textContent).toContain('OOPR230279');
    expect(compiled.textContent).toContain('Thêm học phần mới');
    expect(compiled.textContent).toContain('Import Học phần');
    // Học phần thứ 2 chưa có credits hiển thị dấu gạch - thay vì số 0
    expect(compiled.textContent).toContain('-');
  });

  it('DEAN / VICE_DEAN được thêm và sửa học phần thuộc Khoa phụ trách (M4 Decentralization)', () => {
    component.userRoles.set([SystemConstant.ROLE.DEAN]);
    fixture.detectChanges();

    expect(component.isAdmin()).toBe(false);
    expect(component.isFacultyManager()).toBe(true);
    expect(component.canManageCourses()).toBe(true);
    expect(component.canManageTerms()).toBe(false);
    expect((fixture.nativeElement as HTMLElement).textContent).toContain('Import Học phần');
    expect((fixture.nativeElement as HTMLElement).textContent).toContain('Thêm học phần mới');

    const compiled = fixture.nativeElement as HTMLElement;
    expect(compiled.textContent).toContain('Thêm học phần mới');
    expect(compiled.textContent).toContain('Sửa');

    courseSvc.getCourses.mockClear();
    component.manager.triggerReload();
    fixture.detectChanges();
    // Backend không tự giới hạn theo khoa: chưa bật nút thì không gửi facultyId (toàn trường).
    expect(courseSvc.getCourses).toHaveBeenLastCalledWith(0, 10, '');
  });

  it('nút "Chỉ học phần khoa của tôi": ADMIN bật thì gọi API với facultyId của mình, tắt thì bỏ lọc', () => {
    expect(component.hasManagedFaculty()).toBe(true);
    const btn = (fixture.nativeElement as HTMLElement).querySelector('.only-my-faculty-btn');
    expect(btn?.textContent).toContain('Chỉ học phần khoa của tôi');

    courseSvc.getCourses.mockClear();
    component.toggleOnlyMyFaculty(true);
    fixture.detectChanges();
    expect(courseSvc.getCourses).toHaveBeenLastCalledWith(0, 10, '', 'fac_cntt_01');

    courseSvc.getCourses.mockClear();
    component.toggleOnlyMyFaculty(false);
    fixture.detectChanges();
    expect(courseSvc.getCourses).toHaveBeenLastCalledWith(0, 10, '');
  });

  it('DEAN bật nút "Chỉ học phần khoa của tôi" thì chỉ gửi facultyId của mình; tắt thì bỏ lọc toàn trường', () => {
    component.userRoles.set([SystemConstant.ROLE.DEAN]);
    fixture.detectChanges();
    expect(component.hasManagedFaculty()).toBe(true);

    courseSvc.getCourses.mockClear();
    component.toggleOnlyMyFaculty(true);
    fixture.detectChanges();
    expect(courseSvc.getCourses).toHaveBeenLastCalledWith(0, 10, '', 'fac_cntt_01');

    courseSvc.getCourses.mockClear();
    component.toggleOnlyMyFaculty(false);
    fixture.detectChanges();
    expect(courseSvc.getCourses).toHaveBeenLastCalledWith(0, 10, '');
  });

  it('nút "Chỉ học phần khoa của tôi" bị vô hiệu hóa khi tài khoản không có khoa quản lý', () => {
    authSvc.getFacultyId.mockReturnValue(undefined);
    component.userFacultyId.set(undefined);
    fixture.detectChanges();
    expect(component.hasManagedFaculty()).toBe(false);
    const btn = (fixture.nativeElement as HTMLElement).querySelector<HTMLButtonElement>('.only-my-faculty-btn');
    expect(btn?.disabled).toBe(true);
  });

  it('cho phép phân công giảng viên biên soạn đề cương (lọc theo khoa) và gọi updateSyllabusLecturers', () => {
    component.openAssignLecturersModal({ ...mockCourses[0], facultyId: 'fac_cntt' });
    expect(component.isAssignLecturersModalVisible()).toBe(true);
    expect(sectionSvc.getLecturers).toHaveBeenCalledWith('fac_cntt');
    expect(component.availableLecturers().map(u => u.id)).toEqual(['lec1']);

    component.selectedSyllabusLecturerIds.set(['lec1']);
    component.submitSyllabusLecturers();
    expect(courseSvc.updateSyllabusLecturers).toHaveBeenCalledWith('671dcba5f123456789abcde1', ['lec1']);
    expect(alertSvc.success).toHaveBeenCalledWith(expect.stringContaining('OOPR230279'));
    expect(component.isAssignLecturersModalVisible()).toBe(false);

    // Fallback về facultyId của DEAN khi học phần chưa có facultyId
    sectionSvc.getLecturers.mockClear();
    component.userRoles.set([SystemConstant.ROLE.DEAN]);
    component.userFacultyId.set('fac_dean');
    component.openAssignLecturersModal(mockCourses[0]);
    expect(sectionSvc.getLecturers).toHaveBeenCalledWith('fac_dean');
  });

  it('hiển thị lỗi 422 LECTURER_FACULTY_MISMATCH ngay trong modal phân công đề cương và giữ modal mở', () => {
    courseSvc.updateSyllabusLecturers.mockReturnValueOnce(throwError(() => new HttpErrorResponse({
      status: 422,
      error: {
        status: 422,
        code: 'LECTURER_FACULTY_MISMATCH',
        message: 'Giảng viên không thuộc Khoa quản lý học phần OOPR230279',
      },
    })));
    component.openAssignLecturersModal({ ...mockCourses[0], facultyId: 'fac_cntt' });
    component.selectedSyllabusLecturerIds.set(['lec_other_faculty']);
    component.submitSyllabusLecturers();
    fixture.detectChanges();

    expect(component.isAssignLecturersModalVisible()).toBe(true);
    expect(component.assignLecturersError()).toBe('Giảng viên không thuộc Khoa quản lý học phần OOPR230279');
    expect(alertSvc.error).toHaveBeenCalledWith('Giảng viên không thuộc Khoa quản lý học phần OOPR230279');

    component.onSelectedSyllabusLecturersChange(['lec1']);
    expect(component.assignLecturersError()).toBeNull();
  });

  it('ẩn các nút Thêm/Sửa/Xóa học phần và Import Học phần đối với LECTURER', () => {
    component.userRoles.set([SystemConstant.ROLE.LECTURER]);
    fixture.detectChanges();

    expect(component.isAdmin()).toBe(false);
    expect(component.canManageCourses()).toBe(false);
    expect(component.canManageTerms()).toBe(false);
    const compiled = fixture.nativeElement as HTMLElement;
    expect(compiled.textContent).not.toContain('Thêm học phần mới');
    expect(compiled.textContent).not.toContain('Import Học phần');
  });

  it('mở modal import CSV khi gọi openImportCourseModal và reload dữ liệu khi onCoursesImported', () => {
    component.userRoles.set([SystemConstant.ROLE.ADMIN]);
    fixture.detectChanges();

    component.openImportCourseModal();
    expect(component.isImportModalVisible()).toBe(true);

    const reloadSpy = vi.spyOn(component.manager, 'triggerReload');
    component.onCoursesImported();
    expect(reloadSpy).toHaveBeenCalled();
  });

  it('hiển thị nhóm theo năm học, thu gọn/mở rộng và không còn cột Ngày bắt đầu/kết thúc hay nút Sửa kỳ', () => {
    component.switchTab('TERMS');
    fixture.detectChanges();

    const text = (fixture.nativeElement as HTMLElement).textContent ?? '';
    expect(text).toContain('Tạo năm học');
    expect(text).toContain('Năm học 2026-2027');
    expect(text).toContain('2026-2027-HK1');
    expect(text).toContain('Học kỳ 1');
    expect(text).toContain('Xóa năm học');
    expect(text).not.toContain('Ngày bắt đầu');
    expect(text).not.toContain('Ngày kết thúc');

    component.toggleYearGroup('2026-2027');
    fixture.detectChanges();
    expect(component.isYearCollapsed('2026-2027')).toBe(true);
    expect((fixture.nativeElement as HTMLElement).textContent ?? '').not.toContain('2026-2027-HK1');
  });

  it('chuyển đổi trạng thái học kỳ OPEN <-> CLOSED trực tiếp không bắt buộc lý do giải trình và ẩn Khóa sổ điểm', () => {
    component.switchTab('TERMS');
    fixture.detectChanges();

    const text = (fixture.nativeElement as HTMLElement).textContent ?? '';
    expect(text).not.toContain('Khóa sổ điểm');

    component.changeTermStatus(mockTerms[0], 'OPEN');
    expect(termSvc.updateTermStatus).toHaveBeenCalledWith('671dcba5f123456789abcde0', {
      status: 'OPEN',
    });

    component.changeTermStatus(mockTerms[1], 'CLOSED');
    expect(termSvc.updateTermStatus).toHaveBeenCalledWith('671dcba5f123456789abcde9', {
      status: 'CLOSED',
    });
  });

  it('tab Học kỳ hỗ trợ tìm kiếm (debounce 300ms) và lọc status qua getGroupedTerms', async () => {
    vi.useFakeTimers();
    try {
      termSvc.getGroupedTerms.mockClear();
      component.onTermStatusFilterChange('OPEN');
      expect(termSvc.getGroupedTerms).toHaveBeenLastCalledWith(undefined, 'OPEN');

      component.onTermSearchChange('2026');
      await vi.advanceTimersByTimeAsync(350);
      expect(termSvc.getGroupedTerms).toHaveBeenLastCalledWith('2026', 'OPEN');
    } finally {
      vi.useRealTimers();
    }
  });

  it('xóa 1 kỳ lẻ và xóa cả năm học, hiển thị thông báo 422 từ backend nếu còn dữ liệu tham chiếu', () => {
    component.switchTab('TERMS');
    fixture.detectChanges();

    component.confirmDeleteTerm(mockTerms[0]);
    expect(termSvc.deleteTerm).toHaveBeenCalledWith('671dcba5f123456789abcde0');
    expect(alertSvc.success).toHaveBeenCalledWith(expect.stringContaining('2026-2027-HK1'));

    termSvc.deleteAcademicYear.mockReturnValue(throwError(() => new HttpErrorResponse({
      status: 422,
      error: { status: 422, code: 'BUSINESS_RULE_VIOLATION', message: 'Không thể xóa năm học vì có học kỳ đã gắn lớp học phần' },
    })));
    component.confirmDeleteAcademicYear(mockGroups[0]);
    expect(termSvc.deleteAcademicYear).toHaveBeenCalledWith('2026-2027');
    expect(alertSvc.error).toHaveBeenCalledWith(expect.stringContaining('lớp học phần'));
  });
});

describe('ListCoursesComponent mở thẳng tab Học kỳ (F05a: liên kết từ màn Lớp học phần)', () => {
  async function create(query: Record<string, string>): Promise<ListCoursesComponent> {
    await TestBed.configureTestingModule({
      imports: [ListCoursesComponent],
      providers: [
        provideRouter([]),
        { provide: ActivatedRoute, useValue: { snapshot: { queryParamMap: convertToParamMap(query) } } },
        {
          provide: CourseService,
          useValue: { getCourses: vi.fn(() => of({ content: [], page: 0, size: 10, totalElements: 0, totalPages: 0, last: true })) },
        },
        { provide: TermService, useValue: { getGroupedTerms: vi.fn(() => of([])) } },
        { provide: AuthService, useValue: { getRoles: vi.fn(() => [SystemConstant.ROLE.ADMIN]) } },
        { provide: ToastrService, useValue: { success: vi.fn(), error: vi.fn() } },
        { provide: NzModalService, useValue: { confirm: vi.fn() } },
      ],
    }).compileComponents();
    const fixture = TestBed.createComponent(ListCoursesComponent);
    fixture.detectChanges();
    return fixture.componentInstance;
  }

  it('?tab=terms mở tab Học kỳ', async () => {
    expect((await create({ tab: 'terms' })).activeTab()).toBe('TERMS');
  });

  it('không có tham số thì giữ tab Học phần mặc định', async () => {
    expect((await create({})).activeTab()).toBe('COURSES');
  });

  it('giá trị tab không hợp lệ bị bỏ qua', async () => {
    expect((await create({ tab: 'khac' })).activeTab()).toBe('COURSES');
  });
});
