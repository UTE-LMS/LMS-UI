import { Routes } from '@angular/router';
import { SystemConstant } from '@constants/system.constant';
import { canActiveGuard } from '@guards/can-active.guard';

// Vai trò được vào khu quản lý. Chỉ để ẩn/hiện giao diện; backend vẫn kiểm tra quyền mỗi request.
const ALL_MNG_ROLES = Object.values(SystemConstant.MNG_ROLE);

export const mngRoutes: Routes = [
  {
    path: '',
    // Khung quản lý chỉ cần đã đăng nhập; quyền từng trang đặt ở route con
    canActivate: [canActiveGuard],
    loadComponent: () => import('@layouts/mng/management-layout/management-layout.component')
      .then(m => m.ManagementLayoutComponent),
    children: [
      {
        path: '',
        redirectTo: 'dashboard',
        pathMatch: 'full',
      },
      {
        path: 'dashboard',
        canActivate: [canActiveGuard],
        data: { listRoles: ALL_MNG_ROLES, rolesRelation: 'OR', breadcrumb: 'Tổng quan' },
        loadComponent: () => import('./dashboard/dashboard.component').then(m => m.DashboardComponent),
      },
      {
        path: 'users',
        canActivate: [canActiveGuard],
        data: { listRoles: [SystemConstant.MNG_ROLE.ADMIN], rolesRelation: 'OR', breadcrumb: 'Người dùng' },
        loadChildren: () => import('./users/users.routes').then(m => m.usersRoutes),
      },
      {
        path: 'students',
        canActivate: [canActiveGuard],
        data: { listRoles: ALL_MNG_ROLES, rolesRelation: 'OR', breadcrumb: 'Sinh viên' },
        loadChildren: () => import('./students/students.routes').then(m => m.studentsRoutes),
        title: `Quản lý Sinh viên | ${SystemConstant.WEB_NAME}`,
      },
      {
        path: 'faculties',
        canActivate: [canActiveGuard],
        data: { listRoles: ALL_MNG_ROLES, rolesRelation: 'OR', breadcrumb: 'Khoa' },
        loadChildren: () => import('./faculties/faculties.routes').then(m => m.facultiesRoutes),
        title: `Quản lý Khoa | ${SystemConstant.WEB_NAME}`,
      },
      {
        path: 'programs',
        canActivate: [canActiveGuard],
        data: {
          listRoles: [
            SystemConstant.MNG_ROLE.ADMIN,
            SystemConstant.MNG_ROLE.DEAN,
            SystemConstant.MNG_ROLE.VICE_DEAN,
          ],
          rolesRelation: 'OR',
          breadcrumb: 'Chương trình đào tạo',
        },
        loadChildren: () => import('./programs/programs.routes').then(m => m.programsRoutes),
      },
      {
        path: 'curriculum',
        canActivate: [canActiveGuard],
        data: {
          listRoles: ALL_MNG_ROLES,
          rolesRelation: 'OR',
          breadcrumb: 'Khung CTĐT',
        },
        loadChildren: () => import('./curriculum/curriculum.routes').then(m => m.curriculumRoutes),
      },
      {
        path: 'courses',
        canActivate: [canActiveGuard],
        data: {
          listRoles: ALL_MNG_ROLES,
          rolesRelation: 'OR',
          breadcrumb: 'Học phần & Học kỳ',
        },
        loadChildren: () => import('./courses/courses.routes').then(m => m.coursesRoutes),
        title: `Danh mục Học phần & Học kỳ | ${SystemConstant.WEB_NAME}`,
      },
      {
        path: 'syllabi',
        canActivate: [canActiveGuard],
        data: {
          listRoles: ALL_MNG_ROLES,
          rolesRelation: 'OR',
          breadcrumb: 'Đề cương & CLO',
        },
        loadChildren: () => import('./syllabi/syllabi.routes').then(m => m.syllabiRoutes),
        title: `Đề cương & Chuẩn đầu ra Học phần (CLO) | ${SystemConstant.WEB_NAME}`,
      },
      {
        path: 'sections',
        canActivate: [canActiveGuard],
        data: {
          listRoles: ALL_MNG_ROLES,
          rolesRelation: 'OR',
          breadcrumb: 'Lớp học phần',
        },
        loadChildren: () => import('./sections/sections.routes').then(m => m.sectionsRoutes),
        title: `Lớp học phần | ${SystemConstant.WEB_NAME}`,
      },
      {
        path: 'assessments',
        canActivate: [canActiveGuard],
        data: {
          listRoles: ALL_MNG_ROLES,
          rolesRelation: 'OR',
          breadcrumb: 'Bài đánh giá',
        },
        loadChildren: () => import('./assessments/assessments.routes').then(m => m.assessmentsRoutes),
        title: `Bài đánh giá | ${SystemConstant.WEB_NAME}`,
      },
      {
        path: 'calculations',
        canActivate: [canActiveGuard],
        data: {
          listRoles: ALL_MNG_ROLES,
          rolesRelation: 'OR',
          breadcrumb: 'Đo lường chuẩn đầu ra',
        },
        loadChildren: () => import('./calculations/calculations.routes').then(m => m.calculationsRoutes),
        title: `Đo lường chuẩn đầu ra | ${SystemConstant.WEB_NAME}`,
      },
      {
        path: 'reports',
        canActivate: [canActiveGuard],
        data: {
          listRoles: ALL_MNG_ROLES,
          rolesRelation: 'OR',
          breadcrumb: 'Báo cáo & Truy vết',
        },
        loadChildren: () => import('./reports/reports.routes').then(m => m.reportsRoutes),
        title: `Báo cáo & Truy vết | ${SystemConstant.WEB_NAME}`,
      },
      {
        path: 'analytics',
        canActivate: [canActiveGuard],
        data: {
          listRoles: ALL_MNG_ROLES,
          rolesRelation: 'OR',
          breadcrumb: 'Phân tích đa chiều',
        },
        loadChildren: () => import('./analytics/analytics.routes').then(m => m.analyticsRoutes),
        title: `Phân tích đa chiều | ${SystemConstant.WEB_NAME}`,
      },
      {
        path: 'notifications',
        canActivate: [canActiveGuard],
        data: { listRoles: [SystemConstant.MNG_ROLE.ADMIN, SystemConstant.MNG_ROLE.DEAN, SystemConstant.MNG_ROLE.VICE_DEAN], breadcrumb: 'Thông báo' },
        loadComponent: () => import('./notifications/notifications.component').then(m => m.NotificationsComponent),
      },
      {
        path: 'audit-logs',
        canActivate: [canActiveGuard],
        data: {
          listRoles: [
            SystemConstant.MNG_ROLE.ADMIN,
            SystemConstant.MNG_ROLE.DEAN,
            SystemConstant.MNG_ROLE.VICE_DEAN,
          ],
          rolesRelation: 'OR',
          breadcrumb: 'Nhật ký thao tác',
        },
        loadChildren: () => import('./audit-logs/audit-logs.routes').then(m => m.auditLogsRoutes),
        title: `Nhật ký thao tác | ${SystemConstant.WEB_NAME}`,
      },
      {
        // Mọi vai trò đã đăng nhập đều xem được hồ sơ của chính mình
        path: 'profile',
        data: { breadcrumb: 'Tài khoản của tôi' },
        loadComponent: () => import('./profile/profile-page.component').then(m => m.ProfilePageComponent),
        title: `Tài khoản của tôi | ${SystemConstant.WEB_NAME}`,
      },
      {
        // Không đặt listRoles: ai đã đăng nhập cũng xem được trang giải thích này
        path: 'forbidden',
        data: { breadcrumb: 'Không có quyền' },
        loadComponent: () => import('./forbidden/forbidden.component').then(m => m.ForbiddenComponent),
        title: `Không có quyền | ${SystemConstant.WEB_NAME}`,
      },
    ],
  },
];
