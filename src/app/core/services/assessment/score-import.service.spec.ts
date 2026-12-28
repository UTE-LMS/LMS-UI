import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { UrlConstant } from '@constants/url.constant';
import { IImportBatch } from '@models/assessment/score-import.model';
import { describe, expect, it } from 'vitest';
import { ScoreImportService } from './score-import.service';

describe('ScoreImportService', () => {
  let service: ScoreImportService;
  let httpMock: HttpTestingController;

  const mockBatch: IImportBatch = {
    id: 'batch_1',
    sectionId: 'sec_1',
    assessmentId: 'ass_1',
    fileName: 'scores.csv',
    status: 'UPLOADED',
    uploadedBy: 'gv1',
    createdAt: '2026-11-13T00:00:00Z',
  };

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [ScoreImportService, provideHttpClient(), provideHttpClientTesting()],
    });
    service = TestBed.inject(ScoreImportService);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpMock.verify();
  });

  it('ADR 0028: getAttainmentPreview gọi GET attainment-preview của lô', () => {
    service.getAttainmentPreview('batch_1').subscribe(res => expect(res.newScoreCount).toBe(4));

    const req = httpMock.expectOne(r => r.url.endsWith('api/v1/import-batches/batch_1/attainment-preview'));
    expect(req.request.method).toBe('GET');
    req.flush({ batchId: 'batch_1', newScoreCount: 4 });
  });

  it('gọi createBatch thành công với FormData', () => {
    const file = new File(['MSSV,Q1\n20110001,8.5'], 'scores.csv', { type: 'text/csv' });
    service.createBatch('sec_1', 'ass_1', file).subscribe(res => {
      expect(res).toEqual(mockBatch);
    });

    const req = httpMock.expectOne(UrlConstant.API.IMPORT_BATCH_CREATE('sec_1', 'ass_1'));
    expect(req.request.method).toBe('POST');
    expect(req.request.body instanceof FormData).toBe(true);
    expect((req.request.body as FormData).has('reason')).toBe(false);
    req.flush(mockBatch);
  });

  it('gửi reimportPolicy = OVERWRITE và reason đã trim trong FormData khi tạo lô ghi đè', () => {
    const file = new File(['MSSV,Q1\n20110001,9.0'], 'scores.csv', { type: 'text/csv' });
    service.createBatch('sec_1', 'ass_1', file, undefined, 'OVERWRITE', 'CSV', '  Phúc khảo giữa kỳ  ').subscribe(res => {
      expect(res.reason).toBe('Phúc khảo giữa kỳ');
    });

    const req = httpMock.expectOne(UrlConstant.API.IMPORT_BATCH_CREATE('sec_1', 'ass_1'));
    const body = req.request.body as FormData;
    expect(body.get('reimportPolicy')).toBe('OVERWRITE');
    expect(body.get('reason')).toBe('Phúc khảo giữa kỳ');
    req.flush({ ...mockBatch, reimportPolicy: 'OVERWRITE', reason: 'Phúc khảo giữa kỳ' });
  });

  it('không gửi trường reason khi reason chỉ gồm khoảng trắng', () => {
    const file = new File(['MSSV,Q1\n20110001,8.5'], 'scores.csv', { type: 'text/csv' });
    service.createBatch('sec_1', 'ass_1', file, undefined, 'REJECT_ON_CONFLICT', 'CSV', '   ').subscribe();

    const req = httpMock.expectOne(UrlConstant.API.IMPORT_BATCH_CREATE('sec_1', 'ass_1'));
    expect((req.request.body as FormData).has('reason')).toBe(false);
    req.flush(mockBatch);
  });

  it('gọi listBatches thành công', () => {
    service.listBatches('sec_1', 'ass_1').subscribe(res => {
      expect(res).toEqual([mockBatch]);
    });

    const req = httpMock.expectOne(UrlConstant.API.IMPORT_BATCH_LIST('sec_1', 'ass_1'));
    expect(req.request.method).toBe('GET');
    req.flush([mockBatch]);
  });

  it('gọi getBatch thành công', () => {
    service.getBatch('batch_1').subscribe(res => {
      expect(res).toEqual(mockBatch);
    });

    const req = httpMock.expectOne(UrlConstant.API.IMPORT_BATCH_DETAIL('batch_1'));
    expect(req.request.method).toBe('GET');
    req.flush(mockBatch);
  });

  it('gọi getErrors với phân trang', () => {
    service.getErrors('batch_1', 1, 20).subscribe(res => {
      expect(res.content.length).toBe(0);
    });

    const req = httpMock.expectOne(
      r => r.url === UrlConstant.API.IMPORT_BATCH_ERRORS('batch_1') && r.params.get('page') === '1',
    );
    expect(req.request.method).toBe('GET');
    req.flush({ content: [], page: 1, size: 20, totalElements: 0, totalPages: 0, last: true });
  });

  it('gọi validateBatch thành công', () => {
    service.validateBatch('batch_1').subscribe(res => {
      expect(res.status).toBe('VALIDATED');
    });

    const req = httpMock.expectOne(UrlConstant.API.IMPORT_BATCH_VALIDATE('batch_1'));
    expect(req.request.method).toBe('POST');
    req.flush({ ...mockBatch, status: 'VALIDATED' });
  });

  it('gọi confirmBatch thành công', () => {
    service.confirmBatch('batch_1').subscribe(res => {
      expect(res.status).toBe('CONFIRMED');
    });

    const req = httpMock.expectOne(UrlConstant.API.IMPORT_BATCH_CONFIRM('batch_1'));
    expect(req.request.method).toBe('POST');
    req.flush({ ...mockBatch, status: 'CONFIRMED' });
  });

  it('gọi rollbackBatch thành công', () => {
    service.rollbackBatch('batch_1').subscribe(res => {
      expect(res.status).toBe('ROLLED_BACK');
    });

    const req = httpMock.expectOne(UrlConstant.API.IMPORT_BATCH_ROLLBACK('batch_1'));
    expect(req.request.method).toBe('POST');
    expect(req.request.body).toEqual({});
    req.flush({ ...mockBatch, status: 'ROLLED_BACK' });
  });

  it('US-24/AC-4: rollbackBatch gửi lý do khi gỡ lần nhập đã lưu', () => {
    service.rollbackBatch('batch_1', 'Nhập nhầm tệp').subscribe();

    const req = httpMock.expectOne(UrlConstant.API.IMPORT_BATCH_ROLLBACK('batch_1'));
    expect(req.request.body).toEqual({ reason: 'Nhập nhầm tệp' });
    req.flush({ ...mockBatch, status: 'ROLLED_BACK' });
  });

  it('gọi downloadTemplateCsv trả về Blob tệp CSV mẫu', () => {
    const mockBlob = new Blob(['\uFEFFMaSV,HoTen,Q1 - CLO1 (Max: 5)\r\n'], { type: 'text/csv;charset=utf-8;' });
    service.downloadTemplateCsv('ass_1').subscribe(res => {
      expect(res).toEqual(mockBlob);
    });

    const req = httpMock.expectOne(UrlConstant.API.ASSESSMENT_SCORE_TEMPLATE_CSV('ass_1'));
    expect(req.request.method).toBe('GET');
    expect(req.request.responseType).toBe('blob');
    req.flush(mockBlob);
  });

  it('ADR 0015: previewFile gửi tệp lên endpoint preview và trả tên cột', () => {
    const file = new File(['PK'], 'diem.xlsx');
    let result: { headers: string[]; rowCount: number; } | undefined;

    service.previewFile('sec1', 'ass1', file).subscribe(r => (result = r));

    const req = httpMock.expectOne(UrlConstant.API.IMPORT_BATCH_PREVIEW('sec1', 'ass1'));
    expect(req.request.method).toBe('POST');
    expect((req.request.body as FormData).get('file')).toBe(file);
    req.flush({ headers: ['studentCode', 'Q1'], rowCount: 3 });
    expect(result).toEqual({ headers: ['studentCode', 'Q1'], rowCount: 3 });
  });

  it('ADR 0015: tải mẫu điểm dạng Excel gửi ?format=xlsx', () => {
    service.downloadTemplateCsv('ass1', 'xlsx').subscribe();

    const req = httpMock.expectOne(r => r.url === UrlConstant.API.ASSESSMENT_SCORE_TEMPLATE_CSV('ass1'));
    expect(req.request.params.get('format')).toBe('xlsx');
    req.flush(new Blob(['x']));
  });
});
