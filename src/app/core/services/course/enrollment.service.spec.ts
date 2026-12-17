import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { UrlConstant } from '@constants/url.constant';
import { INLINE_ERRORS, REQUEST_TIMEOUT_MS } from '@interceptors/http-context.token';
import { EnrollmentService } from './enrollment.service';

/** DỮ LIỆU THỬ NGHIỆM: ID và mã sinh viên giả. */
describe('EnrollmentService (F05a US-20)', () => {
  let service: EnrollmentService;
  let http: HttpTestingController;
  const sectionId = '671dcba5f123456789abcd01';

  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [provideHttpClient(), provideHttpClientTesting()] });
    service = TestBed.inject(EnrollmentService);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  it('getEnrollments không lọc: GET /sections/{id}/enrollments gửi page=0, size=20 và nhận studentName (kể cả null)', () => {
    let resultEnrollments: { studentCode: string; studentName?: string | null; }[] = [];
    service.getEnrollments(sectionId).subscribe(res => {
      resultEnrollments = res.enrollments;
    });
    const req = http.expectOne(r => r.url === UrlConstant.API.SECTION_ENROLLMENTS(sectionId));
    expect(req.request.method).toBe('GET');
    expect(req.request.params.get('page')).toBe('0');
    expect(req.request.params.get('size')).toBe('20');
    expect(req.request.params.has('status')).toBe(false);
    expect(req.request.params.has('search')).toBe(false);
    req.flush({
      sectionId,
      enrolled: 2,
      withdrawn: 0,
      enrollments: [
        { id: 'e1', sectionId, studentId: 'st1', studentCode: 'SV-0001', studentName: 'Nguyễn Văn Thử', status: 'ENROLLED' },
        { id: 'e2', sectionId, studentId: 'st2', studentCode: 'SV-0002', studentName: null, status: 'ENROLLED' },
      ],
      page: 0,
      size: 20,
      totalElements: 2,
      totalPages: 1,
      last: true,
    });
    expect(resultEnrollments[0].studentName).toBe('Nguyễn Văn Thử');
    expect(resultEnrollments[1].studentName).toBeNull();
  });

  it('getEnrollments gửi status, search (đã trim), page và size khi lọc', () => {
    service.getEnrollments(sectionId, 'WITHDRAWN', '  SV01 ', 2, 50).subscribe();
    const req = http.expectOne(r => r.url === UrlConstant.API.SECTION_ENROLLMENTS(sectionId));
    expect(req.request.params.get('status')).toBe('WITHDRAWN');
    expect(req.request.params.get('search')).toBe('SV01');
    expect(req.request.params.get('page')).toBe('2');
    expect(req.request.params.get('size')).toBe('50');
    req.flush({});
  });

  it('US-20/AC-1: importEnrollments gửi multipart với trường "file" và tắt hết-thời-gian mặc định', () => {
    const file = new File(['studentCode\nSV-0001\n'], 'lop.csv', { type: 'text/csv' });
    service.importEnrollments(sectionId, file).subscribe();
    const req = http.expectOne(UrlConstant.API.SECTION_ENROLLMENT_IMPORT(sectionId));
    expect(req.request.method).toBe('POST');
    expect(req.request.body).toBeInstanceOf(FormData);
    expect((req.request.body as FormData).get('file')).toBeInstanceOf(File);
    expect(req.request.context.get(INLINE_ERRORS)).toBe(true);
    expect(req.request.context.get(REQUEST_TIMEOUT_MS)).toBe(0);
    req.flush({});
  });

  it('US-20/AC-4: updateStatus gửi status qua PUT /enrollments/{id}/status và trả về studentName', () => {
    let withdrawnName: string | null | undefined;
    service.updateStatus('e1', 'WITHDRAWN').subscribe(res => {
      withdrawnName = res.studentName;
    });
    const first = http.expectOne(UrlConstant.API.ENROLLMENT_STATUS('e1'));
    expect(first.request.method).toBe('PUT');
    expect(first.request.body).toEqual({ status: 'WITHDRAWN' });
    first.flush({ id: 'e1', sectionId, studentId: 'st1', studentCode: 'SV-0001', studentName: 'Nguyễn Văn Thử', status: 'WITHDRAWN' });
    expect(withdrawnName).toBe('Nguyễn Văn Thử');

    let reEnrolledName: string | null | undefined;
    service.updateStatus('e1', 'ENROLLED').subscribe(res => {
      reEnrolledName = res.studentName;
    });
    const second = http.expectOne(UrlConstant.API.ENROLLMENT_STATUS('e1'));
    expect(second.request.body).toEqual({ status: 'ENROLLED' });
    second.flush({ id: 'e1', sectionId, studentId: 'st1', studentCode: 'SV-0001', studentName: null, status: 'ENROLLED' });
    expect(reEnrolledName).toBeNull();
  });

  it('getEnrollmentsBySections: GET /sections/enrollments với nhiều sectionIds lặp, status, search, page/size phân trang', () => {
    let result: unknown;
    service.getEnrollmentsBySections(['sec-1', 'sec-2'], 'ENROLLED', 'SV-0001', 1, 20).subscribe(res => {
      result = res;
    });
    const req = http.expectOne(r => r.url === UrlConstant.API.SECTIONS_ENROLLMENTS_BATCH);
    expect(req.request.method).toBe('GET');
    expect(req.request.params.getAll('sectionIds')).toEqual(['sec-1', 'sec-2']);
    expect(req.request.params.get('status')).toBe('ENROLLED');
    expect(req.request.params.get('search')).toBe('SV-0001');
    expect(req.request.params.get('page')).toBe('1');
    expect(req.request.params.get('size')).toBe('20');
    const pagePayload = {
      content: [
        { studentId: 'st-1', studentCode: 'SV-0001', studentName: 'Nguyễn Văn Thử', sectionIds: ['sec-1', 'sec-2'] },
        { studentId: 'st-2', studentCode: null, studentName: null, sectionIds: ['sec-1'] },
      ],
      page: 1,
      size: 20,
      totalElements: 22,
      totalPages: 2,
      last: true,
    };
    req.flush(pagePayload);
    expect(result).toEqual(pagePayload);
  });

  it('downloadSectionImportTemplate tải CSV mẫu theo lớp', () => {
    service.downloadSectionImportTemplate(sectionId).subscribe();
    const req = http.expectOne(UrlConstant.API.SECTION_ENROLLMENT_IMPORT_TEMPLATE(sectionId));
    expect(req.request.method).toBe('GET');
    expect(req.request.responseType).toBe('blob');
    req.flush(new Blob(['studentCode,cohort\n'], { type: 'text/csv' }));
  });

  it('downloadBulkImportTemplate và importEnrollmentsBulk gọi đúng endpoint hàng loạt', () => {
    service.downloadBulkImportTemplate().subscribe();
    const tplReq = http.expectOne(UrlConstant.API.ENROLLMENT_BULK_IMPORT_TEMPLATE);
    expect(tplReq.request.method).toBe('GET');
    tplReq.flush(new Blob(['sectionCode,studentCode,cohort\n'], { type: 'text/csv' }));

    const file = new File(['sectionCode,studentCode,cohort\nSEC1,SV01,K2024\n'], 'bulk.csv', { type: 'text/csv' });
    service.importEnrollmentsBulk(file).subscribe();
    const impReq = http.expectOne(UrlConstant.API.ENROLLMENT_BULK_IMPORT);
    expect(impReq.request.method).toBe('POST');
    expect(impReq.request.body).toBeInstanceOf(FormData);
    impReq.flush({ totalRows: 1, successCount: 1, failureCount: 0, errors: [] });
  });
});
