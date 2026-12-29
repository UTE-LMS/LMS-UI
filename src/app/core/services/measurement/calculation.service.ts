import { HttpClient, HttpContext, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { UrlConstant } from '@constants/url.constant';
import { SKIP_SPINNER } from '@interceptors/http-context.token';
import { IPagedResults } from '@models/common/response-data.model';
import {
  ExcludedStudentStatusFilter,
  IAggregateResultResponse,
  ICalculationRunRequest,
  ICalculationRunResponse,
  IDashboardSummaryResponse,
  IExcludedStudentResponse,
  IStudentResultQuery,
  IStudentResultResponse,
  ResultLevel,
} from '@models/measurement/measurement.model';
import { Observable } from 'rxjs';

@Injectable({ providedIn: 'root' })
export class CalculationService {
  private readonly http = inject(HttpClient);

  triggerCalculation(request: ICalculationRunRequest): Observable<ICalculationRunResponse> {
    const cleanBody: ICalculationRunRequest = {
      scope: request.scope,
      official: request.official,
    };
    const pvId = request.programVersionId?.trim();
    if (pvId) {
      cleanBody.programVersionId = pvId;
    }
    const termId = request.termId?.trim();
    if (termId) {
      cleanBody.termId = termId;
    }
    const sectionIds = (request.sectionIds ?? []).map(s => s.trim()).filter(Boolean);
    if (sectionIds.length > 0) {
      cleanBody.sectionIds = sectionIds;
    }
    const courseIds = (request.courseIds ?? []).map(c => c.trim()).filter(Boolean);
    if (courseIds.length > 0) {
      cleanBody.courseIds = courseIds;
    }
    const cohorts = (request.cohorts ?? []).map(c => c.trim()).filter(Boolean);
    if (cohorts.length > 0) {
      cleanBody.cohorts = cohorts;
    }
    return this.http.post<ICalculationRunResponse>(UrlConstant.API.CALCULATION_RUNS, cleanBody);
  }

  getCalculationRuns(
    programVersionId?: string,
    page = 0,
    size = 20,
  ): Observable<IPagedResults<ICalculationRunResponse>> {
    let params = new HttpParams()
      .set('page', String(page))
      .set('size', String(size));
    const pvId = programVersionId?.trim();
    if (pvId) {
      params = params.set('programVersionId', pvId);
    }
    return this.http.get<IPagedResults<ICalculationRunResponse>>(UrlConstant.API.CALCULATION_RUNS, { params });
  }

  /** Tổng quan trong MỘT lần gọi: đếm số liệu + lần chạy thành công mới nhất + aggregates đã tách theo level. */
  getDashboardSummary(): Observable<IDashboardSummaryResponse> {
    return this.http.get<IDashboardSummaryResponse>(UrlConstant.API.CALCULATION_DASHBOARD_SUMMARY);
  }

  getCalculationRun(id: string, options?: { silent?: boolean; }): Observable<ICalculationRunResponse> {
    const context = options?.silent ? new HttpContext().set(SKIP_SPINNER, true) : undefined;
    return this.http.get<ICalculationRunResponse>(
      UrlConstant.API.CALCULATION_RUN_DETAIL(id),
      context ? { context } : undefined,
    );
  }

  getStudentResults(
    runId: string,
    query: IStudentResultQuery = {},
  ): Observable<IPagedResults<IStudentResultResponse>> {
    let params = new HttpParams()
      .set('page', String(query.page ?? 0))
      .set('size', String(query.size ?? 20));
    if (query.level) params = params.set('level', query.level);
    const sectionId = query.sectionId?.trim();
    if (sectionId) params = params.set('sectionId', sectionId);
    const assessmentId = query.assessmentId?.trim();
    if (assessmentId) params = params.set('assessmentId', assessmentId);
    const studentId = query.studentId?.trim();
    if (studentId) params = params.set('studentId', studentId);
    const subjectId = query.subjectId?.trim();
    if (subjectId) params = params.set('subjectId', subjectId);
    if (query.passed !== undefined) params = params.set('passed', String(query.passed));
    return this.http.get<IPagedResults<IStudentResultResponse>>(
      UrlConstant.API.CALCULATION_RUN_STUDENT_RESULTS(runId),
      { params },
    );
  }

  getAggregateResults(
    runId: string,
    level?: ResultLevel,
    sectionId?: string,
    page = 0,
    size = 20,
  ): Observable<IPagedResults<IAggregateResultResponse>> {
    let params = new HttpParams()
      .set('page', String(page))
      .set('size', String(size));
    if (level) params = params.set('level', level);
    const trimmedSectionId = sectionId?.trim();
    if (trimmedSectionId) params = params.set('sectionId', trimmedSectionId);
    return this.http.get<IPagedResults<IAggregateResultResponse>>(
      UrlConstant.API.CALCULATION_RUN_AGGREGATE_RESULTS(runId),
      { params },
    );
  }

  /**
   * Tra cứu danh sách sinh viên bị loại khỏi mẫu số PI/PLO (ADR 0029).
   * Chỉ khả dụng cho ADMIN, DEAN, VICE_DEAN (backend chặn LECTURER trả 403).
   */
  getExcludedStudents(
    runId: string,
    status?: ExcludedStudentStatusFilter,
    page = 0,
    size = 20,
  ): Observable<IPagedResults<IExcludedStudentResponse>> {
    let params = new HttpParams()
      .set('page', String(page))
      .set('size', String(size));
    if (status) {
      params = params.set('status', status);
    }
    return this.http.get<IPagedResults<IExcludedStudentResponse>>(
      UrlConstant.API.CALCULATION_RUN_EXCLUDED_STUDENTS(runId),
      { params },
    );
  }
}
