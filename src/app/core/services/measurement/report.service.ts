import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { UrlConstant } from '@constants/url.constant';
import { IPagedResults } from '@models/common/response-data.model';
import {
  ReportCreateRequest,
  ReportExportFormat,
  ReportResponse,
  ReportType,
  ScoreTraceResponse,
  StudentResultTraceResponse,
} from '@models/measurement/measurement.model';
import { Observable } from 'rxjs';

@Injectable({ providedIn: 'root' })
export class ReportService {
  private http = inject(HttpClient);

  generateReport(request: ReportCreateRequest): Observable<ReportResponse> {
    const cleanBody: ReportCreateRequest = {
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
    return this.http.post<ReportResponse>(UrlConstant.API.REPORTS, cleanBody);
  }

  listReports(
    type?: ReportType,
    programVersionId?: string,
    runId?: string,
    page = 0,
    size = 20,
  ): Observable<IPagedResults<ReportResponse>> {
    let params = new HttpParams()
      .set('page', String(page))
      .set('size', String(size));
    if (type) params = params.set('type', type);
    const pvId = programVersionId?.trim();
    if (pvId) params = params.set('programVersionId', pvId);
    const trimmedRunId = runId?.trim();
    if (trimmedRunId) params = params.set('runId', trimmedRunId);
    return this.http.get<IPagedResults<ReportResponse>>(UrlConstant.API.REPORTS, { params });
  }

  getReport(id: string): Observable<ReportResponse> {
    return this.http.get<ReportResponse>(UrlConstant.API.REPORT_DETAIL(id));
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

  traceStudentResult(studentResultId: string): Observable<StudentResultTraceResponse> {
    return this.http.get<StudentResultTraceResponse>(
      UrlConstant.API.TRACE_STUDENT_RESULT(studentResultId),
    );
  }

  traceScore(scoreId: string): Observable<ScoreTraceResponse> {
    return this.http.get<ScoreTraceResponse>(UrlConstant.API.TRACE_SCORE(scoreId));
  }
}
