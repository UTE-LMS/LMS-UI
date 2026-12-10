import { HttpClient, HttpContext, HttpParams } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { UrlConstant } from '@constants/url.constant';
import { INLINE_ERRORS } from '@interceptors/http-context.token';
import {
  ISyllabus,
  ISyllabusChapter,
  ISyllabusCsvImportResponse,
  ISyllabusDetailResponse,
  ISyllabusStatusUpdateRequest,
  SyllabusStatus,
  SyllabusTemplatePart,
} from '@models/course/syllabus.model';
import { Observable } from 'rxjs';
import { ImportTemplateFormat, isCsvFileName } from '@services/common/import-file.util';

/**
 * Quản lý Phiên bản Đề cương Học phần (F03 US-10, ADR 0017, ADR 0019).
 * Gộp import CLO và Chương vào luồng import Đề cương (Excel 2 sheet `CLOs` & `Chapters` hoặc CSV 2 tệp).
 * Quyền import: ADMIN, DEAN/VICE_DEAN cùng Khoa hoặc LECTURER được phân công.
 * Khóa/đổi trạng thái: chỉ ADMIN và DEAN/VICE_DEAN cùng Khoa.
 */
@Injectable({
  providedIn: 'root',
})
export class SyllabusService {
  private readonly http = inject(HttpClient);

  getSyllabiByCourse(
    courseId: string,
    status?: SyllabusStatus,
    effectiveFromTermId?: string,
    search?: string,
  ): Observable<ISyllabus[]> {
    let params = new HttpParams();
    if (status) {
      params = params.set('status', status);
    }
    if (effectiveFromTermId) {
      params = params.set('effectiveFromTermId', effectiveFromTermId);
    }
    const trimmed = search?.trim();
    if (trimmed) {
      params = params.set('search', trimmed);
    }
    return this.http.get<ISyllabus[]>(UrlConstant.API.COURSE_SYLLABI(courseId), { params });
  }

  getSyllabiByProgramVersion(
    programVersionId: string,
    courseId?: string,
    status?: string,
    effectiveFromTermId?: string,
    search?: string,
  ): Observable<ISyllabus[]> {
    let params = new HttpParams();
    if (courseId) {
      params = params.set('courseId', courseId);
    }
    if (status) {
      params = params.set('status', status);
    }
    if (effectiveFromTermId) {
      params = params.set('effectiveFromTermId', effectiveFromTermId);
    }
    const trimmed = search?.trim();
    if (trimmed) {
      params = params.set('search', trimmed);
    }
    return this.http.get<ISyllabus[]>(UrlConstant.API.PROGRAM_VERSION_SYLLABI(programVersionId), { params });
  }

  getSyllabusById(id: string): Observable<ISyllabus> {
    return this.http.get<ISyllabus>(UrlConstant.API.SYLLABUS_DETAIL(id), {
      context: this.inlineErrors(),
    });
  }

  /**
   * Chi tiết đề cương tổng hợp trong MỘT lần gọi (GET /syllabi/{id}/detail):
   * syllabus + clos + chapters + khối theo từng PV (programVersion + pis + plos + cloPiLinks).
   * Không truyền programVersionIds thì backend tự suy từ clo-pi-links.
   */
  getSyllabusDetail(
    id: string,
    programVersionIds?: readonly string[],
  ): Observable<ISyllabusDetailResponse> {
    let params = new HttpParams();
    for (const pvId of programVersionIds ?? []) {
      params = params.append('programVersionIds', pvId);
    }
    return this.http.get<ISyllabusDetailResponse>(UrlConstant.API.SYLLABUS_DETAIL_COMPOSITE(id), {
      params,
      context: this.inlineErrors(),
    });
  }

  downloadImportTemplate(
    courseId: string,
    format: ImportTemplateFormat = 'xlsx',
    part?: SyllabusTemplatePart,
  ): Observable<Blob> {
    let params = new HttpParams().set('format', format);
    if (format === 'csv' && part) {
      params = params.set('part', part);
    }
    return this.http.get(UrlConstant.API.COURSE_SYLLABI_IMPORT_TEMPLATE(courseId), {
      responseType: 'blob',
      params,
      context: this.inlineErrors(),
    });
  }

  importSyllabusCsv(
    courseId: string,
    version: string,
    file: File,
    effectiveFromTermId?: string | null,
    chaptersFile?: File | null,
  ): Observable<ISyllabusCsvImportResponse> {
    const formData = this.buildImportFormData(version, file, effectiveFromTermId, chaptersFile);
    return this.http.post<ISyllabusCsvImportResponse>(
      UrlConstant.API.COURSE_SYLLABI_IMPORT(courseId),
      formData,
      { context: this.inlineErrors() },
    );
  }

  previewImportSyllabusCsv(
    courseId: string,
    version: string,
    file: File,
    effectiveFromTermId?: string | null,
    chaptersFile?: File | null,
  ): Observable<ISyllabusCsvImportResponse> {
    const formData = this.buildImportFormData(version, file, effectiveFromTermId, chaptersFile);
    return this.http.post<ISyllabusCsvImportResponse>(
      UrlConstant.API.COURSE_SYLLABI_IMPORT_PREVIEW(courseId),
      formData,
      { context: this.inlineErrors() },
    );
  }

  private buildImportFormData(
    version: string,
    file: File,
    effectiveFromTermId?: string | null,
    chaptersFile?: File | null,
  ): FormData {
    const formData = new FormData();
    formData.append('version', version);
    if (effectiveFromTermId) {
      formData.append('effectiveFromTermId', effectiveFromTermId);
    }
    formData.append('file', file);
    if (chaptersFile && isCsvFileName(file.name)) {
      formData.append('chaptersFile', chaptersFile);
    }
    return formData;
  }

  confirmImport(id: string): Observable<ISyllabusCsvImportResponse> {
    return this.http.post<ISyllabusCsvImportResponse>(
      UrlConstant.API.SYLLABUS_CONFIRM_IMPORT(id),
      {},
      { context: this.inlineErrors() },
    );
  }

  lockSyllabus(id: string): Observable<ISyllabus> {
    return this.http.put<ISyllabus>(UrlConstant.API.SYLLABUS_LOCK(id), {}, {
      context: this.inlineErrors(),
    });
  }

  updateSyllabusStatus(id: string, status: SyllabusStatus): Observable<ISyllabus> {
    const body: ISyllabusStatusUpdateRequest = { status };
    return this.http.put<ISyllabus>(UrlConstant.API.SYLLABUS_STATUS(id), body, {
      context: this.inlineErrors(),
    });
  }

  getChapters(syllabusId: string): Observable<ISyllabusChapter[]> {
    return this.http.get<ISyllabusChapter[]>(UrlConstant.API.SYLLABUS_CHAPTERS(syllabusId), {
      context: this.inlineErrors(),
    });
  }

  private inlineErrors(): HttpContext {
    return new HttpContext().set(INLINE_ERRORS, true);
  }
}
