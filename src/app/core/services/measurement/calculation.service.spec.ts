import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { UrlConstant } from '@constants/url.constant';
import { CalculationService } from './calculation.service';

describe('CalculationService', () => {
  let service: CalculationService;
  let httpMock: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    service = TestBed.inject(CalculationService);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpMock.verify();
  });

  it('should trigger calculation run via POST', () => {
    service.triggerCalculation({ scope: 'SECTION', sectionIds: ['s1'], official: true }).subscribe();
    const req = httpMock.expectOne(UrlConstant.API.CALCULATION_RUNS);
    expect(req.request.method).toBe('POST');
    expect((req.request.body as { scope: string; }).scope).toBe('SECTION');
    req.flush({ id: 'run1', status: 'SUCCESS' });
  });

  it('should fetch paginated calculation runs', () => {
    service.getCalculationRuns('pv1', 1, 10).subscribe(res => {
      expect(res.totalElements).toBe(1);
    });
    const req = httpMock.expectOne(
      r => r.url === UrlConstant.API.CALCULATION_RUNS
        && r.params.get('programVersionId') === 'pv1'
        && r.params.get('page') === '1'
        && r.params.get('size') === '10',
    );
    expect(req.request.method).toBe('GET');
    req.flush({ content: [{ id: 'run1' }], page: 1, size: 10, totalElements: 1, totalPages: 1, last: true });
  });

  it('should fetch paginated aggregate results filtered by level', () => {
    service.getAggregateResults('run1', 'PLO', undefined, 0, 20).subscribe(res => {
      expect(res.content).toEqual([]);
    });
    const req = httpMock.expectOne(
      r => r.url === UrlConstant.API.CALCULATION_RUN_AGGREGATE_RESULTS('run1')
        && r.params.get('level') === 'PLO'
        && r.params.get('page') === '0'
        && r.params.get('size') === '20',
    );
    expect(req.request.method).toBe('GET');
    req.flush({ content: [], page: 0, size: 20, totalElements: 0, totalPages: 0, last: true });
  });

  it('should fetch paginated student results with filters and handle 400 error', () => {
    service.getStudentResults('run1', {
      level: 'CLO',
      subjectId: 'clo1',
      studentId: 'stu1',
      passed: false,
      page: 0,
      size: 50,
    }).subscribe();
    const req = httpMock.expectOne(
      r => r.url === UrlConstant.API.CALCULATION_RUN_STUDENT_RESULTS('run1')
        && r.params.get('level') === 'CLO'
        && r.params.get('subjectId') === 'clo1'
        && r.params.get('studentId') === 'stu1'
        && r.params.get('passed') === 'false'
        && r.params.get('size') === '50',
    );
    expect(req.request.method).toBe('GET');
    req.flush({ content: [], page: 0, size: 50, totalElements: 0, totalPages: 0, last: true });

    let status = 0;
    service.getStudentResults('run1', { page: -1, size: 200 }).subscribe({
      error: (err: { status: number; }) => { status = err.status; },
    });
    const badReq = httpMock.expectOne(r => r.url === UrlConstant.API.CALCULATION_RUN_STUDENT_RESULTS('run1'));
    badReq.flush({ message: 'Kích thước trang tối đa 100' }, { status: 400, statusText: 'Bad Request' });
    expect(status).toBe(400);
  });

  it('bỏ qua các trường chuỗi rỗng, khoảng trắng, null và mảng rỗng trong body và query params', () => {
    service.triggerCalculation({
      scope: 'SECTION',
      programVersionId: '   ',
      termId: null,
      sectionIds: [' s1 ', '  '],
      courseIds: [],
      cohorts: [''],
      official: true,
    }).subscribe();
    const postReq = httpMock.expectOne(UrlConstant.API.CALCULATION_RUNS);
    expect(postReq.request.body).toEqual({
      scope: 'SECTION',
      sectionIds: ['s1'],
      official: true,
    });
    expect(Object.keys(postReq.request.body as object)).not.toContain('programVersionId');
    expect(Object.keys(postReq.request.body as object)).not.toContain('termId');
    expect(Object.keys(postReq.request.body as object)).not.toContain('courseIds');
    expect(Object.keys(postReq.request.body as object)).not.toContain('cohorts');
    postReq.flush({ id: 'run1', status: 'SUCCESS' });

    service.getCalculationRuns('   ', 0, 20).subscribe();
    const runsReq = httpMock.expectOne(r => r.url === UrlConstant.API.CALCULATION_RUNS);
    expect(runsReq.request.params.has('programVersionId')).toBe(false);
    runsReq.flush({ content: [], page: 0, size: 20, totalElements: 0, totalPages: 0, last: true });

    service.getAggregateResults('run1', undefined, '  ', 0, 20).subscribe();
    const aggReq = httpMock.expectOne(r => r.url === UrlConstant.API.CALCULATION_RUN_AGGREGATE_RESULTS('run1'));
    expect(aggReq.request.params.has('sectionId')).toBe(false);
    aggReq.flush({ content: [], page: 0, size: 20, totalElements: 0, totalPages: 0, last: true });

    service.getStudentResults('run1', { sectionId: ' ', studentId: '  ', subjectId: '' }).subscribe();
    const stuReq = httpMock.expectOne(r => r.url === UrlConstant.API.CALCULATION_RUN_STUDENT_RESULTS('run1'));
    expect(stuReq.request.params.has('sectionId')).toBe(false);
    expect(stuReq.request.params.has('studentId')).toBe(false);
    expect(stuReq.request.params.has('subjectId')).toBe(false);
    stuReq.flush({ content: [], page: 0, size: 20, totalElements: 0, totalPages: 0, last: true });
  });

  it('gọi GET excluded-students kèm bộ lọc status, phân trang và xử lý lỗi 403 (ADR 0029)', () => {
    service.getExcludedStudents('run1', 'ACTIVE', 1, 10).subscribe(res => {
      expect(res.totalElements).toBe(1);
      expect(res.content[0].studentCode).toBe('SV001');
    });
    const req = httpMock.expectOne(
      r => r.url === UrlConstant.API.CALCULATION_RUN_EXCLUDED_STUDENTS('run1')
        && r.params.get('status') === 'ACTIVE'
        && r.params.get('page') === '1'
        && r.params.get('size') === '10',
    );
    expect(req.request.method).toBe('GET');
    req.flush({
      content: [
        {
          studentId: 'stu-1',
          studentCode: 'SV001',
          fullName: 'Nguyen Van A (DỮ LIỆU THỬ NGHIỆM)',
          cohort: 'K2024',
          programVersionId: 'pv-1',
          statusAtRun: 'ACTIVE',
          reason: 'Chưa tốt nghiệp',
        },
      ],
      page: 1,
      size: 10,
      totalElements: 1,
      totalPages: 1,
      last: true,
    });

    // Không truyền status thì không gửi query param status
    service.getExcludedStudents('run1').subscribe();
    const allReq = httpMock.expectOne(
      r => r.url === UrlConstant.API.CALCULATION_RUN_EXCLUDED_STUDENTS('run1')
        && !r.params.has('status')
        && r.params.get('page') === '0'
        && r.params.get('size') === '20',
    );
    expect(allReq.request.method).toBe('GET');
    allReq.flush({ content: [], page: 0, size: 20, totalElements: 0, totalPages: 0, last: true });

    // Ca âm: LECTURER gọi bị 403
    let errStatus = 0;
    service.getExcludedStudents('run1', 'SUSPENDED').subscribe({
      error: (err: { status: number; }) => { errStatus = err.status; },
    });
    const forbiddenReq = httpMock.expectOne(
      r => r.url === UrlConstant.API.CALCULATION_RUN_EXCLUDED_STUDENTS('run1')
        && r.params.get('status') === 'SUSPENDED',
    );
    forbiddenReq.flush({ message: 'Không đủ quyền' }, { status: 403, statusText: 'Forbidden' });
    expect(errStatus).toBe(403);
  });
});
