import { ChangeDetectionStrategy, Component } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { AuthService } from '@services/auth/auth.service';
import { BreadcrumbService, buildAssessmentBreadcrumbParents } from '@services/common/breadcrumb.service';
import { ToastrService } from 'ngx-toastr';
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
      isAuthenticated: () => true,
      clearExpiredSession: () => false,
      getSessionRemainingMs: () => null,
      isLoggedIn: () => true,
      logout: () => of(undefined),
    };

    await TestBed.configureTestingModule({
      imports: [ManagementLayoutComponent],
      providers: [
        { provide: AuthService, useValue: authMock },
        { provide: ToastrService, useValue: { warning: vi.fn() } },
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
                    path: ':sectionId/roster-import',
                    component: DummyPageComponent,
                    data: {
                      breadcrumb: 'Nhập danh sách lớp',
                      breadcrumbParents: [
                        { title: 'Lớp học phần', link: '/mng/sections' },
                        { title: 'Chi tiết lớp học phần', link: '/mng/sections/:sectionId' },
                      ],
                    },
                  },
                  {
                    path: ':sectionId',
                    component: DummyPageComponent,
                    data: { breadcrumb: 'Chi tiết lớp học phần' },
                  },
                ],
              },
              {
                path: 'assessments',
                data: { breadcrumb: 'Bài đánh giá' },
                children: [
                  {
                    path: 'sections/:sectionId',
                    component: DummyPageComponent,
                    data: {
                      breadcrumb: 'Bài đánh giá của lớp',
                      breadcrumbParents: [
                        { title: 'Lớp học phần', link: '/mng/sections' },
                        { title: 'Chi tiết lớp học phần', link: '/mng/sections/:sectionId' },
                      ],
                    },
                  },
                  {
                    path: ':id/scores',
                    component: DummyPageComponent,
                    data: {
                      breadcrumb: 'Bảng điểm sinh viên',
                      breadcrumbParents: [
                        { title: 'Lớp học phần', link: '/mng/sections' },
                        { title: 'Chi tiết bài đánh giá', link: '/mng/assessments/:id' },
                      ],
                    },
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

  it('should interpolate :sectionId and :id in parameterized breadcrumbParents', async () => {
    await router.navigateByUrl('/mng/sections/sec-1/roster-import');
    fixture.detectChanges();

    const comp = fixture.componentInstance;
    expect(comp.breadcrumb()?.heading).toBe('Nhập danh sách lớp');
    expect(comp.breadcrumb()?.listBreadcrumb).toEqual([
      { title: 'Tổng quan', link: '/mng/dashboard' },
      { title: 'Lớp học phần', link: '/mng/sections' },
      { title: 'Chi tiết lớp học phần', link: '/mng/sections/sec-1' },
    ]);

    await router.navigateByUrl('/mng/assessments/sections/sec-2');
    fixture.detectChanges();
    expect(comp.breadcrumb()?.listBreadcrumb).toEqual([
      { title: 'Tổng quan', link: '/mng/dashboard' },
      { title: 'Lớp học phần', link: '/mng/sections' },
      { title: 'Chi tiết lớp học phần', link: '/mng/sections/sec-2' },
    ]);

    await router.navigateByUrl('/mng/assessments/ass-1/scores');
    fixture.detectChanges();
    expect(comp.breadcrumb()?.listBreadcrumb).toEqual([
      { title: 'Tổng quan', link: '/mng/dashboard' },
      { title: 'Lớp học phần', link: '/mng/sections' },
      { title: 'Chi tiết bài đánh giá', link: '/mng/assessments/ass-1' },
    ]);
  });

  it('should apply BreadcrumbService dynamic parents for section/syllabus assessments and clear on navigation', async () => {
    const breadcrumbSvc = TestBed.inject(BreadcrumbService);
    const comp = fixture.componentInstance;

    await router.navigateByUrl('/mng/assessments/ass-1/scores');
    breadcrumbSvc.setParents(buildAssessmentBreadcrumbParents({
      id: 'ass-1',
      sectionId: 'sec-9',
      syllabusId: 'syl-1',
    }, true));
    fixture.detectChanges();

    expect(comp.breadcrumb()?.listBreadcrumb).toEqual([
      { title: 'Tổng quan', link: '/mng/dashboard' },
      { title: 'Lớp học phần', link: '/mng/sections' },
      { title: 'Chi tiết lớp học phần', link: '/mng/sections/sec-9' },
      { title: 'Bài đánh giá của lớp', link: '/mng/assessments/sections/sec-9' },
      { title: 'Chi tiết bài đánh giá', link: '/mng/assessments/ass-1' },
    ]);

    breadcrumbSvc.setParents(buildAssessmentBreadcrumbParents({
      id: 'ass-2',
      sectionId: null,
      syllabusId: 'syl-5',
    }, true));
    fixture.detectChanges();

    expect(comp.breadcrumb()?.listBreadcrumb).toEqual([
      { title: 'Tổng quan', link: '/mng/dashboard' },
      { title: 'Đề cương & CLO', link: '/mng/syllabi' },
      { title: 'Chi tiết đề cương', link: '/mng/syllabi/syl-5' },
      { title: 'Khung bài đánh giá', link: '/mng/assessments/syllabi/syl-5' },
      { title: 'Chi tiết bài đánh giá', link: '/mng/assessments/ass-2' },
    ]);

    await router.navigateByUrl('/mng/users');
    fixture.detectChanges();
    expect(breadcrumbSvc.dynamicParents()).toBeNull();
    expect(comp.breadcrumb()?.listBreadcrumb).toEqual([
      { title: 'Tổng quan', link: '/mng/dashboard' },
    ]);
  });
});
