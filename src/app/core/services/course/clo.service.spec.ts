import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { UrlConstant } from '@constants/url.constant';
import { INLINE_ERRORS } from '@interceptors/http-context.token';
import { CloService } from './clo.service';

describe('CloService (CLO & Import CLO-PI liên khoa)', () => {
  let service: CloService;
  let http: HttpTestingController;
  const syllabusId = '671dcba5f123456789abcde2';
  const pvId = '671dcba5f123456789abcdef';

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    service = TestBed.inject(CloService);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  it('getClosBySyllabus gọi GET /api/v1/syllabi/{syllabusId}/clos', () => {
    service.getClosBySyllabus(syllabusId).subscribe();
    const req = http.expectOne(UrlConstant.API.SYLLABUS_CLOS(syllabusId));
    expect(req.request.method).toBe('GET');
    req.flush([]);
  });

  it('getCloPiLinks hỗ trợ lọc tùy chọn theo programVersionId', () => {
    service.getCloPiLinks(syllabusId).subscribe();
    const reqAll = http.expectOne(r => r.url === UrlConstant.API.SYLLABUS_CLO_PI_LINKS(syllabusId));
    expect(reqAll.request.params.has('programVersionId')).toBe(false);
    reqAll.flush([]);

    service.getCloPiLinks(syllabusId, pvId).subscribe();
    const reqFiltered = http.expectOne(r => r.url === UrlConstant.API.SYLLABUS_CLO_PI_LINKS(syllabusId));
    expect(reqFiltered.request.params.get('programVersionId')).toBe(pvId);
    reqFiltered.flush([]);
  });

  it('getCloPiMatrix truyền query param programVersionId', () => {
    service.getCloPiMatrix(syllabusId, pvId).subscribe();
    const req = http.expectOne(r => r.url === UrlConstant.API.SYLLABUS_CLO_PI_MATRIX(syllabusId));
    expect(req.request.method).toBe('GET');
    expect(req.request.params.get('programVersionId')).toBe(pvId);
    req.flush({ syllabusId, programVersionId: pvId, clos: [], pis: [], links: [] });
  });

  it('downloadCloPiLinksImportTemplate gọi GET /clo-pi-links/import-template với format csv/xlsx', () => {
    service.downloadCloPiLinksImportTemplate(syllabusId, pvId, 'csv').subscribe();
    const csvReq = http.expectOne(r => r.url === UrlConstant.API.SYLLABUS_CLO_PI_LINKS_IMPORT_TEMPLATE(syllabusId));
    expect(csvReq.request.method).toBe('GET');
    expect(csvReq.request.responseType).toBe('blob');
    expect(csvReq.request.params.has('format')).toBe(false);
    expect(csvReq.request.params.get('programVersionId')).toBe(pvId);
    csvReq.flush(new Blob(['cloCode,piCode,linkWeight\n']));

    service.downloadCloPiLinksImportTemplate(syllabusId, pvId, 'xlsx').subscribe();
    const xlsxReq = http.expectOne(r => r.url === UrlConstant.API.SYLLABUS_CLO_PI_LINKS_IMPORT_TEMPLATE(syllabusId));
    expect(xlsxReq.request.method).toBe('GET');
    expect(xlsxReq.request.responseType).toBe('blob');
    expect(xlsxReq.request.params.get('programVersionId')).toBe(pvId);
    expect(xlsxReq.request.params.get('format')).toBe('xlsx');
    xlsxReq.flush(new Blob(['PK']));
  });

  it('previewImportCloPiLinks và importCloPiLinks gửi multipart + programVersionId', () => {
    const file = new File(['cloCode,piCode,linkWeight\nCLO1,PI1.1,0.5'], 'links.csv', { type: 'text/csv' });

    service.previewImportCloPiLinks(syllabusId, pvId, file).subscribe();
    const pvReq = http.expectOne(r => r.url === UrlConstant.API.SYLLABUS_CLO_PI_LINKS_IMPORT_PREVIEW(syllabusId));
    expect(pvReq.request.method).toBe('POST');
    expect(pvReq.request.params.get('programVersionId')).toBe(pvId);
    expect((pvReq.request.body as FormData).get('file')).toBe(file);
    expect(pvReq.request.context.get(INLINE_ERRORS)).toBe(true);
    pvReq.flush({ syllabusId, programVersionId: pvId, linkCount: 1, preview: true, warnings: [], links: [] });

    service.importCloPiLinks(syllabusId, pvId, file).subscribe();
    const impReq = http.expectOne(r => r.url === UrlConstant.API.SYLLABUS_CLO_PI_LINKS_IMPORT(syllabusId));
    expect(impReq.request.method).toBe('POST');
    expect(impReq.request.params.get('programVersionId')).toBe(pvId);
    expect((impReq.request.body as FormData).get('file')).toBe(file);
    expect(impReq.request.context.get(INLINE_ERRORS)).toBe(true);
    impReq.flush({ syllabusId, programVersionId: pvId, linkCount: 1, preview: false, warnings: [], links: [] });
  });
});
