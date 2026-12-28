import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { UrlConstant } from '@constants/url.constant';
import { INLINE_ERRORS } from '@interceptors/http-context.token';
import { IAssessmentItem, IAssessmentRequest } from '@models/assessment/assessment.model';
import { AssessmentService } from './assessment.service';

/** DỮ LIỆU THỬ NGHIỆM: ID và mã bài đánh giá giả. */
describe('AssessmentService (F04 US-15, US-16, NEW-01, ADR 0014)', () => {
  let service: AssessmentService;
  let http: HttpTestingController;
  const id = '671dcba5f123456789abcd31';
  const sectionId = '671dcba5f123456789abcd01';
  const syllabusId = '671dcba5f123456789abcd02';

  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [provideHttpClient(), provideHttpClientTesting()] });
    service = TestBed.inject(AssessmentService);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  it('getTemplates: GET /syllabi/{id}/assessment-templates', () => {
    service.getTemplates(syllabusId).subscribe();
    const req = http.expectOne(UrlConstant.API.SYLLABUS_ASSESSMENT_TEMPLATES(syllabusId));
    expect(req.request.method).toBe('GET');
    expect(req.request.context.get(INLINE_ERRORS)).toBe(true);
    req.flush([]);
  });

  it('createTemplate: POST body nguyên vẹn', () => {
    const body: IAssessmentRequest = { code: 'GK', name: 'Giữa kỳ' };
    service.createTemplate(syllabusId, body).subscribe();
    const req = http.expectOne(UrlConstant.API.SYLLABUS_ASSESSMENT_TEMPLATES(syllabusId));
    expect(req.request.method).toBe('POST');
    expect(req.request.body).toEqual(body);
    req.flush({});
  });

  it('getSectionAssessments: GET /sections/{id}/assessments', () => {
    service.getSectionAssessments(sectionId).subscribe();
    const req = http.expectOne(UrlConstant.API.SECTION_ASSESSMENTS(sectionId));
    expect(req.request.method).toBe('GET');
    req.flush([]);
  });

  it('US-15/AC-1: createSectionAssessment gửi templateId mà không kèm items', () => {
    const body: IAssessmentRequest = { code: 'CK', name: 'Cuối kỳ', templateId: '671dcba5f123456789abcd41' };
    service.createSectionAssessment(sectionId, body).subscribe();
    const req = http.expectOne(UrlConstant.API.SECTION_ASSESSMENTS(sectionId));
    expect(req.request.method).toBe('POST');
    expect((req.request.body as IAssessmentRequest).templateId).toBe('671dcba5f123456789abcd41');
    expect((req.request.body as IAssessmentRequest).items).toBeUndefined();
    req.flush({});
  });

  it('getAssessment: GET /assessments/{id}', () => {
    service.getAssessment(id).subscribe();
    const req = http.expectOne(UrlConstant.API.ASSESSMENT_DETAIL(id));
    expect(req.request.method).toBe('GET');
    req.flush({});
  });

  it('updateAssessment: PUT /assessments/{id}', () => {
    service.updateAssessment(id, { name: 'Tên mới' }).subscribe();
    const req = http.expectOne(UrlConstant.API.ASSESSMENT_DETAIL(id));
    expect(req.request.method).toBe('PUT');
    expect(req.request.body).toEqual({ name: 'Tên mới' });
    req.flush({});
  });

  it('US-15/AC-2: replaceItems gửi toàn bộ items kèm outcomeMappings qua PUT /assessments/{id}/items', () => {
    const items: IAssessmentItem[] = [{
      code: 'C1', bloomLevel: 4,
      outcomeMappings: [{ cloId: 'clo1', maxScore: 3 }],
    }];
    service.replaceItems(id, { items }).subscribe();
    const req = http.expectOne(UrlConstant.API.ASSESSMENT_ITEMS(id));
    expect(req.request.method).toBe('PUT');
    expect(req.request.body).toEqual({ items });
    req.flush({});
  });

  it('NEW-01/AC-6: getCoverage gọi GET /assessments/{id}/coverage', () => {
    service.getCoverage(id).subscribe();
    const req = http.expectOne(UrlConstant.API.ASSESSMENT_COVERAGE(id));
    expect(req.request.method).toBe('GET');
    req.flush({ totalItemsSum: 0, byClo: [], byBloom: [] });
  });

  it('ADR 0014: lock và unlock gọi POST đúng URL', () => {
    service.lock(id).subscribe();
    const lockReq = http.expectOne(UrlConstant.API.ASSESSMENT_LOCK(id));
    expect(lockReq.request.method).toBe('POST');
    expect(lockReq.request.body).toBeNull();
    lockReq.flush({});

    service.unlock(id).subscribe();
    const unlockReq = http.expectOne(UrlConstant.API.ASSESSMENT_UNLOCK(id));
    expect(unlockReq.request.method).toBe('POST');
    expect(unlockReq.request.body).toBeNull();
    unlockReq.flush({});
  });

  it('deleteAssessment gọi DELETE /assessments/{id}', () => {
    service.deleteAssessment(id).subscribe();
    const delReq = http.expectOne(UrlConstant.API.ASSESSMENT_DETAIL(id));
    expect(delReq.request.method).toBe('DELETE');
    delReq.flush(null);
  });

  it('getScores gọi GET /assessments/{id}/scores kèm search, page, size và trả PageResponse', () => {
    service.getScores(id, '  SV001 ', 1, 20).subscribe(res => {
      expect(res.totalElements).toBe(1);
      expect(res.content.length).toBe(1);
      expect(res.content[0].studentCode).toBe('SV001');
    });
    const req = http.expectOne(r => r.url === UrlConstant.API.ASSESSMENT_SCORES(id));
    expect(req.request.method).toBe('GET');
    expect(req.request.params.get('page')).toBe('1');
    expect(req.request.params.get('size')).toBe('20');
    expect(req.request.params.get('search')).toBe('SV001');
    req.flush({
      content: [{ id: 'sc1', sectionId: 'sec1', assessmentId: id, studentId: 'st1', studentCode: 'SV001', itemId: 'i1', itemCode: 'Q1', cloId: 'c1', cloCode: 'CLO1', rawScore: 8, maxScore: 10 }],
      page: 1,
      size: 20,
      totalElements: 1,
      totalPages: 2,
      last: true,
    });
  });

  it('getSectionAssessmentScores và exportScores/exportSectionAssessmentScores gọi đúng endpoint và query', () => {
    service.getSectionAssessmentScores(sectionId, id, 'CLO1', 0, 20).subscribe();
    const secScoresReq = http.expectOne(r => r.url === UrlConstant.API.SECTION_ASSESSMENT_SCORES(sectionId, id));
    expect(secScoresReq.request.method).toBe('GET');
    expect(secScoresReq.request.params.get('search')).toBe('CLO1');
    expect(secScoresReq.request.params.get('page')).toBe('0');
    expect(secScoresReq.request.params.get('size')).toBe('20');
    secScoresReq.flush({ content: [], page: 0, size: 20, totalElements: 0, totalPages: 0, last: true });

    service.exportScores(id, 'xlsx', 'SV001').subscribe(res => {
      expect(res.body).toBeInstanceOf(Blob);
    });
    const expReq = http.expectOne(r => r.url === UrlConstant.API.ASSESSMENT_SCORES_EXPORT(id));
    expect(expReq.request.method).toBe('GET');
    expect(expReq.request.responseType).toBe('blob');
    expect(expReq.request.params.get('format')).toBe('xlsx');
    expect(expReq.request.params.get('search')).toBe('SV001');
    expReq.flush(new Blob(['xlsx']));

    service.exportSectionAssessmentScores(sectionId, id, 'csv').subscribe();
    const secExpReq = http.expectOne(r => r.url === UrlConstant.API.SECTION_ASSESSMENT_SCORES_EXPORT(sectionId, id));
    expect(secExpReq.request.params.get('format')).toBe('csv');
    expect(secExpReq.request.params.has('search')).toBe(false);
    secExpReq.flush(new Blob(['csv']));
  });

  it('downloadImportTemplate truyền format, chapterIds và part (items | cloWeights) đúng quy cách', () => {
    service.downloadImportTemplate(syllabusId, 'xlsx', ['ch1', 'ch2']).subscribe();
    const xlsxReq = http.expectOne(r => r.url === UrlConstant.API.SYLLABUS_ASSESSMENT_IMPORT_TEMPLATE(syllabusId));
    expect(xlsxReq.request.method).toBe('GET');
    expect(xlsxReq.request.params.get('format')).toBe('xlsx');
    expect(xlsxReq.request.params.getAll('chapterIds')).toEqual(['ch1', 'ch2']);
    expect(xlsxReq.request.params.has('part')).toBe(false);
    xlsxReq.flush(new Blob(['xlsx']));

    service.downloadImportTemplate(syllabusId, 'csv', ['ch1'], 'cloWeights').subscribe();
    const cwReq = http.expectOne(r => r.url === UrlConstant.API.SYLLABUS_ASSESSMENT_IMPORT_TEMPLATE(syllabusId));
    expect(cwReq.request.params.get('format')).toBe('csv');
    expect(cwReq.request.params.get('part')).toBe('cloWeights');
    expect(cwReq.request.params.getAll('chapterIds')).toEqual(['ch1']);
    cwReq.flush(new Blob(['csv']));

    service.downloadImportTemplate(syllabusId, 'csv', undefined, 'items').subscribe();
    const itemsReq = http.expectOne(r => r.url === UrlConstant.API.SYLLABUS_ASSESSMENT_IMPORT_TEMPLATE(syllabusId));
    expect(itemsReq.request.params.get('format')).toBe('csv');
    expect(itemsReq.request.params.get('part')).toBe('items');
    expect(itemsReq.request.params.has('chapterIds')).toBe(false);
    itemsReq.flush(new Blob(['csv']));
  });

  it('import/preview gửi kèm cloWeightsFile trong FormData khi có và bỏ qua khi không có', () => {
    const itemsCsv = new File(['itemCode,bloomLevel,cloCode,maxScore\nQ1,2,CLO1,5'], 'items.csv', { type: 'text/csv' });
    const cwCsv = new File(['cloCode,cloWeight\nCLO1,0.5'], 'clo-weights.csv', { type: 'text/csv' });
    const meta = { code: 'GK', name: 'Giữa kỳ', chapterIds: ['ch1'] };

    service.previewSectionImport(sectionId, meta, itemsCsv, cwCsv).subscribe();
    const secPrev = http.expectOne(UrlConstant.API.SECTION_ASSESSMENTS_IMPORT_PREVIEW(sectionId));
    expect((secPrev.request.body as FormData).get('file')).toBe(itemsCsv);
    expect((secPrev.request.body as FormData).get('cloWeightsFile')).toBe(cwCsv);
    expect((secPrev.request.body as FormData).getAll('chapterIds')).toEqual(['ch1']);
    secPrev.flush({});

    service.importTemplateAssessment(syllabusId, meta, itemsCsv).subscribe();
    const tplImp = http.expectOne(UrlConstant.API.SYLLABUS_ASSESSMENT_TEMPLATES_IMPORT(syllabusId));
    expect((tplImp.request.body as FormData).get('file')).toBe(itemsCsv);
    expect((tplImp.request.body as FormData).has('cloWeightsFile')).toBe(false);
    tplImp.flush({});

    service.previewItemsImport(id, itemsCsv, ['ch1'], cwCsv).subscribe();
    const itemsPrev = http.expectOne(UrlConstant.API.ASSESSMENT_ITEMS_IMPORT_PREVIEW(id));
    expect((itemsPrev.request.body as FormData).get('file')).toBe(itemsCsv);
    expect((itemsPrev.request.body as FormData).get('cloWeightsFile')).toBe(cwCsv);
    itemsPrev.flush({});
  });

  it('ADR 0024: getAttainment và getSectionAssessmentAttainment gọi đúng URL và query params', () => {
    service.getAttainment(id, { cloId: 'clo1', passed: true, search: ' SV01 ', page: 1, size: 10 }).subscribe(res => {
      expect(res.assessmentId).toBe(id);
    });
    const req1 = http.expectOne(r => r.url === UrlConstant.API.ASSESSMENT_ATTAINMENT(id));
    expect(req1.request.method).toBe('GET');
    expect(req1.request.context.get(INLINE_ERRORS)).toBe(true);
    expect(req1.request.params.get('cloId')).toBe('clo1');
    expect(req1.request.params.get('passed')).toBe('true');
    expect(req1.request.params.get('search')).toBe('SV01');
    expect(req1.request.params.get('page')).toBe('1');
    expect(req1.request.params.get('size')).toBe('10');
    req1.flush({
      assessmentId: id,
      assessmentCode: 'GK',
      assessmentName: 'Giữa kỳ',
      sectionId,
      attainmentSummary: null,
      studentResults: { content: [], page: 1, size: 10, totalElements: 0, totalPages: 0, last: true },
    });

    service.getSectionAssessmentAttainment(sectionId, id, { passed: false }).subscribe();
    const req2 = http.expectOne(r => r.url === UrlConstant.API.SECTION_ASSESSMENT_ATTAINMENT(sectionId, id));
    expect(req2.request.method).toBe('GET');
    expect(req2.request.params.get('passed')).toBe('false');
    expect(req2.request.params.has('cloId')).toBe(false);
    expect(req2.request.params.has('search')).toBe(false);
    expect(req2.request.params.get('page')).toBe('0');
    expect(req2.request.params.get('size')).toBe('20');
    req2.flush({
      assessmentId: id,
      assessmentCode: 'GK',
      assessmentName: 'Giữa kỳ',
      sectionId,
      attainmentSummary: null,
      studentResults: { content: [], page: 0, size: 20, totalElements: 0, totalPages: 0, last: true },
    });
  });

  it('getScoreSummary và getSectionAssessmentScoreSummary gọi đúng URL GET summary kèm INLINE_ERRORS', () => {
    const mockSummary = {
      assessmentId: id,
      sectionId,
      passFail: {
        enrolled: 10, evaluated: 9, passed: 7, failed: 2, insufficientData: 1,
        passRate: 7 / 9, passRateOfEnrolled: 0.7, byClo: [],
      },
      scoreDistribution: {
        maxTotalScore: 10, scoredCount: 9, unscoredCount: 1, mean: 7.2, min: 3, max: 9.5, buckets: [],
      },
    };

    service.getScoreSummary(id).subscribe(res => {
      expect(res.passFail.passed).toBe(7);
      expect(res.scoreDistribution.scoredCount).toBe(9);
    });
    const req1 = http.expectOne(UrlConstant.API.ASSESSMENT_SCORES_SUMMARY(id));
    expect(req1.request.method).toBe('GET');
    expect(req1.request.context.get(INLINE_ERRORS)).toBe(true);
    req1.flush(mockSummary);

    service.getSectionAssessmentScoreSummary(sectionId, id).subscribe(res => {
      expect(res.sectionId).toBe(sectionId);
    });
    const req2 = http.expectOne(UrlConstant.API.SECTION_ASSESSMENT_SCORES_SUMMARY(sectionId, id));
    expect(req2.request.method).toBe('GET');
    expect(req2.request.context.get(INLINE_ERRORS)).toBe(true);
    req2.flush(mockSummary);
  });
});
