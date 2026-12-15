import { Routes } from '@angular/router';

export const reportsRoutes: Routes = [
  {
    path: '',
    loadComponent: () => import('./reports-page.component').then(m => m.ReportsPageComponent),
  },
  {
    path: ':id',
    data: { breadcrumb: 'Chi tiết báo cáo' },
    loadComponent: () => import('./reports-page.component').then(m => m.ReportsPageComponent),
  },
];
