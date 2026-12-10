import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { UrlConstant } from '@constants/url.constant';
import { INLINE_ERRORS } from '@interceptors/http-context.token';
import { SyllabusService } from './syllabus.service';

describe('SyllabusService (F03 Import CSV, Status & Lock)', () => {
  let service: SyllabusService;
  let http: HttpTestingController;
  const courseId = '671dcba5f123456789abcde1';
  const syllabusId = '671dcba5f123456789abcde2';

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    service = TestBed.inject(SyllabusService);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  it('getSyllabiByCourse gọi GET /api/v1/courses/{courseId}/syllabi', () => {
    service.getSyllabiByCourse(courseId).subscribe();
    const req = http.expectOne(UrlConstant.API.COURSE_SYLLABI(courseId));
    expect(req.request.method).toBe('GET');
    expect(req.request.params.has('status')).toBe(false);
    expect(req.request.params.has('effectiveFromTermId')).toBe(false);
    expect(req.request.params.has('search')).toBe(false);
    req.flush([]);
  });

  it('getSyllabiByCourse gửi đúng query params status, effectiveFromTermId và search (đã trim)', () => {
    service.getSyllabiByCourse(courseId, 'CONFIRMED', 'term_2026_1', '  v1.0  ').subscribe();
    const req = http.expectOne(r => r.url === UrlConstant.API.COURSE_SYLLABI(courseId));
    expect(req.request.method).toBe('GET');
    expect(req.request.params.get('status')).toBe('CONFIRMED');
    expect(req.request.params.get('effectiveFromTermId')).toBe('term_2026_1');
    expect(req.request.params.get('search')).toBe('v1.0');
    req.flush([]);
  });

  it('getSyllabiByProgramVersion gọi GET /api/v1/program-versions/{pvId}/syllabi kèm query params', () => {
    const pvId = 'pv_2026_se';
    service.getSyllabiByProgramVersion(pvId, courseId, 'CONFIRMED', 'term_2026_1', '  v2  ').subscribe();
    const req = http.expectOne(r => r.url === UrlConstant.API.PROGRAM_VERSION_SYLLABI(pvId));
    expect(req.request.method).toBe('GET');
    expect(req.request.params.get('courseId')).toBe(courseId);
    expect(req.request.params.get('status')).toBe('CONFIRMED');
    expect(req.request.params.get('effectiveFromTermId')).toBe('term_2026_1');
    expect(req.request.params.get('search')).toBe('v2');
    req.flush([]);
  });

  it('getSyllabusById gọi GET /api/v1/syllabi/{id}', () => {
    service.getSyllabusById(syllabusId).subscribe();
    const req = http.expectOne(UrlConstant.API.SYLLABUS_DETAIL(syllabusId));
    expect(req.request.method).toBe('GET');
    expect(req.request.context.get(INLINE_ERRORS)).toBe(true);
    req.flush({});
  });

  it('downloadImportTemplate hỗ trợ ?format=xlsx (không gửi part) và ?format=csv&part=clos|chapters', () => {
    service.downloadImportTemplate(courseId, 'xlsx', 'chapters').subscribe();
    const reqXlsx = http.expectOne(r => r.url === UrlConstant.API.COURSE_SYLLABI_IMPORT_TEMPLATE(courseId));
    expect(reqXlsx.request.method).toBe('GET');
    expect(reqXlsx.request.responseType).toBe('blob');
    expect(reqXlsx.request.params.get('format')).toBe('xlsx');
    expect(reqXlsx.request.params.has('part')).toBe(false);
    reqXlsx.flush(new Blob(['xlsx']));

    service.downloadImportTemplate(courseId, 'csv', 'clos').subscribe();
    const reqClos = http.expectOne(r => r.url === UrlConstant.API.COURSE_SYLLABI_IMPORT_TEMPLATE(courseId));
    expect(reqClos.request.params.get('format')).toBe('csv');
    expect(reqClos.request.params.get('part')).toBe('clos');
    reqClos.flush(new Blob(['cloCode,cloDescription,bloomLevel,defaultPassThreshold\n']));

    service.downloadImportTemplate(courseId, 'csv', 'chapters').subscribe();
    const reqChapters = http.expectOne(r => r.url === UrlConstant.API.COURSE_SYLLABI_IMPORT_TEMPLATE(courseId));
    expect(reqChapters.request.params.get('format')).toBe('csv');
    expect(reqChapters.request.params.get('part')).toBe('chapters');
    reqChapters.flush(new Blob(['code,title,description,cloCodes\n']));
  });

  it('previewImportSyllabusCsv ở chế độ CSV gửi cả file và chaptersFile; phản hồi có chapterCount và chapters', () => {
    const closFile = new File(['cloCode,cloDescription,bloomLevel,defaultPassThreshold\nCLO1,Mô tả,3,0.5'], 'clos.csv', { type: 'text/csv' });
    const chaptersFile = new File(['code,title,description,cloCodes\nCH1,Chương 1,,CLO1'], 'chapters.csv', { type: 'text/csv' });
    service.previewImportSyllabusCsv(courseId, '2026-v1', closFile, 'term_2026_1', chaptersFile).subscribe(res => {
      expect(res.chapterCount).toBe(1);
      expect(res.chapters).toHaveLength(1);
    });
    const req = http.expectOne(UrlConstant.API.COURSE_SYLLABI_IMPORT_PREVIEW(courseId));
    expect(req.request.method).toBe('POST');
    expect(req.request.body instanceof FormData).toBe(true);
    expect(req.request.context.get(INLINE_ERRORS)).toBe(true);
    const body = req.request.body as FormData;
    expect(body.get('version')).toBe('2026-v1');
    expect(body.has('programVersionId')).toBe(false);
    expect(body.get('effectiveFromTermId')).toBe('term_2026_1');
    expect(body.get('file')).toBe(closFile);
    expect(body.get('chaptersFile')).toBe(chaptersFile);
    req.flush({
      syllabusId,
      courseId,
      version: '2026-v1',
      status: 'CONFIRMED',
      verificationStatus: 'VERIFIED',
      cloCount: 1,
      chapterCount: 1,
      linkCount: 0,
      warnings: [],
      clos: [],
      chapters: [{ id: 'ch1', syllabusId, code: 'CH1', title: 'Chương 1', cloIds: ['c1'], clos: [] }],
      links: [],
    });
  });

  it('previewImportSyllabusCsv và importSyllabusCsv ở chế độ .xlsx tuyệt đối không gửi kèm chaptersFile', () => {
    const xlsxFile = new File(['xlsx-bytes'], 'syllabus.xlsx', {
      type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    });
    const strayChaptersFile = new File(['code,title,description,cloCodes\nCH1,Chương 1,,CLO1'], 'chapters.csv', { type: 'text/csv' });

    service.previewImportSyllabusCsv(courseId, '2026-v1', xlsxFile, undefined, strayChaptersFile).subscribe();
    const previewReq = http.expectOne(UrlConstant.API.COURSE_SYLLABI_IMPORT_PREVIEW(courseId));
    const previewBody = previewReq.request.body as FormData;
    expect(previewBody.get('file')).toBe(xlsxFile);
    expect(previewBody.has('chaptersFile')).toBe(false);
    previewReq.flush({
      syllabusId,
      courseId,
      version: '2026-v1',
      status: 'CONFIRMED',
      verificationStatus: 'VERIFIED',
      cloCount: 1,
      chapterCount: 1,
      linkCount: 0,
      warnings: [],
      clos: [],
      chapters: [],
      links: [],
    });

    service.importSyllabusCsv(courseId, '2026-v1', xlsxFile, null, strayChaptersFile).subscribe();
    const importReq = http.expectOne(UrlConstant.API.COURSE_SYLLABI_IMPORT(courseId));
    const importBody = importReq.request.body as FormData;
    expect(importBody.get('file')).toBe(xlsxFile);
    expect(importBody.has('chaptersFile')).toBe(false);
    importReq.flush({});
  });

  it('lockSyllabus gửi PUT tới /syllabi/{id}/lock và đổi trạng thái sang ARCHIVED', () => {
    service.lockSyllabus(syllabusId).subscribe(res => {
      expect(res.status).toBe('ARCHIVED');
    });
    const req = http.expectOne(UrlConstant.API.SYLLABUS_LOCK(syllabusId));
    expect(req.request.method).toBe('PUT');
    expect(req.request.context.get(INLINE_ERRORS)).toBe(true);
    req.flush({ id: syllabusId, courseId, version: '2026-v1', status: 'ARCHIVED' });
  });

  it('importSyllabusCsv ở chế độ CSV gửi POST multipart tới /import kèm file và chaptersFile', () => {
    const closFile = new File(['cloCode,cloDescription,bloomLevel,defaultPassThreshold\nCLO1,Mô tả,3,0.5'], 'clos.csv', { type: 'text/csv' });
    const chaptersFile = new File(['code,title,description,cloCodes\nCH1,Chương 1,,CLO1'], 'chapters.csv', { type: 'text/csv' });
    service.importSyllabusCsv(courseId, '2026-v1', closFile, null, chaptersFile).subscribe();
    const req = http.expectOne(UrlConstant.API.COURSE_SYLLABI_IMPORT(courseId));
    expect(req.request.method).toBe('POST');
    expect(req.request.body instanceof FormData).toBe(true);
    const body = req.request.body as FormData;
    expect(body.get('version')).toBe('2026-v1');
    expect(body.has('programVersionId')).toBe(false);
    expect(body.get('file')).toBe(closFile);
    expect(body.get('chaptersFile')).toBe(chaptersFile);
    req.flush({});
  });

  it('confirmImport gửi POST tới /syllabi/{id}/confirm-import', () => {
    service.confirmImport(syllabusId).subscribe();
    const req = http.expectOne(UrlConstant.API.SYLLABUS_CONFIRM_IMPORT(syllabusId));
    expect(req.request.method).toBe('POST');
    req.flush({});
  });

  it('updateSyllabusStatus gửi PUT /api/v1/syllabi/{id}/status', () => {
    service.updateSyllabusStatus(syllabusId, 'CONFIRMED').subscribe();
    const req = http.expectOne(UrlConstant.API.SYLLABUS_STATUS(syllabusId));
    expect(req.request.method).toBe('PUT');
    expect(req.request.body).toEqual({ status: 'CONFIRMED' });
    expect(req.request.context.get(INLINE_ERRORS)).toBe(true);
    req.flush({});
  });

  it('getChapters gọi GET /api/v1/syllabi/{syllabusId}/chapters', () => {
    service.getChapters(syllabusId).subscribe(res => {
      expect(res).toHaveLength(1);
    });
    const req = http.expectOne(UrlConstant.API.SYLLABUS_CHAPTERS(syllabusId));
    expect(req.request.method).toBe('GET');
    expect(req.request.context.get(INLINE_ERRORS)).toBe(true);
    req.flush([{ id: 'ch1', syllabusId, code: 'CH1', title: 'Chương 1', cloIds: [], clos: [] }]);
  });
});
