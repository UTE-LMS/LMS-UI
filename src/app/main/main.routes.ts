import { Routes } from '@angular/router';
import { SystemConstant } from '@constants/system.constant';
import { canActiveGuard } from '@guards/can-active.guard';

export const mainRoutes: Routes = [
  {
    path: '',
    loadComponent: () => import('@layouts/main/main-layout/main-layout.component').then(m => m.MainLayoutComponent),
    children: [
      {
        // Trang giới thiệu công khai, ai cũng xem được.
        path: '',
        pathMatch: 'full',
        loadComponent: () => import('./landing/landing.component').then(m => m.LandingComponent),
      },
      {
        // Tra cứu theo cấp: Khoa -> Chương trình đào tạo -> Phiên bản CTĐT -> Đề cương học phần
        path: 'catalog',
        loadChildren: () => import('./catalog/catalog.routes').then(m => m.catalogRoutes),
      },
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
