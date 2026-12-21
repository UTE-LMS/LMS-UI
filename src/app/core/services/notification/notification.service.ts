import { HttpClient, HttpContext, HttpParams } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { UrlConstant } from '@constants/url.constant';
import { INLINE_ERRORS } from '@interceptors/http-context.token';
import { IPagedResults } from '@models/common/response-data.model';
import { IAffectedStudent, ICoverageNotification } from '@models/notification/notification.model';
import { Observable, Subject } from 'rxjs';

@Injectable({ providedIn: 'root' })
export class NotificationService {
  private readonly http = inject(HttpClient);
  private readonly apiUrl = UrlConstant.API.NOTIFICATIONS;
  private readonly changedSubject = new Subject<void>();
  readonly changed$ = this.changedSubject.asObservable();

  list(page: number, size: number, unread?: boolean, resolved?: boolean): Observable<IPagedResults<ICoverageNotification>> {
    let params = new HttpParams().set('page', page).set('size', size);
    if (unread !== undefined) params = params.set('unread', unread);
    if (resolved !== undefined) params = params.set('resolved', resolved);
    return this.http.get<IPagedResults<ICoverageNotification>>(this.apiUrl, { params, context: this.inlineErrors() });
  }

  unreadCount(): Observable<{ count: number; }> {
    return this.http.get<{ count: number; }>(`${this.apiUrl}/unread-count`, { context: this.inlineErrors() });
  }

  markRead(id: string): Observable<void> {
    return this.http.put<void>(`${this.apiUrl}/${encodeURIComponent(id)}/read`, null, { context: this.inlineErrors() });
  }

  students(id: string, page: number, size: number): Observable<IPagedResults<IAffectedStudent>> {
    const params = new HttpParams().set('page', page).set('size', size);
    return this.http.get<IPagedResults<IAffectedStudent>>(`${this.apiUrl}/${encodeURIComponent(id)}/students`, {
      params, context: this.inlineErrors(),
    });
  }

  notifyChanged(): void { this.changedSubject.next(); }

  private inlineErrors(): HttpContext { return new HttpContext().set(INLINE_ERRORS, true); }
}
