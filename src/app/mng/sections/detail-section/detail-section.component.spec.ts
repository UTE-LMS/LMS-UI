import { HttpErrorResponse } from '@angular/common/http';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { SystemConstant } from '@constants/system.constant';
import { IEnrollment, IEnrollmentList, ISection } from '@models/course/section.model';
import { IUser } from '@models/user/user.model';
import { AuthService } from '@services/auth/auth.service';
import { CourseService } from '@services/course/course.service';
import { EnrollmentService } from '@services/course/enrollment.service';
import { SectionService } from '@services/course/section.service';
import { SyllabusService } from '@services/course/syllabus.service';
import { TermService } from '@services/course/term.service';
import { ToastrService } from 'ngx-toastr';
import { of, throwError } from 'rxjs';
import { DetailSectionComponent } from './detail-section.component';

/** DỮ LIỆU THỬ NGHIỆM: mã sinh viên SV-xxxx, ID và học phần là dữ liệu giả. */
describe('DetailSectionComponent (F05a US-19, US-20)', () => {
  let fixture: ComponentFixture<DetailSectionComponent>;
  let component: DetailSectionComponent;

  const section: ISection = {
    id: 'sec1',
    code: 'TEST101-01',
    courseId: 'c1',
    courseCode: 'TEST101',
    courseName: 'Học phần thử nghiệm',
    syllabusId: 's1',
    syllabusVersion: '1',
    syllabusStatus: 'CONFIRMED',
    termId: 't1',
    termCode: '2026-HK1',
    lecturerIds: ['u1'],
    lecturers: [{ id: 'u1', username: 'gv.test01', fullName: 'Nguyễn Văn Thử' }],
    enrolledCount: 3,
    status: 'OPEN',
  };
  const enrollment = (
    id: string,
    ref: string,
    status: IEnrollment['status'],
    studentName: string | null = null,
  ): IEnrollment => ({
    id, sectionId: 'sec1', studentId: `st-${id}`, studentCode: ref, studentName, status, enrolledAt: '2026-09-07T00:00:00Z',
  });
  // 3 đang học, 2 đã rút: số liệu tự đặt để kiểm tra hiển thị đúng giá trị API, không phải kết quả đo thật
  const roster: IEnrollmentList = {
    sectionId: 'sec1', enrolled: 3, withdrawn: 2,
    enrollments: [
      enrollment('e1', 'SV-0001', 'ENROLLED', 'Nguyễn Văn Thử'),
      enrollment('e2', 'SV-0002', 'ENROLLED', null),
      enrollment('e3', 'SV-0003', 'ENROLLED', '   '),
      enrollment('e4', 'SV-0004', 'WITHDRAWN', 'Trần Thị Bốn'),
      enrollment('e5', 'SV-0005', 'WITHDRAWN', null),
    ],
    page: 0,
    size: 20,
    totalElements: 5,
    totalPages: 1,
    last: true,
  };

  const sectionSvc = {
    getSection: vi.fn(),
    getLecturers: vi.fn(() => of([
      { id: 'u1', username: 'gv.khoa', fullName: 'Trần Thị Khoa', email: 'a@test.local', status: 'ACTIVE', createdAt: '', updatedAt: '', roles: ['LECTURER'] },
    ])),
    updateStatus: vi.fn(),
    updateLecturers: vi.fn(),
  };
  const enrollmentSvc = { getEnrollments: vi.fn(), updateStatus: vi.fn() };
  const termSvc = { getTermById: vi.fn() };
  const courseSvc = { getCourseById: vi.fn(() => of({ id: 'c1', code: 'TEST101', name: 'Học phần thử nghiệm' })) };
  const syllabusSvc = { getSyllabusById: vi.fn(() => of({ id: 's1', courseId: 'c1', version: '1', status: 'CONFIRMED' })) };
  const authSvc = { getRoles: vi.fn<() => string[]>(), getUserId: vi.fn(() => 'u1'), getNameOfLogin: vi.fn(() => 'Lê Văn Giảng') };
  const alertSvc = { success: vi.fn(), error: vi.fn() };

  async function setup(
    roles: string[],
    opts: { section?: ISection; roster?: IEnrollmentList; termStatus?: 'OPEN' | 'CLOSED'; lecturers?: IUser[]; } = {},
  ): Promise<void> {
    vi.clearAllMocks();
    authSvc.getRoles.mockReturnValue(roles);
    authSvc.getUserId.mockReturnValue('u1');
    authSvc.getNameOfLogin.mockReturnValue('Lê Văn Giảng');
    sectionSvc.getSection.mockReturnValue(of(opts.section ?? section));
    sectionSvc.getLecturers.mockReturnValue(of(opts.lecturers ?? [
      { id: 'u1', username: 'gv.khoa', fullName: 'Trần Thị Khoa', email: 'a@test.local', status: 'ACTIVE', createdAt: '', updatedAt: '', roles: ['LECTURER'] },
    ]));
    enrollmentSvc.getEnrollments.mockReturnValue(of(opts.roster ?? roster));
    termSvc.getTermById.mockReturnValue(of({ id: 't1', code: '2026-HK1', status: opts.termStatus ?? 'OPEN' }));
    await TestBed.configureTestingModule({
      imports: [DetailSectionComponent],
      providers: [
        provideRouter([]),
        { provide: SectionService, useValue: sectionSvc },
        { provide: EnrollmentService, useValue: enrollmentSvc },
        { provide: TermService, useValue: termSvc },
        { provide: CourseService, useValue: courseSvc },
        { provide: SyllabusService, useValue: syllabusSvc },
        { provide: AuthService, useValue: authSvc },
        { provide: ToastrService, useValue: alertSvc },
      ],
    }).compileComponents();
    fixture = TestBed.createComponent(DetailSectionComponent);
    component = fixture.componentInstance;
    fixture.componentRef.setInput('sectionId', 'sec1');
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
  }

  const el = (): HTMLElement => fixture.nativeElement as HTMLElement;
  const buttonByLabel = (label: string): HTMLButtonElement | undefined => Array.from(el().querySelectorAll('button')).find(b => (b.textContent ?? '').trim() === label || b.getAttribute('aria-label') === label);

  it('US-20/AC-4: hiển thị mẫu số và số đã rút đúng giá trị API (3 đang học, 2 đã rút)', async () => {
    await setup([SystemConstant.ROLE.ADMIN]);
    expect(el().textContent).toContain('đang học, là mẫu số của tỷ lệ đạt');
    const figures = Array.from(el().querySelectorAll('p.text-3xl')).map(p => (p.textContent ?? '').trim());
    expect(figures).toEqual(['3', '2']);
  });

  it('lớp chưa có bản ghi ghi danh: hiện "-" và giải thích chưa có mẫu số, không hiện 0', async () => {
    await setup([SystemConstant.ROLE.ADMIN], {
      roster: { sectionId: 'sec1', enrolled: 0, withdrawn: 0, enrollments: [], page: 0, size: 20, totalElements: 0, totalPages: 0, last: true },
    });
    expect(component.hasNoRoster()).toBe(true);
    expect(el().textContent).toContain('Chưa nhập danh sách lớp, nên chưa có mẫu số');
    expect(el().querySelectorAll('p.text-3xl').length).toBe(0);
  });

  it('biên: có sinh viên nhưng tất cả đã rút thì hiện số 0 thật (khác với chưa nhập danh sách)', async () => {
    await setup([SystemConstant.ROLE.ADMIN], {
      roster: {
        sectionId: 'sec1',
        enrolled: 0,
        withdrawn: 1,
        enrollments: [enrollment('e4', 'SV-0004', 'WITHDRAWN')],
        page: 0,
        size: 20,
        totalElements: 1,
        totalPages: 1,
        last: true,
      },
    });
    expect(component.hasNoRoster()).toBe(false);
    expect(Array.from(el().querySelectorAll('p.text-3xl')).map(p => (p.textContent ?? '').trim())).toEqual(['0', '1']);
  });

  it('lọc trạng thái, tìm kiếm debounce 300ms và phân trang server-side trên enrollments, giữ nguyên mẫu số toàn lớp', async () => {
    await setup([SystemConstant.ROLE.ADMIN]);
    vi.useFakeTimers();
    try {
      enrollmentSvc.getEnrollments.mockClear();
      enrollmentSvc.getEnrollments.mockReturnValue(of({
        sectionId: 'sec1',
        enrolled: 3,
        withdrawn: 2,
        enrollments: [],
        page: 0,
        size: 20,
        totalElements: 0,
        totalPages: 0,
        last: true,
      }));

      component.onRosterFilterChange('WITHDRAWN');
      expect(enrollmentSvc.getEnrollments).toHaveBeenLastCalledWith('sec1', 'WITHDRAWN', undefined, 0, 20);
      // Thống kê tổng toàn lớp vẫn giữ nguyên dù kết quả trang lọc = 0
      expect(component.hasNoRoster()).toBe(false);

      component.onRosterSearchChange('SV-999');
      await vi.advanceTimersByTimeAsync(350);
      expect(enrollmentSvc.getEnrollments).toHaveBeenLastCalledWith('sec1', 'WITHDRAWN', 'SV-999', 0, 20);

      component.onRosterPageIndexChange(2);
      expect(enrollmentSvc.getEnrollments).toHaveBeenLastCalledWith('sec1', 'WITHDRAWN', 'SV-999', 1, 20);
    } finally {
      vi.useRealTimers();
    }
  });

  it('hiển thị cột Họ và tên ngay sau MSSV (fallback "-" khi studentName là null/rỗng) và placeholder tìm theo MSSV hoặc họ tên', async () => {
    await setup([SystemConstant.ROLE.ADMIN]);

    const headers = Array.from(el().querySelectorAll('thead th')).map(th => (th.textContent ?? '').trim());
    expect(headers.slice(0, 2)).toEqual(['Mã số sinh viên (MSSV)', 'Họ và tên']);

    const searchInput = el().querySelector<HTMLInputElement>('input[type="search"]');
    expect(searchInput?.placeholder).toContain('MSSV hoặc họ tên');

    const rows = Array.from(el().querySelectorAll('tbody tr:not([nz-table-measure-row])'));
    expect(rows.length).toBe(5);
    const firstCells = Array.from(rows[0].querySelectorAll('td')).map(td => (td.textContent ?? '').trim());
    expect(firstCells.slice(0, 2)).toEqual(['SV-0001', 'Nguyễn Văn Thử']);

    const nullNameCells = Array.from(rows[1].querySelectorAll('td')).map(td => (td.textContent ?? '').trim());
    expect(nullNameCells.slice(0, 2)).toEqual(['SV-0002', '-']);

    const blankNameCells = Array.from(rows[2].querySelectorAll('td')).map(td => (td.textContent ?? '').trim());
    expect(blankNameCells.slice(0, 2)).toEqual(['SV-0003', '-']);
  });

  it('giảng viên của lớp rút / ghi danh lại sinh viên: gọi API, hiển thị studentName trong toast và fallback về MSSV khi null', async () => {
    await setup([SystemConstant.ROLE.LECTURER]);
    enrollmentSvc.updateStatus.mockReturnValue(of(enrollment('e1', 'SV-0001', 'WITHDRAWN', 'Nguyễn Văn Thử')));
    component.changeEnrollment(roster.enrollments[0], 'WITHDRAWN');
    expect(enrollmentSvc.updateStatus).toHaveBeenCalledWith('e1', 'WITHDRAWN');
    expect(alertSvc.success).toHaveBeenCalledWith('Đã rút SV-0001 - Nguyễn Văn Thử khỏi lớp');
    expect(enrollmentSvc.getEnrollments).toHaveBeenCalledTimes(2);

    enrollmentSvc.updateStatus.mockReturnValue(of(enrollment('e5', 'SV-0005', 'ENROLLED', null)));
    component.changeEnrollment(roster.enrollments[4], 'ENROLLED');
    expect(alertSvc.success).toHaveBeenCalledWith('Đã ghi danh lại SV-0005');
  });

  it('ẩn thao tác rút/ghi danh lại và nhập danh sách với giảng viên không phụ trách lớp (và DEAN/VICE_DEAN khác Khoa)', async () => {
    await setup([SystemConstant.ROLE.LECTURER], { section: { ...section, lecturerIds: ['other'] } });
    expect(component.canEditRoster()).toBe(false);
    expect(buttonByLabel('Rút SV-0001 khỏi lớp')).toBeUndefined();
    expect(el().textContent).not.toContain('Nhập danh sách lớp');
  });

  it('giảng viên không phụ trách lớp này không có quyền sửa danh sách (userId không nằm trong lecturerIds)', async () => {
    await setup([SystemConstant.ROLE.LECTURER], { section: { ...section, lecturerIds: ['other'] } });
    expect(component.canEditRoster()).toBe(false);
    component.currentUserId.set('other');
    expect(component.canEditRoster()).toBe(true);
  });

  it('lớp đã đóng: nút Rút bị vô hiệu hóa và giải thích vì sao (mẫu số bị đóng băng)', async () => {
    await setup([SystemConstant.ROLE.ADMIN], { section: { ...section, status: 'CLOSED' } });
    expect(component.frozenReason()).toContain('đóng băng');
    expect(el().textContent).toContain('đóng băng');
    expect(buttonByLabel('Rút SV-0001 khỏi lớp')?.disabled).toBe(true);
    expect(buttonByLabel('Nhập danh sách lớp')?.disabled).toBe(true);
  });

  it('hiển thị trực tiếp thông tin học phần, học kỳ, đề cương từ SectionResponse mà không gọi 3 API tham chiếu lẻ', async () => {
    await setup([SystemConstant.ROLE.ADMIN]);
    expect(termSvc.getTermById).not.toHaveBeenCalled();
    expect(courseSvc.getCourseById).not.toHaveBeenCalled();
    expect(syllabusSvc.getSyllabusById).not.toHaveBeenCalled();
    expect(el().textContent).toContain('TEST101');
    expect(el().textContent).toContain('Học phần thử nghiệm');
    expect(el().textContent).toContain('2026-HK1');
    expect(el().textContent).toContain('Bản 1');
  });

  it('lỗi 422 khi rút (ví dụ lớp vừa bị đóng bởi người khác): hiện thông điệp backend, không đổi dữ liệu', async () => {
    await setup([SystemConstant.ROLE.ADMIN]);
    enrollmentSvc.updateStatus.mockReturnValue(throwError(() => new HttpErrorResponse({
      status: 422, error: { status: 422, code: 'BUSINESS_RULE_VIOLATION', message: 'Không thể đổi danh sách ghi danh vì lớp đang ở trạng thái CLOSED' },
    })));
    component.changeEnrollment(roster.enrollments[0], 'WITHDRAWN');
    fixture.detectChanges();
    expect(component.actionError()).toContain('lớp đang ở trạng thái CLOSED');
    expect(el().querySelector('[role="alert"]')?.textContent).toContain('lớp đang ở trạng thái CLOSED');
    expect(enrollmentSvc.getEnrollments).toHaveBeenCalledTimes(1);
  });

  it('lỗi 422 khi Ghi danh lại sinh viên không ở trạng thái ACTIVE: hiện nguyên văn error.message ở alert và toast', async () => {
    await setup([SystemConstant.ROLE.ADMIN]);
    const backendMessage = 'Sinh viên SV-0004 hiện đang ở trạng thái SUSPENDED, chỉ sinh viên ACTIVE mới được ghi danh';
    enrollmentSvc.updateStatus.mockReturnValue(throwError(() => new HttpErrorResponse({
      status: 422,
      error: { status: 422, code: 'BUSINESS_RULE_VIOLATION', message: backendMessage },
    })));
    component.changeEnrollment(roster.enrollments[3], 'ENROLLED');
    fixture.detectChanges();
    expect(component.actionError()).toBe(backendMessage);
    expect(el().querySelector('[role="alert"]')?.textContent).toContain(backendMessage);
    expect(alertSvc.error).toHaveBeenCalledWith(backendMessage);
    expect(enrollmentSvc.getEnrollments).toHaveBeenCalledTimes(1);
  });

  it('403 khi tải lớp: hiện trạng thái hết quyền và không hiện dữ liệu', async () => {
    vi.clearAllMocks();
    authSvc.getRoles.mockReturnValue([SystemConstant.ROLE.DEAN]);
    sectionSvc.getSection.mockReturnValue(throwError(() => new HttpErrorResponse({
      status: 403, error: { status: 403, code: 'FORBIDDEN', message: 'Bạn không có quyền truy cập tài nguyên này' },
    })));
    await TestBed.configureTestingModule({
      imports: [DetailSectionComponent],
      providers: [
        provideRouter([]),
        { provide: SectionService, useValue: sectionSvc },
        { provide: EnrollmentService, useValue: enrollmentSvc },
        { provide: TermService, useValue: termSvc },
        { provide: CourseService, useValue: courseSvc },
        { provide: SyllabusService, useValue: syllabusSvc },
        { provide: AuthService, useValue: authSvc },
        { provide: ToastrService, useValue: alertSvc },
      ],
    }).compileComponents();
    fixture = TestBed.createComponent(DetailSectionComponent);
    fixture.componentRef.setInput('sectionId', 'sec1');
    fixture.detectChanges();
    expect(el().textContent).toContain('Không đủ quyền');
    expect(el().textContent).not.toContain('Danh sách ghi danh');
  });

  describe('đổi trạng thái lớp (US-19)', () => {
    it('mở lại lớp LOCKED mà thiếu lý do: báo lỗi, không gọi API', async () => {
      await setup([SystemConstant.ROLE.ADMIN], { section: { ...section, status: 'LOCKED' } });
      component.openStatusModal();
      component.targetStatus.set('OPEN');
      component.submitStatus();
      expect(component.statusError()).toContain('lý do');
      expect(sectionSvc.updateStatus).not.toHaveBeenCalled();
    });

    it('mở lại lớp LOCKED có lý do: gửi status và reason đã cắt khoảng trắng', async () => {
      await setup([SystemConstant.ROLE.ADMIN], { section: { ...section, status: 'LOCKED' } });
      sectionSvc.updateStatus.mockReturnValue(of({ ...section, status: 'OPEN' }));
      component.openStatusModal();
      component.targetStatus.set('OPEN');
      component.statusReason.set('  Sửa điểm nhập sai  ');
      component.submitStatus();
      expect(sectionSvc.updateStatus).toHaveBeenCalledWith('sec1', { status: 'OPEN', reason: 'Sửa điểm nhập sai' });
      expect(component.section()?.status).toBe('OPEN');
    });

    it('đóng lớp đang OPEN không cần lý do và không gửi reason', async () => {
      await setup([SystemConstant.ROLE.ADMIN]);
      sectionSvc.updateStatus.mockReturnValue(of({ ...section, status: 'CLOSED' }));
      component.openStatusModal();
      component.targetStatus.set('CLOSED');
      component.submitStatus();
      expect(sectionSvc.updateStatus).toHaveBeenCalledWith('sec1', { status: 'CLOSED' });
    });

    it('chỉ ADMIN, DEAN hoặc VICE_DEAN cùng Khoa thấy nút đổi giảng viên; giảng viên không phụ trách không thấy cả hai nút', async () => {
      await setup([SystemConstant.ROLE.LECTURER], { section: { ...section, lecturerIds: ['other'] } });
      expect(component.canManage()).toBe(false);
      expect(component.canChangeStatus()).toBe(false);
      expect(buttonByLabel('Đổi giảng viên')).toBeUndefined();
      expect(buttonByLabel('Đổi trạng thái lớp')).toBeUndefined();
    });

    it('LECTURER được phân công có thể đổi trạng thái OPEN -> CLOSED -> LOCKED không cần lý do', async () => {
      await setup([SystemConstant.ROLE.LECTURER]);
      expect(component.canManage()).toBe(false);
      expect(component.canChangeStatus()).toBe(true);
      expect(buttonByLabel('Đổi giảng viên')).toBeUndefined();
      expect(buttonByLabel('Đổi trạng thái lớp')?.disabled).toBe(false);

      sectionSvc.updateStatus.mockReturnValueOnce(of({ ...section, status: 'CLOSED' }));
      component.openStatusModal();
      expect(component.isStatusModalVisible()).toBe(true);
      component.targetStatus.set('CLOSED');
      component.submitStatus();
      expect(sectionSvc.updateStatus).toHaveBeenCalledWith('sec1', { status: 'CLOSED' });
      expect(component.section()?.status).toBe('CLOSED');

      sectionSvc.updateStatus.mockReturnValueOnce(of({ ...section, status: 'LOCKED' }));
      component.openStatusModal();
      component.targetStatus.set('LOCKED');
      component.submitStatus();
      expect(sectionSvc.updateStatus).toHaveBeenCalledWith('sec1', { status: 'LOCKED' });
      expect(component.section()?.status).toBe('LOCKED');
    });

    it('LECTURER thuần trên lớp đã LOCKED bị khóa mở lại, nút Đổi trạng thái lớp bị disable kèm tooltip và banner hướng dẫn', async () => {
      await setup([SystemConstant.ROLE.LECTURER], { section: { ...section, status: 'LOCKED' } });
      expect(component.canChangeStatus()).toBe(true);
      expect(component.canReopenFromLocked()).toBe(false);
      expect(component.statusChangeDisabledReason()).toBe(
        'Lớp đã khóa sổ điểm. Liên hệ Trưởng/Phó khoa nếu cần mở lại.',
      );

      const btn = buttonByLabel('Đổi trạng thái lớp');
      expect(btn).toBeTruthy();
      expect(btn?.disabled).toBe(true);
      expect(btn?.getAttribute('title')).toBe(
        'Lớp đã khóa sổ điểm. Liên hệ Trưởng/Phó khoa nếu cần mở lại.',
      );
      expect(el().querySelector('[data-testid="section-locked-lecturer-notice"]')?.textContent).toContain(
        'Liên hệ Trưởng/Phó khoa nếu cần mở lại',
      );

      component.openStatusModal();
      expect(component.isStatusModalVisible()).toBe(false);

      component.targetStatus.set('OPEN');
      component.submitStatus();
      expect(sectionSvc.updateStatus).not.toHaveBeenCalled();
      expect(component.statusError()).toContain('Liên hệ Trưởng/Phó khoa');
    });

    it('DEAN / VICE_DEAN cùng Khoa mở lại được lớp LOCKED khi nhập lý do giải trình', async () => {
      await setup([SystemConstant.ROLE.DEAN], { section: { ...section, status: 'LOCKED' } });
      expect(component.canReopenFromLocked()).toBe(true);
      expect(buttonByLabel('Đổi trạng thái lớp')?.disabled).toBe(false);

      sectionSvc.updateStatus.mockReturnValueOnce(of({ ...section, status: 'OPEN' }));
      component.openStatusModal();
      component.targetStatus.set('OPEN');
      component.statusReason.set('Mở lại để nhập điểm bổ sung');
      component.submitStatus();

      expect(sectionSvc.updateStatus).toHaveBeenCalledWith('sec1', {
        status: 'OPEN',
        reason: 'Mở lại để nhập điểm bổ sung',
      });
      expect(component.section()?.status).toBe('OPEN');
    });

    it('hiển thị rõ thông báo lỗi 403 và 422 từ backend khi đổi trạng thái lớp thất bại', async () => {
      await setup([SystemConstant.ROLE.ADMIN]);
      const msg403 = 'Giảng viên không có quyền mở lại lớp học phần đã khóa sổ điểm (LOCKED); vui lòng liên hệ Trưởng/Phó khoa';
      sectionSvc.updateStatus.mockReturnValueOnce(throwError(() => new HttpErrorResponse({
        status: 403,
        error: { status: 403, code: 'FORBIDDEN', message: msg403 },
      })));
      component.openStatusModal();
      component.targetStatus.set('CLOSED');
      component.submitStatus();
      expect(component.statusError()).toBe(msg403);

      const msg422 = 'Trạng thái lớp không hợp lệ';
      sectionSvc.updateStatus.mockReturnValueOnce(throwError(() => new HttpErrorResponse({
        status: 422,
        error: { status: 422, code: 'BUSINESS_RULE_VIOLATION', message: msg422 },
      })));
      component.submitStatus();
      expect(component.statusError()).toBe(msg422);
    });
  });

  describe('hiển thị họ tên giảng viên và phân quyền tải danh sách ở màn chi tiết', () => {
    it('ADMIN thấy fullName từ section.lecturers (kể cả GV đã LOCKED), gọi sectionSvc.getLecturers() và không hiện username khi có fullName', async () => {
      await setup([SystemConstant.ROLE.ADMIN], {
        lecturers: [],
        section: {
          ...section,
          lecturerIds: ['u_locked'],
          lecturers: [{ id: 'u_locked', username: 'gv.locked', fullName: 'GV Đã Khóa' }],
        },
      });
      expect(sectionSvc.getLecturers).toHaveBeenCalled();
      expect(component.lecturerListAvailable()).toBe(true);
      expect(el().textContent).toContain('GV Đã Khóa');
      expect(el().textContent).not.toContain('gv.locked');
    });

    it('DEAN / VICE_DEAN cùng Khoa thấy fullName từ section.lecturers, gọi sectionSvc.getLecturers() và có quyền sửa danh sách lớp', async () => {
      await setup([SystemConstant.ROLE.DEAN]);
      expect(sectionSvc.getLecturers).toHaveBeenCalled();
      expect(component.lecturerListAvailable()).toBe(true);
      expect(component.canEditRoster()).toBe(true);
      expect(el().textContent).toContain('Nguyễn Văn Thử');
    });

    it('LECTURER KHÔNG gọi sectionSvc.getLecturers() (tránh 403), hiển thị từ section.lecturers và fallback sang username', async () => {
      await setup([SystemConstant.ROLE.LECTURER], {
        section: {
          ...section,
          lecturerIds: ['u2', 'u1'],
          lecturers: [
            { id: 'u2', username: 'gv.fallback', fullName: '' },
            { id: 'u1', username: 'gv.me', fullName: 'Lê Văn Giảng' },
          ],
        },
      });
      expect(sectionSvc.getLecturers).not.toHaveBeenCalled();
      expect(el().textContent).toContain('gv.fallback, Lê Văn Giảng');
      expect(buttonByLabel('Đổi giảng viên')).toBeUndefined();
      expect(buttonByLabel('Đổi trạng thái lớp')?.disabled).toBe(false);
    });

    it('LECTURER fallback sang currentUserName khi section.lecturers rỗng và không gọi sectionSvc.getLecturers()', async () => {
      await setup([SystemConstant.ROLE.LECTURER], {
        section: { ...section, lecturers: [] },
      });
      expect(sectionSvc.getLecturers).not.toHaveBeenCalled();
      expect(el().textContent).toContain('Lê Văn Giảng');
    });

    it('VICE_DEAN cùng Khoa gọi sectionSvc.getLecturers() và hiển thị tên giảng viên trực tiếp từ section.lecturers', async () => {
      await setup([SystemConstant.ROLE.VICE_DEAN]);
      expect(sectionSvc.getLecturers).toHaveBeenCalled();
      expect(el().textContent).toContain('Nguyễn Văn Thử');
    });

    it('tài khoản đã gỡ role LECTURER nhưng vẫn còn ID trong section.lecturerIds chỉ xem được ở chế độ chỉ đọc', async () => {
      await setup([], {
        section: { ...section, lecturerIds: ['u1'] },
      });
      expect(component.section()?.id).toBe('sec1');
      expect(component.canManage()).toBe(false);
      expect(component.canEditRoster()).toBe(false);
      expect(buttonByLabel('Đổi giảng viên')).toBeUndefined();
      expect(buttonByLabel('Nhập danh sách lớp')).toBeUndefined();
    });

    it('DEAN / VICE_DEAN kiêm LECTURER dạy lớp liên Khoa vẫn mở và sửa danh sách ghi danh được nhưng không thấy nút quản trị khoa', async () => {
      (authSvc as { getFacultyId?: () => string | undefined; }).getFacultyId = () => 'fac_a';
      try {
        await setup([SystemConstant.ROLE.DEAN, SystemConstant.ROLE.LECTURER], {
          section: { ...section, lecturerIds: ['u1'] },
        });
        component.course.set({ id: 'c1', code: 'TEST101', name: 'Học phần thử nghiệm', facultyId: 'fac_other' });
        fixture.detectChanges();
        expect(component.canManage()).toBe(false);
        expect(component.canEditRoster()).toBe(true);
      } finally {
        delete (authSvc as { getFacultyId?: () => string | undefined; }).getFacultyId;
      }
    });
  });

  it('đóng băng danh sách ghi danh khi học kỳ đã đóng (termStatus CLOSED) dù lớp còn OPEN', async () => {
    await setup([SystemConstant.ROLE.ADMIN], {
      section: { ...section, status: 'OPEN', termStatus: 'CLOSED', termCode: '2026-HK1' },
    });
    expect(component.frozenReason()).toContain('2026-HK1');
    expect(component.frozenReason()).toContain('Đã đóng');
    expect(component.frozenReason()).toContain('đóng băng');
    const importBtn = buttonByLabel('Nhập danh sách lớp');
    expect(importBtn?.disabled).toBe(true);
  });
});
