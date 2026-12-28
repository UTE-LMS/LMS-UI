import { HttpClient, HttpContext, provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { environment } from '@env';
import { AuthService } from '@services/auth/auth.service';
import { HandlerErrorService } from '@services/common/handler-error.service';
import { NgxSpinnerService } from 'ngx-spinner';
import { ToastrService } from 'ngx-toastr';
import { authInterceptor } from './auth.interceptor';
import { SKIP_SPINNER } from './http-context.token';

interface Options {
  loggedIn: boolean;
  /** Có token nhưng không có dữ liệu người dùng. */
  missingUserData?: boolean;
}

function setup(options: Options) {
  const auth = {
    getAuthData: vi.fn(() => (options.loggedIn && !options.missingUserData ? { roles: [] } : null)),
    getToken: vi.fn(() => (options.loggedIn ? 'jwt-gia' : '')),
  };
  const handler = { handleError: vi.fn() };
  const spinner = { show: vi.fn(), hide: vi.fn() };
  const toastr = { warning: vi.fn() };
  TestBed.configureTestingModule({
    providers: [
      provideHttpClient(withInterceptors([authInterceptor])),
      provideHttpClientTesting(),
      { provide: AuthService, useValue: auth },
      { provide: HandlerErrorService, useValue: handler },
      { provide: NgxSpinnerService, useValue: spinner },
      { provide: ToastrService, useValue: toastr },
    ],
  });
  return {
    http: TestBed.inject(HttpClient),
    controller: TestBed.inject(HttpTestingController),
    handler, spinner, toastr,
  };
}

describe('US-01/AC-6 và US-03/AC-2: authInterceptor gắn thông tin xác thực cho mọi yêu cầu', () => {
  beforeEach(() => localStorage.clear());
  afterEach(() => {
    vi.restoreAllMocks();
    window.history.pushState({}, '', '/');
  });

  it('đã đăng nhập: gắn Authorization Bearer', () => {
    const { http, controller } = setup({ loggedIn: true });
    http.get('rest/demo').subscribe();
    const req = controller.expectOne('rest/demo');
    expect(req.request.headers.get('Authorization')).toBe('Bearer jwt-gia');
    req.flush({});
    controller.verify();
  });

  it('chưa đăng nhập: không gắn Authorization (ca âm)', () => {
    const { http, controller } = setup({ loggedIn: false });
    http.get('rest/demo').subscribe();
    const req = controller.expectOne('rest/demo');
    expect(req.request.headers.has('Authorization')).toBe(false);
    req.flush({});
  });

  it('có token nhưng thiếu dữ liệu người dùng: không gắn Authorization', () => {
    const { http, controller } = setup({ loggedIn: true, missingUserData: true });
    http.get('rest/demo').subscribe();
    const req = controller.expectOne('rest/demo');
    expect(req.request.headers.has('Authorization')).toBe(false);
    req.flush({});
  });

  it('Accept-Language là "vn" khi giao diện tiếng Việt, "en" trong các trường hợp còn lại', () => {
    const { http, controller } = setup({ loggedIn: false });
    localStorage.setItem('language', 'vi');
    http.get('rest/a').subscribe();
    expect(controller.expectOne('rest/a').request.headers.get('Accept-Language')).toBe('vn');
    localStorage.removeItem('language');
    http.get('rest/b').subscribe();
    expect(controller.expectOne('rest/b').request.headers.get('Accept-Language')).toBe('en');
  });

  it('địa chỉ API công khai của trường không nhận token (ca biên)', () => {
    const { http, controller } = setup({ loggedIn: true });
    http.get('https://api.hcmute.edu.vn:8443/public/x').subscribe();
    const req = controller.expectOne('https://api.hcmute.edu.vn:8443/public/x');
    expect(req.request.headers.has('Authorization')).toBe(false);
  });

  it('yêu cầu GET tới googleapis không gắn Accept-Language', () => {
    const { http, controller } = setup({ loggedIn: false });
    http.get('https://people.googleapis.com/v1/people/me').subscribe();
    const req = controller.expectOne('https://people.googleapis.com/v1/people/me');
    expect(req.request.headers.has('Accept-Language')).toBe(false);
  });

  describe('TD-25: chỉ gắn token cho máy chủ của hệ thống', () => {
    const original = { serverUrl: environment.serverUrl, serverFileUrl: environment.serverFileUrl };

    beforeEach(() => {
      environment.serverUrl = 'https://api.example.org/';
      environment.serverFileUrl = 'https://files.example.org/';
    });
    afterEach(() => {
      Object.assign(environment, original);
    });

    function sentAuthorization(method: string, url: string, headers: Record<string, string> = {}): string | null {
      const { http, controller } = setup({ loggedIn: true });
      http.request(method, url, { headers }).subscribe();
      const req = controller.expectOne(url);
      req.flush({});
      return req.request.headers.get('Authorization');
    }

    it.each([
      ['GET', 'https://people.googleapis.com/v1/people/me'],
      ['POST', 'https://people.googleapis.com/v1/people/me'],
      ['GET', 'https://example.com/api/v1/users'],
      ['GET', '//example.com/api/v1/users'],
      ['GET', 'https://api.example.org.example.com/api/v1/users'],
      ['GET', 'http://api.example.org/api/v1/users'],
    ])('%s %s: không gắn token của hệ thống (ca âm)', (method, url) => {
      expect(sentAuthorization(method, url)).toBeNull();
    });

    it.each([
      ['API', 'https://api.example.org/api/v1/users'],
      ['dịch vụ tệp', 'https://files.example.org/rest/file/1'],
      ['cùng nguồn gốc với giao diện', '/api/v1/users'],
    ])('%s: vẫn gắn token', (_name, url) => {
      expect(sentAuthorization('GET', url)).toBe('Bearer jwt-gia');
    });

    it('serverUrl rỗng (reverse proxy cùng nguồn gốc): vẫn gắn cho API, không gắn cho máy chủ khác (ca biên)', () => {
      environment.serverUrl = '';
      environment.serverFileUrl = '';
      expect(sentAuthorization('GET', 'api/v1/users')).toBe('Bearer jwt-gia');
      TestBed.resetTestingModule();
      expect(sentAuthorization('GET', 'https://people.googleapis.com/v1/people/me')).toBeNull();
    });

    it('giữ nguyên Authorization do nơi gọi tự đặt cho googleapis (token của Google)', () => {
      expect(sentAuthorization('GET', 'https://people.googleapis.com/v1/people/me', { Authorization: 'Bearer google-gia' }))
        .toBe('Bearer google-gia');
    });
  });

  it('bật spinner khi gửi và tắt khi hoàn thành', () => {
    const { http, controller, spinner } = setup({ loggedIn: false });
    http.get('rest/demo').subscribe();
    expect(spinner.show).toHaveBeenCalledTimes(1);
    expect(spinner.hide).not.toHaveBeenCalled();
    controller.expectOne('rest/demo').flush({});
    expect(spinner.hide).toHaveBeenCalledTimes(1);
  });

  it.each([401, 403, 500])('lỗi %i: chuyển cho HandlerErrorService, tắt spinner và vẫn ném lỗi cho nơi gọi', (status) => {
    const { http, controller, handler, spinner } = setup({ loggedIn: true });
    let failure: unknown;
    http.get('rest/demo').subscribe({ error: (err: unknown) => { failure = err; } });
    controller.expectOne('rest/demo').flush({ message: 'x' }, { status, statusText: 'err' });
    expect(handler.handleError).toHaveBeenCalledTimes(1);
    expect(failure).toMatchObject({ status });
    expect(spinner.hide).toHaveBeenCalledTimes(1);
  });

  it('cảnh báo khi mở trong WebView của ứng dụng khác ngoài trang chủ', () => {
    const { http, controller, toastr } = setup({ loggedIn: false });
    vi.spyOn(window.navigator, 'userAgent', 'get').mockReturnValue('Mozilla/5.0 FBAV/400.0');
    window.history.pushState({}, '', '/mng/dashboard');
    http.get('rest/demo').subscribe();
    controller.expectOne('rest/demo').flush({});
    expect(toastr.warning).toHaveBeenCalledTimes(1);
  });

  it('không cảnh báo WebView ở trang chủ hoặc với trình duyệt thường (ca biên)', () => {
    const { http, controller, toastr } = setup({ loggedIn: false });
    vi.spyOn(window.navigator, 'userAgent', 'get').mockReturnValue('Mozilla/5.0 FBAV/400.0');
    http.get('rest/a').subscribe();
    controller.expectOne('rest/a').flush({});
    vi.spyOn(window.navigator, 'userAgent', 'get').mockReturnValue('Mozilla/5.0 Chrome/140');
    window.history.pushState({}, '', '/mng/dashboard');
    http.get('rest/b').subscribe();
    controller.expectOne('rest/b').flush({});
    expect(toastr.warning).not.toHaveBeenCalled();
  });

  it('SKIP_SPINNER = true không bật/tắt spinner toàn màn hình', () => {
    const { http, controller, spinner } = setup({ loggedIn: true });
    http.get('rest/poll', { context: new HttpContext().set(SKIP_SPINNER, true) }).subscribe();
    expect(spinner.show).not.toHaveBeenCalled();
    controller.expectOne('rest/poll').flush({});
    expect(spinner.hide).not.toHaveBeenCalled();
  });

  it('2 request song song chỉ bật spinner 1 lần và chỉ tắt khi cả 2 hoàn tất', () => {
    const { http, controller, spinner } = setup({ loggedIn: true });
    http.get('rest/a').subscribe();
    http.get('rest/b').subscribe();
    expect(spinner.show).toHaveBeenCalledTimes(1);
    controller.expectOne('rest/a').flush({});
    expect(spinner.hide).not.toHaveBeenCalled();
    controller.expectOne('rest/b').flush({});
    expect(spinner.hide).toHaveBeenCalledTimes(1);
  });
});
