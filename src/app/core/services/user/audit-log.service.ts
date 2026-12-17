import { HttpClient, HttpParams } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { UrlConstant } from '@constants/url.constant';
import {
  IAuditLog,
  IAuditLogFilter,
  IAuditScoreDiff,
  IAuditScoreDiffFilter,
} from '@models/common/audit-log.model';
import { IPagedResults } from '@models/common/response-data.model';
import { Observable } from 'rxjs';

/** F01 - Nhật ký thao tác, chỉ đọc. ADMIN xem toàn hệ thống; DEAN/VICE_DEAN xem theo Khoa. Trang 0-based, size 1..100. */
@Injectable({ providedIn: 'root' })
export class AuditLogService {
  private readonly http = inject(HttpClient);
  private readonly apiUrl = UrlConstant.API.AUDIT_LOGS;

  filter(filter: Partial<IAuditLogFilter>, page: number, size: number): Observable<IPagedResults<IAuditLog>> {
    let params = new HttpParams().set('page', page.toString()).set('size', size.toString());
    for (const [key, value] of Object.entries(filter) as [string, string | undefined][]) {
      if (value) {
        params = params.set(key, value);
      }
    }
    return this.http.get<IPagedResults<IAuditLog>>(this.apiUrl, { params });
  }

  getScoreDiffs(
    auditLogId: string,
    page = 0,
    size = 50,
    filter?: IAuditScoreDiffFilter,
  ): Observable<IPagedResults<IAuditScoreDiff>> {
    const safePage = Math.max(0, page);
    const safeSize = Math.min(100, Math.max(1, size));
    let params = new HttpParams()
      .set('page', safePage.toString())
      .set('size', safeSize.toString());
    const search = filter?.search?.trim();
    if (search) {
      params = params.set('search', search);
    }
    const cloCode = filter?.cloCode?.trim();
    if (cloCode) {
      params = params.set('cloCode', cloCode);
    }
    const itemCode = filter?.itemCode?.trim();
    if (itemCode) {
      params = params.set('itemCode', itemCode);
    }
    return this.http.get<IPagedResults<IAuditScoreDiff>>(UrlConstant.API.AUDIT_LOG_SCORE_DIFFS(auditLogId), { params });
  }
}
