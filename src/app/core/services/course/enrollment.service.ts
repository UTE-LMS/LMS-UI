import { HttpClient, HttpContext, HttpParams } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { UrlConstant } from '@constants/url.constant';
import { INLINE_ERRORS, REQUEST_TIMEOUT_MS, SKIP_SPINNER } from '@interceptors/http-context.token';
import { ICsvImportResultResponse, IPagedResults } from '@models/common/response-data.model';
import {
  EnrollmentStatus,
  IEnrollment,
  IEnrollmentBatchItem,
  IEnrollmentImportResult,
  IEnrollmentList,
  IEnrollmentStatusUpdateRequest,
} from '@models/course/section.model';
import { Observable } from 'rxjs';
import { ImportTemplateFormat, templateRequestParams } from '@services/common/import-file.util';

/**
 * Ghi danh sinh viên vào lớp (F05a US-20). Số ghi danh là mẫu số của tỷ lệ đạt nên danh sách chỉ đổi được khi
 * lớp và học kỳ còn OPEN (backend trả 422 nếu không); UI chỉ hiển thị kết quả, không tự tính sĩ số.
 */
@Injectable({
  providedIn: 'root',
})
export class EnrollmentService {
  private readonly http = inject(HttpClient);

  getEnrollments(
    sectionId: string,
    status?: EnrollmentStatus,
    search?: string,
    page = 0,
    size = 20,
  ): Observable<IEnrollmentList> {
    let params = new HttpParams()
      .set('page', page.toString())
      .set('size', size.toString());
    if (status) {
      params = params.set('status', status);
    }
    const trimmed = search?.trim();
    if (trimmed) {
      params = params.set('search', trimmed);
    }
    return this.http.get<IEnrollmentList>(UrlConstant.API.SECTION_ENROLLMENTS(sectionId), {
      params,
      context: this.inlineErrors(),
    });
  }

  /**
   * Danh sách sinh viên đã khử trùng trên nhiều lớp trong MỘT lần gọi
   * (GET /api/v1/sections/enrollments?sectionIds=...&sectionIds=...). Backend fail-closed:
   * một lớp ngoài phạm vi READ là 403 toàn bộ; tối đa 100 sectionIds/lần.
   * Endpoint roster theo từng lớp (getEnrollments) giữ nguyên cho màn chi tiết lớp.
   */
  getEnrollmentsBySections(
    sectionIds: readonly string[],
    status?: EnrollmentStatus,
    search?: string,
    page = 0,
    size = 20,
  ): Observable<IPagedResults<IEnrollmentBatchItem>> {
    const safePage = Math.max(0, page);
    const safeSize = Math.min(100, Math.max(1, size));
    let params = new HttpParams()
      .set('page', safePage.toString())
      .set('size', safeSize.toString());
    for (const id of sectionIds) {
      params = params.append('sectionIds', id);
    }
    if (status) {
      params = params.set('status', status);
    }
    const trimmed = search?.trim();
    if (trimmed) {
      params = params.set('search', trimmed);
    }
    return this.http.get<IPagedResults<IEnrollmentBatchItem>>(UrlConstant.API.SECTIONS_ENROLLMENTS_BATCH, {
      params,
      context: this.inlineErrors().set(SKIP_SPINNER, true),
    });
  }

  /**
   * Nhập danh sách lớp từ CSV (multipart, trường `file`). Là một thao tác thống nhất: có dòng lỗi thì backend
   * không ghi gì và trả 422 kèm `fieldErrors[]` theo dòng ("line N"). Tắt hết-thời-gian mặc định vì tệp có thể lớn.
   */
  importEnrollments(sectionId: string, file: File): Observable<IEnrollmentImportResult> {
    const formData = new FormData();
    formData.append('file', file);
    return this.http.post<IEnrollmentImportResult>(UrlConstant.API.SECTION_ENROLLMENT_IMPORT(sectionId), formData, {
      context: this.inlineErrors().set(REQUEST_TIMEOUT_MS, 0),
    });
  }

  /** Rút khỏi lớp (WITHDRAWN) hoặc ghi danh lại (ENROLLED). */
  updateStatus(id: string, status: EnrollmentStatus): Observable<IEnrollment> {
    const body: IEnrollmentStatusUpdateRequest = { status };
    return this.http.put<IEnrollment>(UrlConstant.API.ENROLLMENT_STATUS(id), body, {
      context: this.inlineErrors(),
    });
  }

  downloadSectionImportTemplate(sectionId: string, format: ImportTemplateFormat = 'csv'): Observable<Blob> {
    return this.http.get(UrlConstant.API.SECTION_ENROLLMENT_IMPORT_TEMPLATE(sectionId), {
      responseType: 'blob',
      params: templateRequestParams(format),
      context: this.inlineErrors(),
    });
  }

  downloadBulkImportTemplate(format: ImportTemplateFormat = 'csv'): Observable<Blob> {
    return this.http.get(UrlConstant.API.ENROLLMENT_BULK_IMPORT_TEMPLATE, {
      responseType: 'blob',
      params: templateRequestParams(format),
      context: this.inlineErrors(),
    });
  }

  importEnrollmentsBulk(file: File): Observable<ICsvImportResultResponse> {
    const formData = new FormData();
    formData.append('file', file);
    return this.http.post<ICsvImportResultResponse>(UrlConstant.API.ENROLLMENT_BULK_IMPORT, formData, {
      context: this.inlineErrors().set(REQUEST_TIMEOUT_MS, 0),
    });
  }

  private inlineErrors(): HttpContext {
    return new HttpContext().set(INLINE_ERRORS, true);
  }
}
