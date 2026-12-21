import { DatePipe } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { ChangeDetectionStrategy, Component, DestroyRef, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { SystemConstant } from '@constants/system.constant';
import { UrlConstant } from '@constants/url.constant';
import { IPagedResults } from '@models/common/response-data.model';
import { IUserError } from '@models/common/user-error.model';
import { IAffectedStudent, ICoverageNotification } from '@models/notification/notification.model';
import { AuthService } from '@services/auth/auth.service';
import { toUserError } from '@services/common/api-error.util';
import { SectionService } from '@services/course/section.service';
import { SyllabusService } from '@services/course/syllabus.service';
import { NotificationService } from '@services/notification/notification.service';
import { ProgramVersionService } from '@services/program/program-version.service';
import { EmptyStateComponent } from '@widget/empty-state/empty-state.component';
import { ErrorStateComponent } from '@widget/error-state/error-state.component';
import { PageHeaderComponent } from '@widget/page-header/page-header.component';
import { NzButtonModule } from 'ng-zorro-antd/button';
import { NzPaginationModule } from 'ng-zorro-antd/pagination';
import { NzSelectModule } from 'ng-zorro-antd/select';
import { catchError, forkJoin, fromEvent, merge, of, Subscription } from 'rxjs';

interface INotificationView extends ICoverageNotification {
  sectionLabel: string;
  syllabusLabel: string;
  programLabel: string;
}

@Component({
  selector: 'app-notifications',
  imports: [DatePipe, FormsModule, EmptyStateComponent, ErrorStateComponent, PageHeaderComponent, NzButtonModule, NzPaginationModule, NzSelectModule],
  templateUrl: './notifications.component.html',
  styleUrl: './notifications.component.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class NotificationsComponent {
  private readonly service = inject(NotificationService);
  private readonly sections = inject(SectionService);
  private readonly syllabi = inject(SyllabusService);
  private readonly programs = inject(ProgramVersionService);
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  private readonly destroyRef = inject(DestroyRef);
  private requests = new Subscription();
  private studentRequest = new Subscription();
  private readonly identity = this.sessionKey();

  readonly items = signal<INotificationView[]>([]);
  readonly total = signal(0);
  readonly page = signal(1);
  readonly loading = signal(false);
  readonly error = signal<IUserError | null>(null);
  readonly selected = signal<INotificationView | null>(null);
  readonly students = signal<IPagedResults<IAffectedStudent> | null>(null);
  readonly studentPage = signal(1);
  readonly studentsLoading = signal(false);
  readonly studentError = signal<IUserError | null>(null);
  readonly marking = signal<string | null>(null);
  readonly actionError = signal<IUserError | null>(null);
  readFilter = '';
  resolvedFilter = '';
  readonly size = 20;

  constructor() {
    merge(fromEvent(window, 'storage'), fromEvent(window, 'lms-session-changed'), fromEvent(window, 'focus'))
      .pipe(takeUntilDestroyed(this.destroyRef)).subscribe(() => {
        if (this.sessionKey() !== this.identity) {
          this.requests.unsubscribe();
          this.studentRequest.unsubscribe();
          this.items.set([]);
          this.students.set(null);
          this.selected.set(null);
          void this.router.navigateByUrl(UrlConstant.ROUTE.MANAGEMENT.DASHBOARD);
        }
      });
    this.destroyRef.onDestroy(() => { this.requests.unsubscribe(); this.studentRequest.unsubscribe(); });
    fromEvent(window, 'focus').pipe(takeUntilDestroyed(this.destroyRef)).subscribe(() => {
      if (this.sessionKey() === this.identity && this.allowed()) this.load();
    });
    if (this.allowed()) this.load();
  }

  private sessionKey(): string {
    return `${localStorage.getItem(SystemConstant.CURRENT_INFO_DATA) ?? ''}|${localStorage.getItem(SystemConstant.CURRENT_INFO) ?? ''}`;
  }

  private allowed(): boolean {
    return this.auth.hasAnyRole([SystemConstant.ROLE.ADMIN, SystemConstant.ROLE.DEAN, SystemConstant.ROLE.VICE_DEAN]);
  }

  applyFilters(): void { this.page.set(1); this.load(); }
  changePage(page: number): void { this.page.set(page); this.load(); }

  load(): void {
    this.requests.unsubscribe();
    this.studentRequest.unsubscribe();
    this.requests = new Subscription();
    this.items.set([]);
    this.selected.set(null);
    this.students.set(null);
    this.error.set(null);
    this.actionError.set(null);
    this.marking.set(null);
    this.loading.set(true);
    const unread = this.readFilter === '' ? undefined : this.readFilter === 'unread';
    const resolved = this.resolvedFilter === '' ? undefined : this.resolvedFilter === 'resolved';
    this.requests.add(this.service.list(this.page() - 1, this.size, unread, resolved).subscribe({
      next: result => {
        this.service.notifyChanged();
        this.total.set(result.totalElements);
        if (!result.content.length) { this.loading.set(false); return; }
        this.requests.add(forkJoin(result.content.map(n => forkJoin({
          section: this.sections.getSection(n.sectionId).pipe(catchError(() => of(null))),
          syllabus: this.syllabi.getSyllabusById(n.syllabusId).pipe(catchError(() => of(null))),
          program: this.programs.getProgramVersionById(n.programVersionId).pipe(catchError(() => of(null))),
        }))).subscribe({
          next: details => {
            this.items.set(result.content.map((n, i) => ({
              ...n,
              sectionLabel: details[i].section?.code ?? `ID: ${n.sectionId}`,
              syllabusLabel: details[i].syllabus ? `${details[i].syllabus?.courseCode ?? 'Đề cương'} · ${details[i].syllabus?.version}` : `ID: ${n.syllabusId}`,
              programLabel: details[i].program ? `${details[i].program?.programCode ?? details[i].program?.programName ?? 'CTĐT'} · ${details[i].program?.version}` : `ID: ${n.programVersionId}`,
            })));
            this.loading.set(false);
          },
        }));
      },
      error: err => { this.loading.set(false); this.clearOnDenied(err); this.error.set(toUserError(err)); },
    }));
  }

  markRead(item: INotificationView): void {
    if (this.marking()) return;
    this.marking.set(item.id);
    this.actionError.set(null);
    this.requests.add(this.service.markRead(item.id).subscribe({
      next: () => { this.marking.set(null); this.service.notifyChanged(); this.load(); },
      error: err => { this.marking.set(null); this.clearOnDenied(err); this.actionError.set(toUserError(err)); },
    }));
  }

  showStudents(item: INotificationView): void {
    this.selected.set(item);
    this.studentPage.set(1);
    this.loadStudents();
  }

  loadStudents(): void {
    const item = this.selected();
    if (!item) return;
    this.studentRequest.unsubscribe();
    this.students.set(null);
    this.studentError.set(null);
    this.studentsLoading.set(true);
    this.studentRequest = this.service.students(item.id, this.studentPage() - 1, this.size).subscribe({
      next: result => { if (this.selected()?.id === item.id) { this.students.set(result); this.studentsLoading.set(false); } },
      error: err => { if (this.selected()?.id === item.id) { this.clearOnDenied(err); this.studentError.set(toUserError(err)); this.studentsLoading.set(false); } },
    });
  }

  changeStudentPage(page: number): void { this.studentPage.set(page); this.loadStudents(); }

  closeStudents(): void {
    this.studentRequest.unsubscribe();
    this.selected.set(null);
    this.students.set(null);
  }

  private clearOnDenied(error: unknown): void {
    if (error instanceof HttpErrorResponse && (error.status === 401 || error.status === 403)) {
      this.items.set([]);
      this.selected.set(null);
      this.students.set(null);
      this.actionError.set(toUserError(error));
      this.service.notifyChanged();
    }
  }
}
