import { HttpClient, HttpContext, HttpParams } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { UrlConstant } from '@constants/url.constant';
import { INLINE_ERRORS, REQUEST_TIMEOUT_MS } from '@interceptors/http-context.token';
import { ICsvImportResultResponse, IPagedResults } from '@models/common/response-data.model';
import { IAssessmentAlignmentResponse } from '@models/assessment/assessment.model';
import {
  ISection,
  ISectionAssessmentsWorkspaceResponse,
  ISectionRequest,
  ISectionStatusUpdateRequest,
  ISectionUpdateRequest,
} from '@models/course/section.model';
import { IUser } from '@models/user/user.model';
import { map, Observable } from 'rxjs';
import { ImportTemplateFormat, templateRequestParams } from '@services/common/import-file.util';

/**
 * Lớp học phần (F05a US-19). Backend: GET /sections phân trang (`page`, `size`), hỗ trợ lọc theo
 * `termId`, `academicYear`, `courseId`, `programVersionId`, `search` và `lecturerIds`.
 */
@Injectable({
  providedIn: 'root',
})
export class SectionService {
  private readonly http = inject(HttpClient);

  getSections(
    termId?: string,
    courseId?: string,
    search?: string,
    page = 0,
    size = 20,
    programVersionId?: string,
    academicYear?: string,
    lecturerIds?: readonly string[],
  ): Observable<IPagedResults<ISection>> {
    let params = new HttpParams()
      .set('page', page.toString())
      .set('size', size.toString());
    const trimmedTerm = termId?.trim();
    if (trimmedTerm) {
      params = params.set('termId', trimmedTerm);
    }
    const trimmedCourse = courseId?.trim();
    if (trimmedCourse) {
      params = params.set('courseId', trimmedCourse);
    }
    const trimmed = search?.trim();
    if (trimmed) {
      params = params.set('search', trimmed);
    }
    const trimmedPv = programVersionId?.trim();
    if (trimmedPv) {
      params = params.set('programVersionId', trimmedPv);
    }
    const trimmedYear = academicYear?.trim();
    if (trimmedYear) {
      params = params.set('academicYear', trimmedYear);
    }
    if (lecturerIds && lecturerIds.length > 0) {
      const uniqueLecturerIds = [...new Set(lecturerIds.map(id => id.trim()).filter(id => id.length > 0))];
      for (const id of uniqueLecturerIds) {
        params = params.append('lecturerIds', id);
      }
    }
    return this.http.get<IPagedResults<ISection>>(UrlConstant.API.SECTIONS, {
      params,
      context: this.inlineErrors(),
    });
  }

  getSection(id: string): Observable<ISection> {
    return this.http.get<ISection>(UrlConstant.API.SECTION_DETAIL(id), { context: this.inlineErrors() });
  }

  /** Danh sách giảng viên phục vụ hiển thị tên & chọn giảng viên mở lớp; có thể lọc theo Khoa qua `facultyId`. */
  getLecturers(facultyId?: string): Observable<IUser[]> {
    let params = new HttpParams();
    const trimmed = facultyId?.trim();
    if (trimmed) {
      params = params.set('facultyId', trimmed);
    }
    return this.http
      .get<IUser[] | { content?: IUser[]; }>(UrlConstant.API.SECTION_LECTURERS, { params, context: this.inlineErrors() })
      .pipe(map(res => (Array.isArray(res) ? res : (res?.content ?? []))));
  }

  createSection(model: ISectionRequest): Observable<ISection> {
    return this.http.post<ISection>(UrlConstant.API.SECTIONS, model, { context: this.inlineErrors() });
  }

  /** Chỉ đổi được danh sách giảng viên; học phần, đề cương, học kỳ của lớp là bất biến (F05a D3). */
  updateLecturers(id: string, model: ISectionUpdateRequest): Observable<ISection> {
    return this.http.put<ISection>(UrlConstant.API.SECTION_DETAIL(id), model, { context: this.inlineErrors() });
  }

  updateStatus(id: string, model: ISectionStatusUpdateRequest): Observable<ISection> {
    return this.http.put<ISection>(UrlConstant.API.SECTION_STATUS(id), model, { context: this.inlineErrors() });
  }

  downloadImportTemplate(format: ImportTemplateFormat = 'csv'): Observable<Blob> {
    return this.http.get(UrlConstant.API.SECTION_IMPORT_TEMPLATE, {
      responseType: 'blob',
      params: templateRequestParams(format),
      context: this.inlineErrors(),
    });
  }

  importSections(file: File): Observable<ICsvImportResultResponse> {
    const formData = new FormData();
    formData.append('file', file);
    return this.http.post<ICsvImportResultResponse>(UrlConstant.API.SECTION_IMPORT, formData, {
      context: this.inlineErrors().set(REQUEST_TIMEOUT_MS, 0),
    });
  }

  /** Workspace bài đánh giá của lớp trong MỘT lần gọi (section + assessments + templates + chapters + clos + course). */
  getAssessmentsWorkspace(sectionId: string): Observable<ISectionAssessmentsWorkspaceResponse> {
    return this.http.get<ISectionAssessmentsWorkspaceResponse>(
      UrlConstant.API.SECTION_ASSESSMENTS_WORKSPACE(sectionId),
      { context: this.inlineErrors() },
    );
  }

  getAssessmentAlignment(sectionId: string): Observable<IAssessmentAlignmentResponse> {
    return this.http.get<IAssessmentAlignmentResponse>(
      UrlConstant.API.SECTION_ASSESSMENT_ALIGNMENT(sectionId),
      { context: this.inlineErrors() },
    );
  }

  private inlineErrors(): HttpContext {
    return new HttpContext().set(INLINE_ERRORS, true);
  }
}
