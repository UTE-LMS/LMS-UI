import { Routes } from '@angular/router';
import { SystemConstant } from '@constants/system.constant';
import { canActiveGuard } from '@guards/can-active.guard';

export const mainRoutes: Routes = [
  {
    // Trang giới thiệu, ai cũng xem được. Đứng ngoài MainLayout vì cần tràn toàn màn hình.
    path: '',
    pathMatch: 'full',
    loadComponent: () => import('./landing/landing.component').then(m => m.LandingComponent),
  },
  {
    path: '',
    loadComponent: () => import('@layouts/main/main-layout/main-layout.component').then(m => m.MainLayoutComponent),
    children: [
      {
        // Trang chọn CTĐT: chỉ cần đã đăng nhập, không giới hạn vai trò
        path: 'programs',
        canActivate: [canActiveGuard],
        loadComponent: () => import('./home/homepage/homepage.component').then(m => m.HomepageComponent),
        title: `Chương trình đào tạo | ${SystemConstant.WEB_NAME}`,
      },
    ],
  },
];
