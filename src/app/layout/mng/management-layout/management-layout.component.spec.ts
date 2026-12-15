import { ChangeDetectionStrategy, Component } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { AuthService } from '@services/auth/auth.service';
import { of } from 'rxjs';
import { ManagementLayoutComponent } from './management-layout.component';

@Component({
  selector: 'app-dummy-page',
  template: '',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
class DummyPageComponent {}

describe('ManagementLayoutComponent', () => {
  let fixture: ComponentFixture<ManagementLayoutComponent>;
  let router: Router;

  beforeEach(async () => {
    const authMock = {
      getNameOfLogin: () => 'Admin',
      getUsername: () => 'admin',
      getRoles: () => ['ADMIN'],
      getAuthData: () => ({ username: 'admin', fullName: 'Admin', roles: ['ADMIN'] }),
      isLoggedIn: () => true,
      logout: () => of(undefined),
    };

    await TestBed.configureTestingModule({
      imports: [ManagementLayoutComponent],
      providers: [
        { provide: AuthService, useValue: authMock },
        provideRouter([
          {
            path: 'mng',
            component: ManagementLayoutComponent,
            children: [
              {
                path: 'dashboard',
                component: DummyPageComponent,
                data: { breadcrumb: 'Tổng quan' },
              },
              {
                path: 'users',
                data: { breadcrumb: 'Người dùng' },
                children: [
                  { path: '', component: DummyPageComponent },
                  {
                    path: 'new',
                    component: DummyPageComponent,
                    data: { breadcrumb: 'Thêm người dùng' },
                  },
                ],
              },
              {
                path: 'sections',
                data: { breadcrumb: 'Lớp học phần' },
                children: [
                  { path: '', component: DummyPageComponent },
                  {
                    path: ':sectionId',
                    component: DummyPageComponent,
                    data: { breadcrumb: 'Chi tiết lớp học phần' },
                  },
                ],
              },
            ],
          },
        ]),
      ],
    }).compileComponents();

    router = TestBed.inject(Router);
    fixture = TestBed.createComponent(ManagementLayoutComponent);
  });

  it('should render dashboard breadcrumb without parent links', async () => {
    await router.navigateByUrl('/mng/dashboard');
    fixture.detectChanges();

    const comp = fixture.componentInstance;
    expect(comp.breadcrumb()?.heading).toBe('Tổng quan');
    expect(comp.breadcrumb()?.listBreadcrumb).toEqual([]);
  });

  it('should render list page breadcrumb under Tổng quan', async () => {
    await router.navigateByUrl('/mng/users');
    fixture.detectChanges();

    const comp = fixture.componentInstance;
    expect(comp.breadcrumb()?.heading).toBe('Người dùng');
    expect(comp.breadcrumb()?.listBreadcrumb).toEqual([
      { title: 'Tổng quan', link: '/mng/dashboard' },
    ]);
  });

  it('should render nested create page breadcrumb with parent list link', async () => {
    await router.navigateByUrl('/mng/users/new');
    fixture.detectChanges();

    const comp = fixture.componentInstance;
    expect(comp.breadcrumb()?.heading).toBe('Thêm người dùng');
    expect(comp.breadcrumb()?.listBreadcrumb).toEqual([
      { title: 'Tổng quan', link: '/mng/dashboard' },
      { title: 'Người dùng', link: '/mng/users' },
    ]);
  });

  it('should render section detail breadcrumb with parent section link', async () => {
    await router.navigateByUrl('/mng/sections/sec-1');
    fixture.detectChanges();

    const comp = fixture.componentInstance;
    expect(comp.breadcrumb()?.heading).toBe('Chi tiết lớp học phần');
    expect(comp.breadcrumb()?.listBreadcrumb).toEqual([
      { title: 'Tổng quan', link: '/mng/dashboard' },
      { title: 'Lớp học phần', link: '/mng/sections' },
    ]);
  });
});
