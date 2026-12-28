import { HttpClient, HttpParams } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { UrlConstant } from '@constants/url.constant';
import {
  IImportAttainmentPreview,
  IImportBatch,
  IImportColumnMapping,
  IImportFilePreview,
  IImportRowError,
  ImportSourceSystem,
  ReimportPolicy,
} from '@models/assessment/score-import.model';
import { IPagedResults } from '@models/common/response-data.model';
import { Observable } from 'rxjs';
import { ImportTemplateFormat, templateRequestParams } from '@services/common/import-file.util';

@Injectable({
  providedIn: 'root',
})
export class ScoreImportService {
  private readonly http = inject(HttpClient);

  createBatch(
    sectionId: string,
    assessmentId: string,
    file: File,
    columnMapping?: IImportColumnMapping,
    reimportPolicy?: ReimportPolicy,
    sourceSystem?: ImportSourceSystem,
    reason?: string,
  ): Observable<IImportBatch> {
    const formData = new FormData();
    formData.append('file', file);
    if (columnMapping) {
      formData.append('columnMapping', JSON.stringify(columnMapping));
    }
    if (reimportPolicy) {
      formData.append('reimportPolicy', reimportPolicy);
    }
    if (sourceSystem) {
      formData.append('sourceSystem', sourceSystem);
    }
    const trimmedReason = reason?.trim();
    if (trimmedReason) {
      formData.append('reason', trimmedReason);
    }

    return this.http.post<IImportBatch>(
      UrlConstant.API.IMPORT_BATCH_CREATE(sectionId, assessmentId),
      formData,
    );
  }

  /**
   * Nhờ API đọc dòng tiêu đề của tệp .xlsx (trình duyệt không đọc được) để tự ánh xạ cột; không tạo lô.
   * Lỗi cấp tệp (tệp hỏng, thiếu dữ liệu) trả 400 giống khi tạo lô.
   */
  previewFile(sectionId: string, assessmentId: string, file: File): Observable<IImportFilePreview> {
    const formData = new FormData();
    formData.append('file', file);
    return this.http.post<IImportFilePreview>(UrlConstant.API.IMPORT_BATCH_PREVIEW(sectionId, assessmentId), formData);
  }

  listBatches(sectionId: string, assessmentId: string): Observable<IImportBatch[]> {
    return this.http.get<IImportBatch[]>(
      UrlConstant.API.IMPORT_BATCH_LIST(sectionId, assessmentId),
    );
  }

  getBatch(id: string): Observable<IImportBatch> {
    return this.http.get<IImportBatch>(UrlConstant.API.IMPORT_BATCH_DETAIL(id));
  }

  getErrors(id: string, page = 0, size = 50): Observable<IPagedResults<IImportRowError>> {
    const params = new HttpParams().set('page', page.toString()).set('size', size.toString());
    return this.http.get<IPagedResults<IImportRowError>>(
      UrlConstant.API.IMPORT_BATCH_ERRORS(id),
      { params },
    );
  }

  /** Mức đạt CLO dự kiến nếu xác nhận lô VALIDATED; backend chỉ tính, không ghi (ADR 0028). */
  getAttainmentPreview(id: string): Observable<IImportAttainmentPreview> {
    return this.http.get<IImportAttainmentPreview>(UrlConstant.API.IMPORT_BATCH_ATTAINMENT_PREVIEW(id));
  }

  validateBatch(id: string): Observable<IImportBatch> {
    return this.http.post<IImportBatch>(UrlConstant.API.IMPORT_BATCH_VALIDATE(id), {});
  }

  confirmBatch(id: string): Observable<IImportBatch> {
    return this.http.post<IImportBatch>(UrlConstant.API.IMPORT_BATCH_CONFIRM(id), {});
  }

  /** Hủy lần nhập chưa lưu (không cần lý do) hoặc gỡ lần nhập đã lưu (bắt buộc `reason`, ADR 0027). */
  rollbackBatch(id: string, reason?: string): Observable<IImportBatch> {
    return this.http.post<IImportBatch>(UrlConstant.API.IMPORT_BATCH_ROLLBACK(id), reason ? { reason } : {});
  }

  downloadTemplateCsv(assessmentId: string, format: ImportTemplateFormat = 'csv'): Observable<Blob> {
    return this.http.get(UrlConstant.API.ASSESSMENT_SCORE_TEMPLATE_CSV(assessmentId), {
      responseType: 'blob',
      params: templateRequestParams(format),
    });
  }
}
