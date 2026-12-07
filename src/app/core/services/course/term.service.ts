import { HttpClient, HttpContext, HttpParams } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { UrlConstant } from '@constants/url.constant';
import { INLINE_ERRORS } from '@interceptors/http-context.token';
import { IPagedResults } from '@models/common/response-data.model';
import {
  IAcademicYearCreateRequest,
  IAcademicYearGroup,
  ITerm,
  ITermStatusUpdateRequest,
  TermStatus,
} from '@models/course/term.model';
import { Observable } from 'rxjs';

/**
 * Quản lý Danh mục Học kỳ theo Năm học (F05a US-18, ADR 0018, phục vụ hiệu lực Đề cương F03 US-10).
 * Quyền ghi: chỉ ADMIN.
 * Quyền đọc: Mọi vai trò đã xác thực.
 */
@Injectable({
  providedIn: 'root',
})
export class TermService {
  private readonly http = inject(HttpClient);
  private readonly apiUrl = UrlConstant.API.TERMS;

  getTerms(
    search?: string,
    status?: TermStatus,
    page = 0,
    size = 20,
    academicYear?: string,
  ): Observable<IPagedResults<ITerm>> {
    let params = new HttpParams()
      .set('page', page.toString())
      .set('size', size.toString());
    const trimmed = search?.trim();
    if (trimmed) {
      params = params.set('search', trimmed);
    }
    const trimmedYear = academicYear?.trim();
    if (trimmedYear) {
      params = params.set('academicYear', trimmedYear);
    }
    if (status) {
      params = params.set('status', status);
    }
    return this.http.get<IPagedResults<ITerm>>(this.apiUrl, { params });
  }

  getGroupedTerms(search?: string, status?: TermStatus): Observable<IAcademicYearGroup[]> {
    let params = new HttpParams();
    const trimmed = search?.trim();
    if (trimmed) {
      params = params.set('search', trimmed);
    }
    if (status) {
      params = params.set('status', status);
    }
    return this.http.get<IAcademicYearGroup[]>(UrlConstant.API.TERMS_GROUPED, {
      params,
      context: this.inlineErrors(),
    });
  }

  getTermById(id: string): Observable<ITerm> {
    return this.http.get<ITerm>(UrlConstant.API.TERM_DETAIL(id), {
      context: this.inlineErrors(),
    });
  }

  createAcademicYear(model: IAcademicYearCreateRequest): Observable<IAcademicYearGroup> {
    return this.http.post<IAcademicYearGroup>(UrlConstant.API.TERM_ACADEMIC_YEARS, model, {
      context: this.inlineErrors(),
    });
  }

  updateTermStatus(id: string, model: ITermStatusUpdateRequest): Observable<ITerm> {
    return this.http.put<ITerm>(UrlConstant.API.TERM_STATUS(id), model, {
      context: this.inlineErrors(),
    });
  }

  deleteTerm(id: string): Observable<void> {
    return this.http.delete<void>(UrlConstant.API.TERM_DETAIL(id), {
      context: this.inlineErrors(),
    });
  }

  deleteAcademicYear(academicYear: string): Observable<void> {
    return this.http.delete<void>(UrlConstant.API.TERM_ACADEMIC_YEAR_DETAIL(academicYear), {
      context: this.inlineErrors(),
    });
  }

  private inlineErrors(): HttpContext {
    return new HttpContext().set(INLINE_ERRORS, true);
  }
}
