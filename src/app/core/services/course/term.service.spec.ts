import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { UrlConstant } from '@constants/url.constant';
import { INLINE_ERRORS } from '@interceptors/http-context.token';
import { IAcademicYearCreateRequest, ITermStatusUpdateRequest } from '@models/course/term.model';
import { TermService } from './term.service';

describe('TermService (F05a US-18, ADR 0018)', () => {
  let service: TermService;
  let http: HttpTestingController;
  const base = UrlConstant.API.TERMS;
  const termId = '671dcba5f123456789abcde0';

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    service = TestBed.inject(TermService);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  it('getTerms mặc định gọi GET /api/v1/terms kèm page=0, size=20 và hỗ trợ search/academicYear/status', () => {
    service.getTerms().subscribe();
    const req1 = http.expectOne(r => r.url === base);
    expect(req1.request.method).toBe('GET');
    expect(req1.request.params.get('page')).toBe('0');
    expect(req1.request.params.get('size')).toBe('20');
    expect(req1.request.params.has('search')).toBe(false);
    expect(req1.request.params.has('academicYear')).toBe(false);
    expect(req1.request.params.has('status')).toBe(false);
    req1.flush({ content: [], page: 0, size: 20, totalElements: 0, totalPages: 0, last: true });

    service.getTerms('  HK1 ', 'OPEN', 1, 20, '  2025-2026 ').subscribe();
    const req2 = http.expectOne(r => r.url === base);
    expect(req2.request.params.get('search')).toBe('HK1');
    expect(req2.request.params.get('academicYear')).toBe('2025-2026');
    expect(req2.request.params.get('status')).toBe('OPEN');
    expect(req2.request.params.get('page')).toBe('1');
    expect(req2.request.params.get('size')).toBe('20');
    req2.flush({ content: [], page: 1, size: 20, totalElements: 0, totalPages: 0, last: true });
  });

  it('getGroupedTerms gọi GET /api/v1/terms/grouped với search/status tùy chọn', () => {
    service.getGroupedTerms().subscribe();
    const req1 = http.expectOne(r => r.url === UrlConstant.API.TERMS_GROUPED);
    expect(req1.request.method).toBe('GET');
    expect(req1.request.params.keys()).toEqual([]);
    expect(req1.request.context.get(INLINE_ERRORS)).toBe(true);
    req1.flush([]);

    service.getGroupedTerms('  2025-2026 ', 'OPEN').subscribe();
    const req2 = http.expectOne(r => r.url === UrlConstant.API.TERMS_GROUPED);
    expect(req2.request.params.get('search')).toBe('2025-2026');
    expect(req2.request.params.get('status')).toBe('OPEN');
    req2.flush([]);
  });

  it('getTermById gọi GET /api/v1/terms/{id} kèm INLINE_ERRORS', () => {
    service.getTermById(termId).subscribe();
    const req = http.expectOne(UrlConstant.API.TERM_DETAIL(termId));
    expect(req.request.method).toBe('GET');
    expect(req.request.context.get(INLINE_ERRORS)).toBe(true);
    req.flush({});
  });

  it('createAcademicYear gửi academicYear qua POST /api/v1/terms/academic-years', () => {
    const body: IAcademicYearCreateRequest = { academicYear: '2025-2026' };
    service.createAcademicYear(body).subscribe();
    const req = http.expectOne(UrlConstant.API.TERM_ACADEMIC_YEARS);
    expect(req.request.method).toBe('POST');
    expect(req.request.body).toEqual(body);
    expect(req.request.context.get(INLINE_ERRORS)).toBe(true);
    req.flush({ academicYear: '2025-2026', terms: [] });
  });

  it('updateTermStatus gửi trạng thái và lý do tùy chọn qua PUT /api/v1/terms/{id}/status', () => {
    const body: ITermStatusUpdateRequest = {
      status: 'OPEN',
      reason: 'Mở lại học kỳ theo quyết định điều chỉnh',
    };
    service.updateTermStatus(termId, body).subscribe();
    const req = http.expectOne(UrlConstant.API.TERM_STATUS(termId));
    expect(req.request.method).toBe('PUT');
    expect(req.request.body).toEqual(body);
    expect(req.request.context.get(INLINE_ERRORS)).toBe(true);
    req.flush({});
  });

  it('deleteTerm gọi DELETE /api/v1/terms/{id}', () => {
    service.deleteTerm(termId).subscribe();
    const req = http.expectOne(UrlConstant.API.TERM_DETAIL(termId));
    expect(req.request.method).toBe('DELETE');
    expect(req.request.context.get(INLINE_ERRORS)).toBe(true);
    req.flush(null);
  });

  it('deleteAcademicYear gọi DELETE /api/v1/terms/academic-years/{academicYear}', () => {
    service.deleteAcademicYear('2025-2026').subscribe();
    const req = http.expectOne(UrlConstant.API.TERM_ACADEMIC_YEAR_DETAIL('2025-2026'));
    expect(req.request.method).toBe('DELETE');
    expect(req.request.context.get(INLINE_ERRORS)).toBe(true);
    req.flush(null);
  });
});
