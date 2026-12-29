import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { ERROR_MESSAGE } from '@constants/error-message.constant';
import { SystemConstant } from '@constants/system.constant';
import { UrlConstant } from '@constants/url.constant';
import { AuthService } from '@services/auth/auth.service';
import { NotificationService } from '@services/notification/notification.service';
import { ToastrService } from 'ngx-toastr';
import { of, Subject } from 'rxjs';
import { ManagementHeaderComponent } from './management-header.component';

describe('ManagementHeaderComponent (Header Admin Layout)', () => {
  let fixture: ComponentFixture<ManagementHeaderComponent>;
  let component: ManagementHeaderComponent;
  let router: Router;
  const changed = new Subject<void>();
  const notificationSvc = { changed$: changed.asObservable(), unreadCount: vi.fn(() => of({ count: 3 })) };

  const alertSvc = { warning: vi.fn() };
  const authSvc = {
    isAuthenticated: vi.fn(() => true),
    clearExpiredSession: vi.fn(() => false),
    getSessionRemainingMs: vi.fn<() => number | null>(() => null),
    getUsername: vi.fn(() => 'admin'),
    getNameOfLogin: vi.fn(() => 'Quản trị viên Hệ thống'),
    getRoles: vi.fn(() => [SystemConstant.ROLE.ADMIN]),
    getAvatarOfLogin: vi.fn(() => ''),
    logout: vi.fn(() => of(undefined)),
  };

  beforeEach(async () => {
    vi.clearAllMocks();
    authSvc.isAuthenticated.mockReturnValue(true);
    authSvc.clearExpiredSession.mockReturnValue(false);
    authSvc.getSessionRemainingMs.mockReturnValue(null);
    authSvc.getUsername.mockReturnValue('admin');
    authSvc.getNameOfLogin.mockReturnValue('Quản trị viên Hệ thống');
    authSvc.getRoles.mockReturnValue([SystemConstant.ROLE.ADMIN]);
    authSvc.logout.mockReturnValue(of(undefined));

    await TestBed.configureTestingModule({
      imports: [ManagementHeaderComponent],
      providers: [
        provideRouter([]),
        { provide: AuthService, useValue: authSvc },
        { provide: NotificationService, useValue: notificationSvc },
        { provide: ToastrService, useValue: alertSvc },
      ],
    }).compileComponents();

    router = TestBed.inject(Router);
    vi.spyOn(router, 'navigate').mockReturnValue(Promise.resolve(true));
    vi.spyOn(router, 'navigateByUrl').mockReturnValue(Promise.resolve(true));

    fixture = TestBed.createComponent(ManagementHeaderComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('khởi tạo thành công', () => {
    expect(component).toBeTruthy();
  });

  it('AC chỉ ADMIN, DEAN, VICE_DEAN thấy thông báo và cập nhật số chưa đọc', () => {
    for (const role of [SystemConstant.ROLE.ADMIN, SystemConstant.ROLE.DEAN, SystemConstant.ROLE.VICE_DEAN]) {
      component.roles.set([role]);
      expect(component.canSeeNotifications()).toBe(true);
    }
    component.roles.set([SystemConstant.ROLE.LECTURER]);
    expect(component.canSeeNotifications()).toBe(false);
    notificationSvc.unreadCount.mockReturnValueOnce(of({ count: 1 }));
    changed.next();
    expect(component.unreadCount()).toBe(1);
  });

  it('hiển thị thương hiệu LOMS, sidebar điều hướng và nút Về trang chủ', () => {
    const el = fixture.nativeElement as HTMLElement;
    expect(el.querySelector('aside.loms-sidebar')).toBeTruthy();

    const brand = el.querySelector('.brand-title');
    expect(brand?.textContent?.trim()).toBe('LOMS');

    const backToMain = el.querySelector('[data-testid="mng-back-to-main"]');
    expect(backToMain?.textContent?.trim()).toBe('Về trang chủ');
    expect(backToMain?.getAttribute('href')).toBe('/');
  });

  it('chỉ hiển thị các chức năng đang có trong hệ thống từ menu chức năng', () => {
    const navItems = component.visibleNavItems();
    const titles = navItems.map(i => i.title);

    // ADMIN có đủ các mục được phân quyền
    expect(titles).toContain('Tổng quan');
    expect(titles).toContain('Khoa');
    expect(titles).toContain('Người dùng');
    expect(titles).toContain('Sinh viên');
    expect(titles).toContain('Danh mục CTĐT');
    expect(titles).toContain('Khung CTĐT & Chuẩn đầu ra');
    expect(titles).toContain('Học phần & Học kỳ');
    expect(titles).toContain('Đề cương & CLO');
    expect(titles).toContain('Lớp học phần');

    // Không chứa các chức năng chưa triển khai
    expect(titles).not.toContain('Báo cáo');
  });

  it('hiển thị menu phù hợp cho LECTURER (có Khoa, Sinh viên nhưng không có Người dùng, Danh mục CTĐT, Nhật ký)', () => {
    component.roles.set([SystemConstant.ROLE.LECTURER]);
    fixture.detectChanges();

    const titles = component.visibleNavItems().map(i => i.title);
    expect(titles).toContain('Khoa');
    expect(titles).toContain('Sinh viên');
    expect(titles).not.toContain('Người dùng');
    expect(titles).not.toContain('Danh mục CTĐT');
    expect(titles).not.toContain('Nhật ký thao tác');
    expect(titles).toContain('Tổng quan');
    expect(titles).toContain('Khung CTĐT & Chuẩn đầu ra');
  });

  it('hiển thị đúng chữ cái viết tắt vai trò (QT, TK, PK, GV)', () => {
    component.roles.set([SystemConstant.ROLE.ADMIN]);
    expect(component.roleBadgeText()).toBe('QT');

    component.roles.set([SystemConstant.ROLE.DEAN]);
    expect(component.roleBadgeText()).toBe('TK');

    component.roles.set([SystemConstant.ROLE.VICE_DEAN]);
    expect(component.roleBadgeText()).toBe('PK');

    component.roles.set([SystemConstant.ROLE.LECTURER]);
    expect(component.roleBadgeText()).toBe('GV');
  });

  it('bấm Đăng xuất thì gọi authSvc.logout và chuyển về trang đăng nhập', () => {
    component.doLogout();
    expect(authSvc.logout).toHaveBeenCalled();
    expect(router.navigateByUrl).toHaveBeenCalledWith(UrlConstant.ROUTE.AUTH.LOGIN);
    expect(alertSvc.warning).not.toHaveBeenCalled();
  });

  it('khi phiên hết hạn lúc quay lại tab: dọn phiên, báo hết phiên và chuyển về trang đăng nhập', () => {
    authSvc.isAuthenticated.mockReturnValue(false);
    authSvc.clearExpiredSession.mockReturnValue(true);

    window.dispatchEvent(new Event('focus'));

    expect(authSvc.clearExpiredSession).toHaveBeenCalledTimes(1);
    expect(component.username()).toBe('');
    expect(component.roles()).toEqual([]);
    expect(alertSvc.warning).toHaveBeenCalledWith(ERROR_MESSAGE.UNAUTHORIZED.message);
    expect(router.navigate).toHaveBeenCalledWith(
      [UrlConstant.ROUTE.AUTH.LOGIN],
      { queryParams: { returnUrl: router.url } },
    );
  });
});
