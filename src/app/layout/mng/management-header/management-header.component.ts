import { NgTemplateOutlet } from '@angular/common';
import { ChangeDetectionStrategy, Component, DestroyRef, OnInit, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Router, RouterLink, RouterLinkActive } from '@angular/router';
import { ERROR_MESSAGE } from '@constants/error-message.constant';
import { SystemConstant } from '@constants/system.constant';
import { UrlConstant } from '@constants/url.constant';
import { ISiderMenu } from '@models/common/sider-menu.model';
import { coursesMngMenu } from '@mng/courses/courses.menu';
import { curriculumMngMenu } from '@mng/curriculum/curriculum.menu';
import { facultiesMngMenu } from '@mng/faculties/faculties.menu';
import { programsMngMenu } from '@mng/programs/programs.menu';
import { sectionsMngMenu } from '@mng/sections/sections.menu';
import { syllabiMngMenu } from '@mng/syllabi/syllabi.menu';
import { calculationsMngMenu } from '@mng/calculations/calculations.menu';
import { reportsMngMenu } from '@mng/reports/reports.menu';
import { analyticsMngMenu } from '@mng/analytics/analytics.menu';
import { auditLogsMngMenu } from '@mng/audit-logs/audit-logs.menu';
import { studentsMngMenu } from '@mng/students/students.menu';
import { usersMngMenu } from '@mng/users/users.menu';
import { AuthService } from '@services/auth/auth.service';
import { NotificationService } from '@services/notification/notification.service';
import { ToastrService } from 'ngx-toastr';
import { catchError, filter, fromEvent, merge, of, startWith, Subject, switchMap } from 'rxjs';
import { NzDropdownModule } from 'ng-zorro-antd/dropdown';
import { NzMenuModule } from 'ng-zorro-antd/menu';

const MAX_TIMEOUT_MS = 2_147_483_647;

const dashboardMenu: ISiderMenu[] = [
  {
    roles: Object.values(SystemConstant.MNG_ROLE),
    icon: 'fa-solid fa-solar-panel',
    title: 'Tổng quan',
    routerLink: UrlConstant.ROUTE.MANAGEMENT.DASHBOARD,
    listChild: [],
  },
];

@Component({
  selector: 'app-management-header',
  templateUrl: './management-header.component.html',
  styleUrl: './management-header.component.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    NgTemplateOutlet,
    RouterLink,
    RouterLinkActive,
    NzDropdownModule,
    NzMenuModule,
  ],
})
export class ManagementHeaderComponent implements OnInit {
  private readonly authSvc = inject(AuthService);
  private readonly router = inject(Router);
  private readonly notificationSvc = inject(NotificationService);
  private readonly destroyRef = inject(DestroyRef);
  private readonly alert = inject(ToastrService, { optional: true });

  private readonly sessionCheck$ = new Subject<void>();
  private expiryTimerId: ReturnType<typeof setTimeout> | null = null;
  private loggingOut = false;
  private redirectingToLogin = false;

  readonly urlConst = UrlConstant;

  readonly username = signal('');
  readonly fullName = signal('');
  readonly roles = signal<string[]>([]);
  readonly mobileMenuOpen = signal(false);
  readonly unreadCount = signal<number | null>(null);
  readonly canSeeNotifications = computed(() => this.roles().some(role => [SystemConstant.ROLE.ADMIN, SystemConstant.ROLE.DEAN, SystemConstant.ROLE.VICE_DEAN].some(allowed => allowed === role)));

  /**
   * Danh sách mục điều hướng trên sidebar được tổng hợp từ menu của từng chức năng.
   */
  readonly allNavItems: ISiderMenu[] = [
    ...dashboardMenu,
    ...curriculumMngMenu,
    ...coursesMngMenu,
    ...syllabiMngMenu,
    ...sectionsMngMenu,
    ...calculationsMngMenu,
    ...reportsMngMenu,
    ...analyticsMngMenu,
    ...facultiesMngMenu,
    ...programsMngMenu,
    ...usersMngMenu,
    ...studentsMngMenu,
    ...auditLogsMngMenu,
  ];

  /** Lọc các mục menu phù hợp với vai trò của người dùng hiện tại */
  readonly visibleNavItems = computed(() => {
    const userRoles = this.roles();
    return this.allNavItems.filter(item => {
      if (!item.roles || item.roles.length === 0) {
        return true;
      }
      return item.roles.some(r => userRoles.includes(r));
    });
  });

  /** Phân nhóm menu sidebar theo bố cục LOMS trong UI.pdf */
  readonly navSections = computed(() => {
    const items = this.visibleNavItems();
    const byRoute = (route: string) => items.filter(i => i.routerLink === route);

    const primary = byRoute(UrlConstant.ROUTE.MANAGEMENT.DASHBOARD);
    const setup = [
      ...byRoute(UrlConstant.ROUTE.MANAGEMENT.CURRICULUM),
      ...byRoute(UrlConstant.ROUTE.MANAGEMENT.COURSES),
      ...byRoute(UrlConstant.ROUTE.MANAGEMENT.SYLLABI),
      ...byRoute(UrlConstant.ROUTE.MANAGEMENT.SECTIONS),
    ];
    const measurement = [
      ...byRoute(UrlConstant.ROUTE.MANAGEMENT.CALCULATIONS),
      ...byRoute(UrlConstant.ROUTE.MANAGEMENT.REPORTS),
      ...byRoute(UrlConstant.ROUTE.MANAGEMENT.ANALYTICS),
    ];
    const system = [
      ...byRoute(UrlConstant.ROUTE.MANAGEMENT.FACULTIES),
      ...byRoute(UrlConstant.ROUTE.MANAGEMENT.PROGRAMS),
      ...byRoute(UrlConstant.ROUTE.MANAGEMENT.USERS),
      ...byRoute(UrlConstant.ROUTE.MANAGEMENT.STUDENTS),
      ...byRoute(UrlConstant.ROUTE.MANAGEMENT.AUDIT_LOGS),
    ];

    const groups: { label: string | null; items: ISiderMenu[]; }[] = [];
    if (primary.length > 0) {
      groups.push({ label: null, items: primary });
    }
    if (setup.length > 0) {
      groups.push({ label: 'THIẾT LẬP', items: setup });
    }
    if (measurement.length > 0) {
      groups.push({ label: 'ĐO LƯỜNG & BÁO CÁO', items: measurement });
    }
    if (system.length > 0) {
      groups.push({ label: 'HỆ THỐNG', items: system });
    }
    return groups;
  });

  toggleMobileMenu(): void {
    this.mobileMenuOpen.update(v => !v);
  }

  closeMobileMenu(): void {
    this.mobileMenuOpen.set(false);
  }

  /** Viết tắt 2 chữ cái đại diện vai trò chính để hiển thị huy hiệu avatar như trong UI.pdf */
  readonly roleBadgeText = computed(() => {
    const userRoles = this.roles();
    if (userRoles.includes(SystemConstant.ROLE.ADMIN)) return 'QT';
    if (userRoles.includes(SystemConstant.ROLE.DEAN)) return 'TK';
    if (userRoles.includes(SystemConstant.ROLE.VICE_DEAN)) return 'PK';
    if (userRoles.includes(SystemConstant.ROLE.LECTURER)) return 'GV';
    return 'ND';
  });

  /** Tên hiển thị của vai trò chính */
  readonly roleTitle = computed(() => {
    const userRoles = this.roles();
    const primaryRole = userRoles[0];
    const match = SystemConstant.ROLE_TITLE.find(r => r.id === primaryRole);
    return match ? match.title.vi : primaryRole || 'Người dùng';
  });

  ngOnInit(): void {
    this.destroyRef.onDestroy(() => this.clearExpiryTimer());
    merge(
      this.sessionCheck$,
      this.notificationSvc.changed$,
      fromEvent(window, 'storage'),
      fromEvent(window, 'lms-session-changed'),
      fromEvent(window, 'focus'),
      fromEvent(document, 'visibilitychange').pipe(filter(() => document.visibilityState === 'visible')),
    ).pipe(
      startWith(null),
      switchMap(() => {
        if (!this.authSvc.isAuthenticated()) {
          this.handleUnauthenticatedSession();
          return of(null);
        }
        this.unreadCount.set(null);
        this.refreshUserInfo();
        this.scheduleExpiryCheck();
        return this.canSeeNotifications() ? this.notificationSvc.unreadCount().pipe(catchError(() => of(null))) : of(null);
      }),
      takeUntilDestroyed(this.destroyRef),
    ).subscribe(result => this.unreadCount.set(result?.count ?? null));
  }

  refreshUserInfo(): void {
    this.username.set(this.authSvc.getUsername());
    this.fullName.set(this.authSvc.getNameOfLogin());
    this.roles.set(this.authSvc.getRoles());
  }

  /**
   * Đăng xuất: Báo backend vô hiệu hóa token và điều hướng về trang đăng nhập
   */
  doLogout(): void {
    this.loggingOut = true;
    this.clearExpiryTimer();
    this.authSvc.logout().subscribe(() => {
      void this.router.navigateByUrl(UrlConstant.ROUTE.AUTH.LOGIN);
    });
  }

  private handleUnauthenticatedSession(): void {
    this.clearExpiryTimer();
    this.username.set('');
    this.fullName.set('');
    this.roles.set([]);
    this.unreadCount.set(null);

    if (this.loggingOut || this.redirectingToLogin) {
      return;
    }

    this.redirectingToLogin = true;
    const expired = this.authSvc.clearExpiredSession();
    if (expired) {
      this.alert?.warning(ERROR_MESSAGE.UNAUTHORIZED.message);
    }

    const returnUrl = this.router.url;
    if (returnUrl.startsWith(UrlConstant.ROUTE.AUTH.LOGIN)) {
      this.redirectingToLogin = false;
      return;
    }

    void Promise.resolve(this.router.navigate([UrlConstant.ROUTE.AUTH.LOGIN], { queryParams: { returnUrl } }))
      .finally(() => { this.redirectingToLogin = false; });
  }

  private scheduleExpiryCheck(): void {
    this.clearExpiryTimer();
    const remainingMs = this.authSvc.getSessionRemainingMs();
    if (remainingMs === null) {
      return;
    }
    const delay = Math.min(remainingMs, MAX_TIMEOUT_MS);
    this.expiryTimerId = setTimeout(() => this.sessionCheck$.next(), delay);
  }

  private clearExpiryTimer(): void {
    if (this.expiryTimerId !== null) {
      clearTimeout(this.expiryTimerId);
      this.expiryTimerId = null;
    }
  }
}
