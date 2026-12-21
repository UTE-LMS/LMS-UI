import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { UrlConstant } from '@constants/url.constant';
import { NotificationService } from './notification.service';

describe('Thông báo CLO–PI: hợp đồng API', () => {
  let service: NotificationService;
  let http: HttpTestingController;
  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [provideHttpClient(), provideHttpClientTesting()] });
    service = TestBed.inject(NotificationService);
    http = TestBed.inject(HttpTestingController);
  });
  afterEach(() => http.verify());

  it('AC lọc độc lập và phân trang zero-indexed', () => {
    service.list(1, 20, false, true).subscribe();
    const req = http.expectOne(r => r.url === UrlConstant.API.NOTIFICATIONS);
    expect(req.request.method).toBe('GET');
    expect(req.request.params.get('page')).toBe('1');
    expect(req.request.params.get('unread')).toBe('false');
    expect(req.request.params.get('resolved')).toBe('true');
    req.flush({ content: [], page: 1, size: 20, totalElements: 0, totalPages: 0, last: true });
  });

  it('AC đếm, đánh dấu đọc và xem sinh viên qua endpoint thực tế', () => {
    service.unreadCount().subscribe(result => expect(result.count).toBe(2));
    http.expectOne(`${UrlConstant.API.NOTIFICATIONS}/unread-count`).flush({ count: 2 });
    service.markRead('n1').subscribe();
    const mark = http.expectOne(`${UrlConstant.API.NOTIFICATIONS}/n1/read`);
    expect(mark.request.method).toBe('PUT');
    mark.flush(null);
    service.students('n1', 2, 20).subscribe();
    const students = http.expectOne(r => r.url === `${UrlConstant.API.NOTIFICATIONS}/n1/students`);
    expect(students.request.params.get('page')).toBe('2');
    students.flush({ content: [], page: 2, size: 20, totalElements: 0, totalPages: 0, last: true });
  });
});
