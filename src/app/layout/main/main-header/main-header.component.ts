import { NgTemplateOutlet } from '@angular/common';
import { ApplicationRef, ChangeDetectionStrategy, Component, DestroyRef, inject, input, OnInit, signal } from '@angular/core';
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
import { concat, filter, first, takeWhile, timer } from 'rxjs';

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
  private readonly appRef = inject(ApplicationRef);
  private readonly router = inject(Router);
  private readonly destroyRef = inject(DestroyRef);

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

    concat(this.appRef.isStable.pipe(first(isStable => isStable)), timer(0, 1000))
      .pipe(
        takeWhile(() => !this.isLogin()),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe(() => {
        this.checkLogin();
      });
  }

  checkLogin(): void {
    if (this.authSvc.getAuthData() && this.authSvc.getToken()) {
      this.isLogin.set(true);
      this.isAdmin.set(Object.values(SystemConstant.MNG_ROLE).some(role => this.authSvc.checkRole(role)));
      this.userAvatarLink.set(this.authSvc.getAvatarOfLogin() ?? '');
      this.userName.set(this.authSvc.getNameOfLogin());
    } else {
      this.isLogin.set(false);
    }
  }

  onLogOut(): void {
    this.authSvc.doLogout(UrlConstant.ROUTE.MAIN.HOMEPAGE);
    this.isLogin.set(false);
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
