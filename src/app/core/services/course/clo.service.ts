import { HttpClient, HttpContext, HttpParams } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { UrlConstant } from '@constants/url.constant';
import { INLINE_ERRORS } from '@interceptors/http-context.token';
import { IClo, ICloPiLink, ICloPiLinkImportResponse, ICloPiMatrix } from '@models/course/clo.model';
import { ImportTemplateFormat, templateRequestParams } from '@services/common/import-file.util';
import { Observable } from 'rxjs';

/**
 * Đọc Chuẩn đầu ra Học phần (CLO), Ma trận và Import Liên kết CLO-PI (ADR 0017).
 */
@Injectable({
  providedIn: 'root',
})
export class CloService {
  private readonly http = inject(HttpClient);

  getClosBySyllabus(syllabusId: string): Observable<IClo[]> {
    return this.http.get<IClo[]>(UrlConstant.API.SYLLABUS_CLOS(syllabusId));
  }

  getCloById(id: string): Observable<IClo> {
    return this.http.get<IClo>(UrlConstant.API.CLO_DETAIL(id), {
      context: this.inlineErrors(),
    });
  }

  getCloPiLinks(syllabusId: string, programVersionId?: string): Observable<ICloPiLink[]> {
    let params = new HttpParams();
    const trimmed = programVersionId?.trim();
    if (trimmed) {
      params = params.set('programVersionId', trimmed);
    }
    return this.http.get<ICloPiLink[]>(UrlConstant.API.SYLLABUS_CLO_PI_LINKS(syllabusId), { params });
  }

  getCloPiMatrix(syllabusId: string, programVersionId: string): Observable<ICloPiMatrix> {
    const params = new HttpParams().set('programVersionId', programVersionId);
    return this.http.get<ICloPiMatrix>(UrlConstant.API.SYLLABUS_CLO_PI_MATRIX(syllabusId), {
      params,
      context: this.inlineErrors(),
    });
  }

  downloadCloPiLinksImportTemplate(
    syllabusId: string,
    programVersionId: string,
    format: ImportTemplateFormat = 'csv',
  ): Observable<Blob> {
    return this.http.get(UrlConstant.API.SYLLABUS_CLO_PI_LINKS_IMPORT_TEMPLATE(syllabusId), {
      responseType: 'blob',
      params: { ...templateRequestParams(format), programVersionId },
      context: this.inlineErrors(),
    });
  }

  previewImportCloPiLinks(
    syllabusId: string,
    programVersionId: string,
    file: File,
  ): Observable<ICloPiLinkImportResponse> {
    const params = new HttpParams().set('programVersionId', programVersionId);
    const formData = new FormData();
    formData.append('file', file);
    return this.http.post<ICloPiLinkImportResponse>(
      UrlConstant.API.SYLLABUS_CLO_PI_LINKS_IMPORT_PREVIEW(syllabusId),
      formData,
      { params, context: this.inlineErrors() },
    );
  }

  importCloPiLinks(
    syllabusId: string,
    programVersionId: string,
    file: File,
  ): Observable<ICloPiLinkImportResponse> {
    const params = new HttpParams().set('programVersionId', programVersionId);
    const formData = new FormData();
    formData.append('file', file);
    return this.http.post<ICloPiLinkImportResponse>(
      UrlConstant.API.SYLLABUS_CLO_PI_LINKS_IMPORT(syllabusId),
      formData,
      { params, context: this.inlineErrors() },
    );
  }

  private inlineErrors(): HttpContext {
    return new HttpContext().set(INLINE_ERRORS, true);
  }
}
