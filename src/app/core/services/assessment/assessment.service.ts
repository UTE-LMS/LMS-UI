import { HttpClient, HttpContext, HttpParams, HttpResponse } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { UrlConstant } from '@constants/url.constant';
import { INLINE_ERRORS } from '@interceptors/http-context.token';
import {
  IAssessment,
  IAssessmentAttainmentPageResponse,
  IAssessmentAttainmentQuery,
  IAssessmentImportMetadata,
  IAssessmentImportPreview,
  IAssessmentItemsRequest,
  IAssessmentRequest,
  IAssessmentScorePageResponse,
  IAssessmentScoreSummaryResponse,
  IAssessmentUpdateRequest,
  ICoverage,
} from '@models/assessment/assessment.model';
import { ImportTemplateFormat } from '@services/common/import-file.util';
import { Observable } from 'rxjs';

export type ScoreExportFormat = 'csv' | 'xlsx';
export type AssessmentTemplateCsvPart = 'items' | 'cloWeights';

/**
 * Bài đánh giá (F04 US-15, US-16, NEW-01, ADR 0014).
 * Khung theo đề cương do LECTURER được phân công hoặc ADMIN / DEAN / VICE_DEAN cùng Khoa soạn;
 * bản lớp do LECTURER của lớp soạn và quản lý khóa/mở khóa ma trận.
 */
@Injectable({
  providedIn: 'root',
})
export class AssessmentService {
  private readonly http = inject(HttpClient);

  getTemplates(syllabusId: string): Observable<IAssessment[]> {
    return this.http.get<IAssessment[]>(UrlConstant.API.SYLLABUS_ASSESSMENT_TEMPLATES(syllabusId), {
      context: this.inlineErrors(),
    });
  }

  createTemplate(syllabusId: string, model: IAssessmentRequest): Observable<IAssessment> {
    return this.http.post<IAssessment>(UrlConstant.API.SYLLABUS_ASSESSMENT_TEMPLATES(syllabusId), model, {
      context: this.inlineErrors(),
    });
  }

  getSectionAssessments(sectionId: string): Observable<IAssessment[]> {
    return this.http.get<IAssessment[]>(UrlConstant.API.SECTION_ASSESSMENTS(sectionId), {
      context: this.inlineErrors(),
    });
  }

  /** Tạo bản lớp; có `templateId` thì sao chép items từ khung (snapshot) và không được gửi kèm `items`. */
  createSectionAssessment(sectionId: string, model: IAssessmentRequest): Observable<IAssessment> {
    return this.http.post<IAssessment>(UrlConstant.API.SECTION_ASSESSMENTS(sectionId), model, {
      context: this.inlineErrors(),
    });
  }

  getAssessment(id: string): Observable<IAssessment> {
    return this.http.get<IAssessment>(UrlConstant.API.ASSESSMENT_DETAIL(id), { context: this.inlineErrors() });
  }

  updateAssessment(id: string, model: IAssessmentUpdateRequest): Observable<IAssessment> {
    return this.http.put<IAssessment>(UrlConstant.API.ASSESSMENT_DETAIL(id), model, { context: this.inlineErrors() });
  }

  /** Thay TOÀN BỘ items[]; bị từ chối (422) khi cấu trúc đã khóa (LOCKED hoặc SCORE_ENTERED). */
  replaceItems(id: string, model: IAssessmentItemsRequest): Observable<IAssessment> {
    return this.http.put<IAssessment>(UrlConstant.API.ASSESSMENT_ITEMS(id), model, { context: this.inlineErrors() });
  }

  getCoverage(id: string): Observable<ICoverage> {
    return this.http.get<ICoverage>(UrlConstant.API.ASSESSMENT_COVERAGE(id), { context: this.inlineErrors() });
  }

  /** Khóa ma trận đánh giá: DRAFT -> LOCKED */
  lock(id: string): Observable<IAssessment> {
    return this.http.post<IAssessment>(UrlConstant.API.ASSESSMENT_LOCK(id), null, { context: this.inlineErrors() });
  }

  /** Mở lại ma trận để chỉnh sửa: LOCKED -> DRAFT (chỉ khi chưa nhập điểm) */
  unlock(id: string): Observable<IAssessment> {
    return this.http.post<IAssessment>(UrlConstant.API.ASSESSMENT_UNLOCK(id), null, { context: this.inlineErrors() });
  }

  deleteAssessment(id: string): Observable<void> {
    return this.http.delete<void>(UrlConstant.API.ASSESSMENT_DETAIL(id), { context: this.inlineErrors() });
  }

  downloadImportTemplate(
    syllabusId: string,
    format: ImportTemplateFormat = 'xlsx',
    chapterIds?: string[],
    part?: AssessmentTemplateCsvPart,
  ): Observable<Blob> {
    let params = new HttpParams().set('format', format);
    if (format === 'csv' && part) {
      params = params.set('part', part);
    }
    for (const chId of chapterIds ?? []) {
      const trimmed = chId?.trim();
      if (trimmed) {
        params = params.append('chapterIds', trimmed);
      }
    }
    return this.http.get(UrlConstant.API.SYLLABUS_ASSESSMENT_IMPORT_TEMPLATE(syllabusId), {
      responseType: 'blob',
      params,
      context: this.inlineErrors(),
    });
  }

  previewSectionImport(
    sectionId: string,
    meta: IAssessmentImportMetadata,
    file: File,
    cloWeightsFile?: File | null,
  ): Observable<IAssessmentImportPreview> {
    return this.http.post<IAssessmentImportPreview>(
      UrlConstant.API.SECTION_ASSESSMENTS_IMPORT_PREVIEW(sectionId),
      this.buildImportFormData(meta, file, cloWeightsFile),
      { context: this.inlineErrors() },
    );
  }

  importSectionAssessment(
    sectionId: string,
    meta: IAssessmentImportMetadata,
    file: File,
    cloWeightsFile?: File | null,
  ): Observable<IAssessment> {
    return this.http.post<IAssessment>(
      UrlConstant.API.SECTION_ASSESSMENTS_IMPORT(sectionId),
      this.buildImportFormData(meta, file, cloWeightsFile),
      { context: this.inlineErrors() },
    );
  }

  previewTemplateImport(
    syllabusId: string,
    meta: IAssessmentImportMetadata,
    file: File,
    cloWeightsFile?: File | null,
  ): Observable<IAssessmentImportPreview> {
    return this.http.post<IAssessmentImportPreview>(
      UrlConstant.API.SYLLABUS_ASSESSMENT_TEMPLATES_IMPORT_PREVIEW(syllabusId),
      this.buildImportFormData(meta, file, cloWeightsFile),
      { context: this.inlineErrors() },
    );
  }

  importTemplateAssessment(
    syllabusId: string,
    meta: IAssessmentImportMetadata,
    file: File,
    cloWeightsFile?: File | null,
  ): Observable<IAssessment> {
    return this.http.post<IAssessment>(
      UrlConstant.API.SYLLABUS_ASSESSMENT_TEMPLATES_IMPORT(syllabusId),
      this.buildImportFormData(meta, file, cloWeightsFile),
      { context: this.inlineErrors() },
    );
  }

  previewItemsImport(
    assessmentId: string,
    file: File,
    chapterIds?: string[],
    cloWeightsFile?: File | null,
  ): Observable<IAssessmentImportPreview> {
    return this.http.post<IAssessmentImportPreview>(
      UrlConstant.API.ASSESSMENT_ITEMS_IMPORT_PREVIEW(assessmentId),
      this.buildItemsImportFormData(file, chapterIds, cloWeightsFile),
      { context: this.inlineErrors() },
    );
  }

  importItems(
    assessmentId: string,
    file: File,
    chapterIds?: string[],
    cloWeightsFile?: File | null,
  ): Observable<IAssessment> {
    return this.http.post<IAssessment>(
      UrlConstant.API.ASSESSMENT_ITEMS_IMPORT(assessmentId),
      this.buildItemsImportFormData(file, chapterIds, cloWeightsFile),
      { context: this.inlineErrors() },
    );
  }

  private buildImportFormData(
    meta: IAssessmentImportMetadata,
    file: File,
    cloWeightsFile?: File | null,
  ): FormData {
    const formData = new FormData();
    formData.append('code', meta.code);
    formData.append('name', meta.name);
    if (meta.type) {
      formData.append('type', meta.type);
    }
    if (meta.phase) {
      formData.append('phase', meta.phase);
    }
    if (meta.scheduledAt) {
      formData.append('scheduledAt', meta.scheduledAt);
    }
    for (const chapterId of meta.chapterIds ?? []) {
      formData.append('chapterIds', chapterId);
    }
    formData.append('file', file);
    if (cloWeightsFile) {
      formData.append('cloWeightsFile', cloWeightsFile);
    }
    return formData;
  }

  private buildItemsImportFormData(
    file: File,
    chapterIds?: string[],
    cloWeightsFile?: File | null,
  ): FormData {
    const formData = new FormData();
    for (const chapterId of chapterIds ?? []) {
      formData.append('chapterIds', chapterId);
    }
    formData.append('file', file);
    if (cloWeightsFile) {
      formData.append('cloWeightsFile', cloWeightsFile);
    }
    return formData;
  }

  getScores(id: string, search?: string, page = 0, size = 20): Observable<IAssessmentScorePageResponse> {
    return this.http.get<IAssessmentScorePageResponse>(UrlConstant.API.ASSESSMENT_SCORES(id), {
      params: this.scorePageParams(search, page, size),
      context: this.inlineErrors(),
    });
  }

  getSectionAssessmentScores(
    sectionId: string,
    assessmentId: string,
    search?: string,
    page = 0,
    size = 20,
  ): Observable<IAssessmentScorePageResponse> {
    return this.http.get<IAssessmentScorePageResponse>(
      UrlConstant.API.SECTION_ASSESSMENT_SCORES(sectionId, assessmentId),
      {
        params: this.scorePageParams(search, page, size),
        context: this.inlineErrors(),
      },
    );
  }

  getScoreSummary(id: string): Observable<IAssessmentScoreSummaryResponse> {
    return this.http.get<IAssessmentScoreSummaryResponse>(UrlConstant.API.ASSESSMENT_SCORES_SUMMARY(id), {
      context: this.inlineErrors(),
    });
  }

  getSectionAssessmentScoreSummary(
    sectionId: string,
    assessmentId: string,
  ): Observable<IAssessmentScoreSummaryResponse> {
    return this.http.get<IAssessmentScoreSummaryResponse>(
      UrlConstant.API.SECTION_ASSESSMENT_SCORES_SUMMARY(sectionId, assessmentId),
      { context: this.inlineErrors() },
    );
  }

  exportScores(id: string, format: ScoreExportFormat = 'csv', search?: string): Observable<HttpResponse<Blob>> {
    return this.http.get(UrlConstant.API.ASSESSMENT_SCORES_EXPORT(id), {
      params: this.scoreExportParams(format, search),
      observe: 'response',
      responseType: 'blob',
      context: this.inlineErrors(),
    });
  }

  exportSectionAssessmentScores(
    sectionId: string,
    assessmentId: string,
    format: ScoreExportFormat = 'csv',
    search?: string,
  ): Observable<HttpResponse<Blob>> {
    return this.http.get(UrlConstant.API.SECTION_ASSESSMENT_SCORES_EXPORT(sectionId, assessmentId), {
      params: this.scoreExportParams(format, search),
      observe: 'response',
      responseType: 'blob',
      context: this.inlineErrors(),
    });
  }

  getAttainment(id: string, query?: IAssessmentAttainmentQuery): Observable<IAssessmentAttainmentPageResponse> {
    return this.http.get<IAssessmentAttainmentPageResponse>(UrlConstant.API.ASSESSMENT_ATTAINMENT(id), {
      params: this.attainmentParams(query),
      context: this.inlineErrors(),
    });
  }

  getSectionAssessmentAttainment(
    sectionId: string,
    assessmentId: string,
    query?: IAssessmentAttainmentQuery,
  ): Observable<IAssessmentAttainmentPageResponse> {
    return this.http.get<IAssessmentAttainmentPageResponse>(
      UrlConstant.API.SECTION_ASSESSMENT_ATTAINMENT(sectionId, assessmentId),
      {
        params: this.attainmentParams(query),
        context: this.inlineErrors(),
      },
    );
  }

  private attainmentParams(query?: IAssessmentAttainmentQuery): HttpParams {
    let params = new HttpParams()
      .set('page', String(query?.page ?? 0))
      .set('size', String(query?.size ?? 20));
    const cloId = query?.cloId?.trim();
    if (cloId) {
      params = params.set('cloId', cloId);
    }
    if (query?.passed !== undefined) {
      params = params.set('passed', String(query.passed));
    }
    const search = query?.search?.trim();
    if (search) {
      params = params.set('search', search);
    }
    return params;
  }

  private scorePageParams(search: string | undefined, page: number, size: number): HttpParams {
    let params = new HttpParams()
      .set('page', page.toString())
      .set('size', size.toString());
    const trimmed = search?.trim();
    if (trimmed) {
      params = params.set('search', trimmed);
    }
    return params;
  }

  private scoreExportParams(format: ScoreExportFormat, search?: string): HttpParams {
    let params = new HttpParams().set('format', format);
    const trimmed = search?.trim();
    if (trimmed) {
      params = params.set('search', trimmed);
    }
    return params;
  }

  private inlineErrors(): HttpContext {
    return new HttpContext().set(INLINE_ERRORS, true);
  }
}
