import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { AuthService } from '@services/auth/auth.service';
import { LandingComponent } from './landing.component';

describe('LandingComponent - trang giới thiệu công khai', () => {
  // jsdom không vẽ được canvas; trả về null như trình duyệt không hỗ trợ để component bỏ qua phần vẽ.
  beforeEach(() => vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(null));
  afterEach(() => vi.restoreAllMocks());

  const authStub = { isAuthenticated: vi.fn<() => boolean>(() => false) };

  const render = async (): Promise<HTMLElement> => {
    await TestBed.configureTestingModule({
      imports: [LandingComponent],
      providers: [provideRouter([]), { provide: AuthService, useValue: authStub }],
    }).compileComponents();
    const fixture = TestBed.createComponent(LandingComponent);
    fixture.detectChanges();
    return fixture.nativeElement as HTMLElement;
  };

  const cta = (el: HTMLElement): HTMLElement | null => el.querySelector('[data-testid="landing-cta"]');

  it('chưa đăng nhập: nút chính dẫn tới trang đăng nhập', async () => {
    authStub.isAuthenticated.mockReturnValue(false);
    const el = await render();
    expect(el.querySelectorAll('h1')).toHaveLength(1);
    expect(cta(el)?.textContent).toContain('Đăng nhập');
    expect(cta(el)?.getAttribute('href')).toBe('/auth/login');
  });

  it('đã đăng nhập: nút chính dẫn thẳng tới trang chọn CTĐT', async () => {
    authStub.isAuthenticated.mockReturnValue(true);
    const el = await render();
    expect(cta(el)?.textContent).toContain('Chọn chương trình đào tạo');
    expect(cta(el)?.getAttribute('href')).toBe('/programs');
  });

  it('màn kết dùng thẻ section, không chứa .legal và không tự tạo header/footer trùng với MainLayout', async () => {
    const el = await render();
    expect(el.querySelector('section.closing')).not.toBeNull();
    expect(el.querySelector('.legal')).toBeNull();
    expect(el.querySelector('header')).toBeNull();
    expect(el.querySelector('footer')).toBeNull();
  });

  it('không có tỷ lệ phần trăm nào trên trang (không bịa số liệu)', async () => {
    const el = await render();
    expect(el.textContent).not.toContain('%');
  });
});
