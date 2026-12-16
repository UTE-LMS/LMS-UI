import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { UrlConstant } from '@constants/url.constant';
import { IPagedResults } from '@models/common/response-data.model';
import {
  IAssessmentCloResultTraceResponse,
  IReportCreateRequest,
  ReportExportFormat,
  IReportResponse,
  ReportType,
  IScoreTraceResponse,
  IStudentResultTraceResponse,
} from '@models/measurement/measurement.model';
import { Observable } from 'rxjs';

@Injectable({ providedIn: 'root' })
export class ReportService {
  private readonly http = inject(HttpClient);

  generateReport(request: IReportCreateRequest): Observable<IReportResponse> {
    const cleanBody: IReportCreateRequest = {
      type: request.type,
      runId: request.runId.trim(),
    };
    const title = request.title?.trim();
    if (title) cleanBody.title = title;
    const sectionId = request.sectionId?.trim();
    if (sectionId) cleanBody.sectionId = sectionId;
    const courseId = request.courseId?.trim();
    if (courseId) cleanBody.courseId = courseId;
    const cohort = request.cohort?.trim();
    if (cohort) cleanBody.cohort = cohort;
    return this.http.post<IReportResponse>(UrlConstant.API.REPORTS, cleanBody);
  }

  listReports(
    type?: ReportType,
    programVersionId?: string,
    runId?: string,
    page = 0,
    size = 20,
  ): Observable<IPagedResults<IReportResponse>> {
    let params = new HttpParams()
      .set('page', String(page))
      .set('size', String(size));
    if (type) params = params.set('type', type);
    const pvId = programVersionId?.trim();
    if (pvId) params = params.set('programVersionId', pvId);
    const trimmedRunId = runId?.trim();
    if (trimmedRunId) params = params.set('runId', trimmedRunId);
    return this.http.get<IPagedResults<IReportResponse>>(UrlConstant.API.REPORTS, { params });
  }

  getReport(id: string): Observable<IReportResponse> {
    return this.http.get<IReportResponse>(UrlConstant.API.REPORT_DETAIL(id));
  }

  exportReport(id: string, format: ReportExportFormat = 'csv'): Observable<Blob> {
    const params = new HttpParams().set('format', format);
    return this.http.post(UrlConstant.API.REPORT_EXPORT(id), null, {
      params,
      responseType: 'blob',
    });
  }

  exportReportCsv(id: string): Observable<Blob> {
    return this.exportReport(id, 'csv');
  }

  exportReportExcel(id: string): Observable<Blob> {
    return this.exportReport(id, 'xlsx');
  }

  traceStudentResult(studentResultId: string): Observable<IStudentResultTraceResponse> {
    return this.http.get<IStudentResultTraceResponse>(
      UrlConstant.API.TRACE_STUDENT_RESULT(studentResultId),
    );
  }

  traceAssessmentCloResult(id: string): Observable<IAssessmentCloResultTraceResponse> {
    return this.http.get<IAssessmentCloResultTraceResponse>(
      UrlConstant.API.TRACE_ASSESSMENT_CLO_RESULT(id),
    );
  }

  traceScore(scoreId: string): Observable<IScoreTraceResponse> {
    return this.http.get<IScoreTraceResponse>(UrlConstant.API.TRACE_SCORE(scoreId));
  }
}
