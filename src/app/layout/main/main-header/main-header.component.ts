import { NgTemplateOutlet } from '@angular/common';
import { ChangeDetectionStrategy, Component, DestroyRef, inject, input, OnInit, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { NavigationEnd, Router, RouterLink } from '@angular/router';
import { SystemConstant } from '@constants/system.constant';
import { UrlConstant } from '@constants/url.constant';
import langDataEn from '@languages/en.json';
import langDataVi from '@languages/vi.json';
import { AuthService } from '@services/auth/auth.service';
import { NzButtonModule } from 'ng-zorro-antd/button';
import { NzDropdownModule } from 'ng-zorro-antd/dropdown';
import { NzGridModule } from 'ng-zorro-antd/grid';
import { filter, fromEvent, merge } from 'rxjs';

const MAX_TIMEOUT_MS = 2_147_483_647;

@Component({
  selector: 'app-main-header',
  templateUrl: './main-header.component.html',
  styleUrl: './main-header.component.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    NgTemplateOutlet,
    RouterLink,
    NzGridModule,
    NzDropdownModule,
    NzButtonModule,
  ],
})
export class MainHeaderComponent implements OnInit {
  private readonly authSvc = inject(AuthService);
  private readonly router = inject(Router);
  private readonly destroyRef = inject(DestroyRef);

  private expiryTimerId: ReturnType<typeof setTimeout> | null = null;

  readonly isLanding = input(false);

  readonly urlConst = UrlConstant;

  readonly isLogin = signal(false);
  readonly isAdmin = signal(false);
  readonly isFacultiesCatalogPage = signal(this.checkIsFacultiesCatalogPage(this.router.url));
  readonly isCoursesCatalogPage = signal(this.checkIsCoursesCatalogPage(this.router.url));

  readonly userName = signal('Menu');
  readonly userAvatarLink = signal('');

  // Language ///////////////////
  langData: Record<string, string> = (localStorage.getItem('language') === 'en' ? langDataEn : langDataVi).LAYOUT.MAIN.HEADER;

  protected readonly navTabs = [
    {
      key: 'programs',
      label: 'Chương trình đào tạo',
      icon: 'fa-graduation-cap',
      testId: 'header-tab-programs',
      routerLink: UrlConstant.ROUTE.MAIN.CATALOG_FACULTIES,
    },
    {
      key: 'syllabi',
      label: 'Đề cương',
      icon: 'fa-file-lines',
      testId: 'header-tab-syllabi',
      routerLink: UrlConstant.ROUTE.MAIN.CATALOG_COURSES,
    },
  ] as const;

  ngOnInit(): void {
    this.destroyRef.onDestroy(() => this.clearExpiryTimer());
    this.checkLogin();
    this.isFacultiesCatalogPage.set(this.checkIsFacultiesCatalogPage(this.router.url));
    this.isCoursesCatalogPage.set(this.checkIsCoursesCatalogPage(this.router.url));

    this.router.events
      .pipe(
        filter((e): e is NavigationEnd => e instanceof NavigationEnd),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe(event => {
        this.checkLogin();
        this.isFacultiesCatalogPage.set(this.checkIsFacultiesCatalogPage(event.urlAfterRedirects));
        this.isCoursesCatalogPage.set(this.checkIsCoursesCatalogPage(event.urlAfterRedirects));
      });

    merge(
      fromEvent(window, 'storage'),
      fromEvent(window, 'lms-session-changed'),
      fromEvent(window, 'focus'),
      fromEvent(document, 'visibilitychange').pipe(filter(() => document.visibilityState === 'visible')),
    )
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe(() => {
        this.checkLogin();
      });
  }

  checkLogin(): void {
    this.authSvc.clearExpiredSession();
    if (this.authSvc.isAuthenticated()) {
      this.isLogin.set(true);
      this.isAdmin.set(Object.values(SystemConstant.MNG_ROLE).some(role => this.authSvc.checkRole(role)));
      this.userAvatarLink.set(this.authSvc.getAvatarOfLogin() ?? '');
      this.userName.set(this.authSvc.getNameOfLogin());
      this.scheduleExpiryCheck();
    } else {
      this.clearExpiryTimer();
      this.isLogin.set(false);
      this.isAdmin.set(false);
      this.userAvatarLink.set('');
      this.userName.set('Menu');
    }
  }

  onLogOut(): void {
    this.clearExpiryTimer();
    this.authSvc.doLogout(UrlConstant.ROUTE.MAIN.HOMEPAGE);
    this.isLogin.set(false);
  }

  private scheduleExpiryCheck(): void {
    this.clearExpiryTimer();
    const remainingMs = this.authSvc.getSessionRemainingMs();
    if (remainingMs === null) {
      return;
    }
    const delay = Math.min(remainingMs, MAX_TIMEOUT_MS);
    this.expiryTimerId = setTimeout(() => this.checkLogin(), delay);
  }

  private clearExpiryTimer(): void {
    if (this.expiryTimerId !== null) {
      clearTimeout(this.expiryTimerId);
      this.expiryTimerId = null;
    }
  }

  private checkIsFacultiesCatalogPage(url: string): boolean {
    const path = url.split(/[?#]/)[0];
    return path === UrlConstant.ROUTE.MAIN.CATALOG_FACULTIES
      || path.startsWith(`${UrlConstant.ROUTE.MAIN.CATALOG_FACULTIES}/`);
  }

  private checkIsCoursesCatalogPage(url: string): boolean {
    const path = url.split(/[?#]/)[0];
    return path === UrlConstant.ROUTE.MAIN.CATALOG_COURSES
      || path.startsWith(`${UrlConstant.ROUTE.MAIN.CATALOG_COURSES}/`);
  }
}
