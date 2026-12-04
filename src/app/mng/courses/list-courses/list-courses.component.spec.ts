import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ActivatedRoute, convertToParamMap, provideRouter } from '@angular/router';
import { SystemConstant } from '@constants/system.constant';
import { ICourse } from '@models/course/course.model';
import { ITerm } from '@models/course/term.model';
import { AuthService } from '@services/auth/auth.service';
import { CourseService } from '@services/course/course.service';
import { SectionService } from '@services/course/section.service';
import { TermService } from '@services/course/term.service';
import { NzModalService } from 'ng-zorro-antd/modal';
import { ToastrService } from 'ngx-toastr';
import { of } from 'rxjs';
import { ListCoursesComponent } from './list-courses.component';

describe('ListCoursesComponent (F03 US-09/AC-1 & F05a US-18)', () => {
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
      code: '2026-HK1',
      academicYear: '2026-2027',
      status: 'SCORE_LOCKED',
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

  const pagedTerms = (content: ITerm[], totalElements = content.length, page = 0, size = 20) => ({
    content,
    page,
    size,
    totalElements,
    totalPages: Math.max(1, Math.ceil(totalElements / size)),
    last: (page + 1) * size >= totalElements,
  });

  const termSvc = {
    getTerms: vi.fn(() => of(pagedTerms(mockTerms))),
    updateTermStatus: vi.fn(() => of(mockTerms[0])),
    deleteTerm: vi.fn(() => of(undefined)),
    createTerm: vi.fn(),
    updateTerm: vi.fn(),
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
    confirm: vi.fn(),
    warning: vi.fn(),
  };

  beforeEach(async () => {
    vi.clearAllMocks();
    authSvc.getRoles.mockReturnValue([SystemConstant.ROLE.ADMIN]);
    authSvc.getFacultyId.mockReturnValue('fac_cntt_01');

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
    }).compileComponents();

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
    // Học phần thứ 2 chưa có credits hiển thị dấu gạch — thay vì số 0
    expect(compiled.textContent).toContain('—');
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
    expect(courseSvc.getCourses).toHaveBeenCalledWith(0, 10, '', 'fac_cntt_01');
  });

  it('cho phép phân công giảng viên biên soạn đề cương và gọi updateSyllabusLecturers', () => {
    component.openAssignLecturersModal(mockCourses[0]);
    expect(component.isAssignLecturersModalVisible()).toBe(true);
    expect(sectionSvc.getLecturers).toHaveBeenCalled();
    expect(component.availableLecturers().map(u => u.id)).toEqual(['lec1']);

    component.selectedSyllabusLecturerIds.set(['lec1']);
    component.submitSyllabusLecturers();
    expect(courseSvc.updateSyllabusLecturers).toHaveBeenCalledWith('671dcba5f123456789abcde1', ['lec1']);
    expect(alertSvc.success).toHaveBeenCalledWith(expect.stringContaining('OOPR230279'));
    expect(component.isAssignLecturersModalVisible()).toBe(false);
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

  it('yêu cầu nhập lý do giải trình khi mở lại học kỳ SCORE_LOCKED -> OPEN (US-18/AC-3)', () => {
    component.switchTab('TERMS');
    fixture.detectChanges();

    component.changeTermStatus(mockTerms[0], 'OPEN');
    expect(component.isReopenModalVisible()).toBe(true);

    // Chưa nhập lý do -> báo lỗi, không gọi API
    component.submitReopenTerm();
    expect(alertSvc.error).toHaveBeenCalled();
    expect(termSvc.updateTermStatus).not.toHaveBeenCalled();

    // Có lý do -> gọi API thành công
    component.reopenReason.set('Mở sổ điểm bổ sung phúc khảo');
    component.submitReopenTerm();
    expect(termSvc.updateTermStatus).toHaveBeenCalledWith('671dcba5f123456789abcde0', {
      status: 'OPEN',
      reason: 'Mở sổ điểm bổ sung phúc khảo',
    });
  });

  it('tab Học kỳ hỗ trợ tìm kiếm (debounce 300ms), lọc status và phân trang server-side', async () => {
    vi.useFakeTimers();
    try {
      termSvc.getTerms.mockClear();
      component.onTermStatusFilterChange('OPEN');
      expect(termSvc.getTerms).toHaveBeenLastCalledWith(undefined, 'OPEN', 0, 20);

      component.onTermSearchChange('2026');
      await vi.advanceTimersByTimeAsync(350);
      expect(termSvc.getTerms).toHaveBeenLastCalledWith('2026', 'OPEN', 0, 20);

      component.onTermPageIndexChange(2);
      expect(termSvc.getTerms).toHaveBeenLastCalledWith('2026', 'OPEN', 1, 20);
    } finally {
      vi.useRealTimers();
    }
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
        { provide: TermService, useValue: { getTerms: vi.fn(() => of({ content: [], page: 0, size: 20, totalElements: 0, totalPages: 0, last: true })) } },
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
