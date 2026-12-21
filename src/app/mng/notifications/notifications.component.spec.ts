import { HttpErrorResponse } from '@angular/common/http';
import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { SystemConstant } from '@constants/system.constant';
import { ICoverageNotification } from '@models/notification/notification.model';
import { AuthService } from '@services/auth/auth.service';
import { SectionService } from '@services/course/section.service';
import { SyllabusService } from '@services/course/syllabus.service';
import { NotificationService } from '@services/notification/notification.service';
import { ProgramVersionService } from '@services/program/program-version.service';
import { of, Subject, throwError } from 'rxjs';
import { NotificationsComponent } from './notifications.component';

describe('Thông báo CLO–PI', () => {
  const item: ICoverageNotification = {
    id: 'n1', type: 'COVERAGE', title: 'DỮ LIỆU THỬ NGHIỆM', message: 'Thiếu liên kết', facultyId: 'f',
    sectionId: 's', syllabusId: 'sy', programVersionId: 'pv', affectedStudentCount: 1,
    readAt: null, resolvedAt: null, createdAt: '2026-01-01T00:00:00Z',
  };
  const page = { content: [item], page: 0, size: 20, totalElements: 1, totalPages: 1, last: true };
  const service = {
    list: vi.fn(() => of(page)), markRead: vi.fn(() => of(undefined)), notifyChanged: vi.fn(),
    students: vi.fn(() => of({ content: [{ id: 'student', studentCode: 'TEST', fullName: 'DỮ LIỆU THỬ NGHIỆM' }], page: 0, size: 20, totalElements: 1, totalPages: 1, last: true })),
  };
  let allowed = true;
  beforeEach(() => {
    vi.clearAllMocks();
    allowed = true;
    TestBed.configureTestingModule({ providers: [
      provideRouter([]), { provide: NotificationService, useValue: service },
      { provide: AuthService, useValue: { hasAnyRole: () => allowed } },
      { provide: SectionService, useValue: { getSection: () => of({ code: 'LOP-TEST' }) } },
      { provide: SyllabusService, useValue: { getSyllabusById: () => of({ version: '1' }) } },
      { provide: ProgramVersionService, useValue: { getProgramVersionById: () => of({ version: '2026' }) } },
    ] });
  });

  it('AC giảng viên không gọi API; các vai trò được phép tải danh sách', () => {
    allowed = false;
    TestBed.createComponent(NotificationsComponent);
    expect(service.list).not.toHaveBeenCalled();
    allowed = true;
    const component = TestBed.createComponent(NotificationsComponent).componentInstance;
    expect(component.items()[0].sectionLabel).toBe('LOP-TEST');
  });

  it('AC kết hợp lọc, phân trang, đánh dấu đọc và chỉ dùng sinh viên từ API', () => {
    const component = TestBed.createComponent(NotificationsComponent).componentInstance;
    component.readFilter = 'read';
    component.resolvedFilter = 'resolved';
    component.applyFilters();
    expect(service.list).toHaveBeenLastCalledWith(0, 20, false, true);
    component.changePage(2);
    expect(service.list).toHaveBeenLastCalledWith(1, 20, false, true);
    component.showStudents(component.items()[0]);
    expect(component.students()?.content.map(s => s.studentCode)).toEqual(['TEST']);
    component.markRead(component.items()[0]);
    expect(service.notifyChanged).toHaveBeenCalled();
  });

  it('AC cùng lớp nhưng hai phiên bản CTĐT vẫn là hai thông báo riêng', () => {
    service.list.mockReturnValueOnce(of({ ...page, content: [item, { ...item, id: 'n2', programVersionId: 'pv2', resolvedAt: '2026-01-02T00:00:00Z' }], totalElements: 2 }));
    const component = TestBed.createComponent(NotificationsComponent).componentInstance;
    expect(component.items().map(n => [n.id, n.programVersionId, n.resolvedAt !== null])).toEqual([
      ['n1', 'pv', false], ['n2', 'pv2', true],
    ]);
    component.showStudents(component.items()[1]);
    expect(service.students).toHaveBeenCalledWith('n2', 0, 20);
  });

  it('AC quyền bị từ chối xóa dữ liệu đang hiển thị', () => {
    const component = TestBed.createComponent(NotificationsComponent).componentInstance;
    service.students.mockReturnValueOnce(throwError(() => new HttpErrorResponse({ status: 403 })));
    component.showStudents(component.items()[0]);
    expect(component.items()).toEqual([]);
    expect(component.selected()).toBeNull();
    expect(component.actionError()?.kind).toBe('FORBIDDEN');
  });

  it('AC danh sách rỗng và lỗi được phân biệt', () => {
    service.list.mockReturnValueOnce(of({ ...page, content: [], totalElements: 0, totalPages: 0 }));
    const component = TestBed.createComponent(NotificationsComponent).componentInstance;
    expect(component.items()).toEqual([]);
    expect(component.error()).toBeNull();
    service.list.mockReturnValueOnce(throwError(() => new HttpErrorResponse({ status: 500 })));
    component.load();
    expect(component.error()?.kind).toBe('SERVER');
  });

  it('AC thay đổi phiên hủy yêu cầu cũ và xóa dữ liệu', () => {
    const pending = new Subject<typeof page>();
    service.list.mockReturnValueOnce(pending);
    const component = TestBed.createComponent(NotificationsComponent).componentInstance;
    const router = TestBed.inject(Router);
    vi.spyOn(router, 'navigateByUrl').mockResolvedValue(true);
    const old = localStorage.getItem(SystemConstant.CURRENT_INFO_DATA);
    localStorage.setItem(SystemConstant.CURRENT_INFO_DATA, 'DỮ LIỆU THỬ NGHIỆM');
    window.dispatchEvent(new Event('lms-session-changed'));
    pending.next(page);
    expect(component.items()).toEqual([]);
    if (old === null) localStorage.removeItem(SystemConstant.CURRENT_INFO_DATA);
    else localStorage.setItem(SystemConstant.CURRENT_INFO_DATA, old);
  });
});
