import { TestBed } from '@angular/core/testing';
import { ActivatedRouteSnapshot, provideRouter, Router, RouterStateSnapshot, UrlTree } from '@angular/router';
import { UrlConstant } from '@constants/url.constant';
import { AuthService } from '@services/auth/auth.service';
import { canActiveGuard } from './can-active.guard';

describe('canActiveGuard', () => {
  let router: Router;
  let authenticated = false;
  let roles: string[] = [];
  let mustChangePassword = false;

  const authStub = {
    isAuthenticated: () => authenticated,
    clearExpiredSession: vi.fn(() => false),
    checkRole: (role: string) => roles.includes(role),
    mustChangePassword: () => mustChangePassword,
  };

  const run = (data: Record<string, unknown>, url = '/mng/users') => TestBed.runInInjectionContext(() => canActiveGuard({ data } as unknown as ActivatedRouteSnapshot, { url } as RouterStateSnapshot));

  beforeEach(() => {
    authenticated = false;
    roles = [];
    mustChangePassword = false;
    authStub.clearExpiredSession.mockReset();
    authStub.clearExpiredSession.mockReturnValue(false);
    TestBed.configureTestingModule({
      providers: [provideRouter([]), { provide: AuthService, useValue: authStub }],
    });
    router = TestBed.inject(Router);
  });

  it('chưa đăng nhập hoặc hết phiên: dọn phiên cũ và về trang đăng nhập kèm returnUrl', () => {
    const result = run({ listRoles: ['ADMIN'] });
    expect(authStub.clearExpiredSession).toHaveBeenCalledTimes(1);
    expect(result).toBeInstanceOf(UrlTree);
    expect(router.serializeUrl(result as UrlTree)).toBe(`${UrlConstant.ROUTE.AUTH.LOGIN}?returnUrl=%2Fmng%2Fusers`);
  });

  it('đã đăng nhập nhưng thiếu vai trò: sang trang "Không có quyền", không về đăng nhập', () => {
    authenticated = true;
    roles = ['LECTURER'];
    const result = run({ listRoles: ['ADMIN'] });
    expect(result).toBeInstanceOf(UrlTree);
    expect(router.serializeUrl(result as UrlTree)).toBe(UrlConstant.ROUTE.MANAGEMENT.FORBIDDEN);
  });

  it('F01/đổi mật khẩu lần đầu: còn cờ mustChangePassword thì về trang đổi mật khẩu dù đủ vai trò', () => {
    authenticated = true;
    mustChangePassword = true;
    roles = ['ADMIN'];
    const result = run({ listRoles: ['ADMIN'] });
    expect(result).toBeInstanceOf(UrlTree);
    expect(router.serializeUrl(result as UrlTree)).toBe(UrlConstant.ROUTE.AUTH.CHANGE_PASSWORD);
  });

  it('F01/đổi mật khẩu lần đầu: chưa đăng nhập vẫn về đăng nhập, không về trang đổi mật khẩu', () => {
    mustChangePassword = true;
    const result = run({});
    expect(router.serializeUrl(result as UrlTree)).toContain(UrlConstant.ROUTE.AUTH.LOGIN);
  });

  it('đúng vai trò: cho vào', () => {
    authenticated = true;
    roles = ['ADMIN'];
    expect(run({ listRoles: ['ADMIN'] })).toBe(true);
  });

  it('không khai báo listRoles: chỉ cần đã đăng nhập', () => {
    authenticated = true;
    expect(run({})).toBe(true);
  });

  it('rolesRelation OR: một trong các vai trò là đủ', () => {
    authenticated = true;
    roles = ['DEAN'];
    expect(run({ listRoles: ['ADMIN', 'DEAN'], rolesRelation: 'OR' })).toBe(true);
  });

  it('rolesRelation AND: thiếu một vai trò là bị chặn', () => {
    authenticated = true;
    roles = ['ADMIN'];
    const result = run({ listRoles: ['ADMIN', 'DEAN'], rolesRelation: 'AND' });
    expect(result).toBeInstanceOf(UrlTree);
  });

  it('dùng fallbackUrl riêng khi route khai báo', () => {
    authenticated = true;
    const result = run({ listRoles: ['ADMIN'], fallbackUrl: '/mng/dashboard' });
    expect(router.serializeUrl(result as UrlTree)).toBe('/mng/dashboard');
  });
});
