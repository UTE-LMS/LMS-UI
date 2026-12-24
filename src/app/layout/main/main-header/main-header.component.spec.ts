import { ChangeDetectionStrategy, Component } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { AuthService } from '@services/auth/auth.service';
import { MainHeaderComponent } from './main-header.component';

@Component({
  selector: 'app-dummy-route',
  template: '',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
class DummyRouteComponent {}

describe('MainHeaderComponent', () => {
  const authServiceMock = {
    getAuthData: vi.fn<() => Record<string, unknown> | null>(() => null),
    getToken: vi.fn<() => string | null>(() => null),
    checkRole: vi.fn<(role: string) => boolean>(() => false),
    getAvatarOfLogin: vi.fn<() => string | null>(() => null),
    getNameOfLogin: vi.fn<() => string>(() => 'Người dùng'),
    doLogout: vi.fn<(redirect?: string) => void>(),
  };

  const createComponent = (): {
    fixture: ComponentFixture<MainHeaderComponent>;
    component: MainHeaderComponent;
    compiled: HTMLElement;
  } => {
    const fixture = TestBed.createComponent(MainHeaderComponent);
    const component = fixture.componentInstance;
    fixture.detectChanges();
    const compiled = fixture.nativeElement as HTMLElement;
    return { fixture, component, compiled };
  };

  beforeEach(async () => {
    vi.clearAllMocks();
    localStorage.clear();
    authServiceMock.getAuthData.mockReturnValue(null);
    authServiceMock.getToken.mockReturnValue(null);
    authServiceMock.checkRole.mockReturnValue(false);
    authServiceMock.getAvatarOfLogin.mockReturnValue(null);
    authServiceMock.getNameOfLogin.mockReturnValue('Người dùng');

    await TestBed.configureTestingModule({
      imports: [MainHeaderComponent],
      providers: [
        provideRouter([
          { path: '', component: DummyRouteComponent },
          { path: 'auth/login', component: DummyRouteComponent },
          { path: 'programs', component: DummyRouteComponent },
        ]),
        { provide: AuthService, useValue: authServiceMock },
      ],
    }).compileComponents();
  });

  it('keeps HCM-UTE logos and renders youth-style tabs plus new login CTA without old help or language buttons', async () => {
    const router = TestBed.inject(Router);
    await router.navigateByUrl('/auth/login');

    const { compiled } = createComponent();

    expect(compiled.querySelector('img[src="assets/img/logo/ute_bdrp.png"]')).not.toBeNull();
    expect(compiled.querySelector('img[src="assets/img/logo/ute_logo.png"]')).not.toBeNull();
    expect(compiled.querySelector('.youth-help-btn')).toBeNull();

    const homeTab = compiled.querySelector('[data-testid="header-tab-home"]');
    const programsTab = compiled.querySelector('[data-testid="header-tab-programs"]');
    const syllabiTab = compiled.querySelector('[data-testid="header-tab-syllabi"]');
    expect(homeTab?.textContent?.trim()).toBe('Trang chủ');
    expect(homeTab?.getAttribute('href')).toBe('/');
    expect(compiled.querySelector('[data-testid="header-tab-faculties"]')).toBeNull();
    expect(programsTab?.textContent?.trim()).toBe('Chương trình đào tạo');
    expect(programsTab?.classList.contains('youth-nav-item')).toBe(true);
    expect(programsTab?.getAttribute('href')).toBe('/catalog/faculties');
    expect(syllabiTab?.textContent?.trim()).toBe('Đề cương');
    expect(syllabiTab?.classList.contains('youth-nav-item')).toBe(true);
    expect(syllabiTab?.getAttribute('href')).toBe('/catalog/courses');

    const loginBtn = compiled.querySelector('[data-testid="header-btn-login"]');
    expect(loginBtn).not.toBeNull();
    expect(loginBtn?.classList.contains('youth-login-pill')).toBe(true);
    expect(loginBtn?.getAttribute('href')).toBe('/auth/login');
  });

  it('hides login CTA and displays authenticated user menu without extra Chọn CTĐT button when logged in', () => {
    authServiceMock.getAuthData.mockReturnValue({ username: 'gv_test' });
    authServiceMock.getToken.mockReturnValue('mock-token');
    authServiceMock.getNameOfLogin.mockReturnValue('Giảng viên Test');

    const { component, compiled } = createComponent();

    expect(component.isLogin()).toBe(true);
    expect(compiled.querySelector('[data-testid="header-btn-login"]')).toBeNull();
    expect(compiled.querySelector('[data-testid="header-btn-programs-cta"]')).toBeNull();
    expect(compiled.querySelector('header')?.textContent).toContain('Giảng viên Test');
  });
});
