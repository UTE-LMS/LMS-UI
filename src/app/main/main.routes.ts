import { Routes } from '@angular/router';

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
    ],
  },
];
