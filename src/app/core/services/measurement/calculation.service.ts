import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { UrlConstant } from '@constants/url.constant';
import { IPagedResults } from '@models/common/response-data.model';
import {
  AggregateResultResponse,
  CalculationRunRequest,
  CalculationRunResponse,
  IDashboardSummaryResponse,
  IStudentResultQuery,
  ResultLevel,
  StudentResultResponse,
} from '@models/measurement/measurement.model';
import { Observable } from 'rxjs';

@Injectable({ providedIn: 'root' })
export class CalculationService {
  private http = inject(HttpClient);

  triggerCalculation(request: CalculationRunRequest): Observable<CalculationRunResponse> {
    const cleanBody: CalculationRunRequest = {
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
    return this.http.post<CalculationRunResponse>(UrlConstant.API.CALCULATION_RUNS, cleanBody);
  }

  getCalculationRuns(
    programVersionId?: string,
    page = 0,
    size = 20,
  ): Observable<IPagedResults<CalculationRunResponse>> {
    let params = new HttpParams()
      .set('page', String(page))
      .set('size', String(size));
    const pvId = programVersionId?.trim();
    if (pvId) {
      params = params.set('programVersionId', pvId);
    }
    return this.http.get<IPagedResults<CalculationRunResponse>>(UrlConstant.API.CALCULATION_RUNS, { params });
  }

  /** Tổng quan trong MỘT lần gọi: đếm số liệu + lần chạy thành công mới nhất + aggregates đã tách theo level. */
  getDashboardSummary(): Observable<IDashboardSummaryResponse> {
    return this.http.get<IDashboardSummaryResponse>(UrlConstant.API.CALCULATION_DASHBOARD_SUMMARY);
  }

  getCalculationRun(id: string): Observable<CalculationRunResponse> {
    return this.http.get<CalculationRunResponse>(UrlConstant.API.CALCULATION_RUN_DETAIL(id));
  }

  getStudentResults(
    runId: string,
    query: IStudentResultQuery = {},
  ): Observable<IPagedResults<StudentResultResponse>> {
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
    return this.http.get<IPagedResults<StudentResultResponse>>(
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
  ): Observable<IPagedResults<AggregateResultResponse>> {
    let params = new HttpParams()
      .set('page', String(page))
      .set('size', String(size));
    if (level) params = params.set('level', level);
    const trimmedSectionId = sectionId?.trim();
    if (trimmedSectionId) params = params.set('sectionId', trimmedSectionId);
    return this.http.get<IPagedResults<AggregateResultResponse>>(
      UrlConstant.API.CALCULATION_RUN_AGGREGATE_RESULTS(runId),
      { params },
    );
  }
}
