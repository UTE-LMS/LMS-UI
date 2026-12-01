import { HttpClient, HttpContext, HttpParams } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { UrlConstant } from '@constants/url.constant';
import { INLINE_ERRORS } from '@interceptors/http-context.token';
import {
  ISyllabus,
  ISyllabusChapter,
  ISyllabusChapterImportResponse,
  ISyllabusChapterRequest,
  ISyllabusCsvImportResponse,
  ISyllabusStatusUpdateRequest,
  SyllabusStatus,
} from '@models/course/syllabus.model';
import { Observable } from 'rxjs';
import { ImportTemplateFormat, templateRequestParams } from '@services/common/import-file.util';

/**
 * Quản lý Phiên bản Đề cương Học phần (F03 US-10, ADR 0014).
 * Import CSV & phê duyệt CONFIRMED / ARCHIVED: PROGRAM_MANAGER trong scope.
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

  downloadImportTemplate(courseId: string, format: ImportTemplateFormat = 'csv'): Observable<Blob> {
    return this.http.get(UrlConstant.API.COURSE_SYLLABI_IMPORT_TEMPLATE(courseId), {
      responseType: 'blob',
      params: templateRequestParams(format),
      context: this.inlineErrors(),
    });
  }

  importSyllabusCsv(
    courseId: string,
    version: string,
    programVersionId: string,
    file: File,
    effectiveFromTermId?: string | null,
  ): Observable<ISyllabusCsvImportResponse> {
    const formData = new FormData();
    formData.append('version', version);
    formData.append('programVersionId', programVersionId);
    if (effectiveFromTermId) {
      formData.append('effectiveFromTermId', effectiveFromTermId);
    }
    formData.append('file', file);
    return this.http.post<ISyllabusCsvImportResponse>(
      UrlConstant.API.COURSE_SYLLABI_IMPORT(courseId),
      formData,
      { context: this.inlineErrors() },
    );
  }

  previewImportSyllabusCsv(
    courseId: string,
    version: string,
    programVersionId: string,
    file: File,
    effectiveFromTermId?: string,
  ): Observable<ISyllabusCsvImportResponse> {
    const formData = new FormData();
    formData.append('version', version);
    formData.append('programVersionId', programVersionId);
    if (effectiveFromTermId) {
      formData.append('effectiveFromTermId', effectiveFromTermId);
    }
    formData.append('file', file);
    return this.http.post<ISyllabusCsvImportResponse>(
      UrlConstant.API.COURSE_SYLLABI_IMPORT_PREVIEW(courseId),
      formData,
      { context: this.inlineErrors() },
    );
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

  downloadChaptersImportTemplate(syllabusId: string, format: ImportTemplateFormat = 'csv'): Observable<Blob> {
    return this.http.get(UrlConstant.API.SYLLABUS_CHAPTERS_IMPORT_TEMPLATE(syllabusId), {
      responseType: 'blob',
      params: templateRequestParams(format),
      context: this.inlineErrors(),
    });
  }

  importChapters(syllabusId: string, file: File): Observable<ISyllabusChapterImportResponse> {
    const formData = new FormData();
    formData.append('file', file);
    return this.http.post<ISyllabusChapterImportResponse>(
      UrlConstant.API.SYLLABUS_CHAPTERS_IMPORT(syllabusId),
      formData,
      { context: this.inlineErrors() },
    );
  }

  updateChapter(
    syllabusId: string,
    chapterId: string,
    body: ISyllabusChapterRequest,
  ): Observable<ISyllabusChapter> {
    return this.http.put<ISyllabusChapter>(
      UrlConstant.API.SYLLABUS_CHAPTER_DETAIL(syllabusId, chapterId),
      body,
      { context: this.inlineErrors() },
    );
  }

  deleteChapter(syllabusId: string, chapterId: string): Observable<void> {
    return this.http.delete<void>(UrlConstant.API.SYLLABUS_CHAPTER_DETAIL(syllabusId, chapterId), {
      context: this.inlineErrors(),
    });
  }

  private inlineErrors(): HttpContext {
    return new HttpContext().set(INLINE_ERRORS, true);
  }
}
