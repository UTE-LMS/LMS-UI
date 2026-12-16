import { Routes } from '@angular/router';
import { SystemConstant } from '@constants/system.constant';

export const sectionsRoutes: Routes = [
  {
    path: '',
    loadComponent: () => import('./list-sections/list-sections.component')
      .then(m => m.ListSectionsComponent),
    title: `Lớp học phần | ${SystemConstant.WEB_NAME}`,
  },
  {
    path: ':sectionId/roster-import',
    data: {
      breadcrumb: 'Nhập danh sách lớp',
      breadcrumbParents: [
        { title: 'Lớp học phần', link: '/mng/sections' },
        { title: 'Chi tiết lớp học phần', link: '/mng/sections/:sectionId' },
      ],
    },
    loadComponent: () => import('./roster-import/roster-import.component')
      .then(m => m.RosterImportComponent),
    title: `Nhập danh sách lớp | ${SystemConstant.WEB_NAME}`,
  },
  {
    path: ':sectionId/assessment-alignment',
    data: {
      breadcrumb: 'Kiểm tra đề thi - CĐR',
      breadcrumbParents: [
        { title: 'Lớp học phần', link: '/mng/sections' },
        { title: 'Chi tiết lớp học phần', link: '/mng/sections/:sectionId' },
      ],
    },
    loadComponent: () => import('./assessment-alignment/assessment-alignment.component')
      .then(m => m.AssessmentAlignmentComponent),
    title: `Kiểm tra đề thi - CĐR | ${SystemConstant.WEB_NAME}`,
  },
  {
    path: ':sectionId',
    data: { breadcrumb: 'Chi tiết lớp học phần' },
    loadComponent: () => import('./detail-section/detail-section.component')
      .then(m => m.DetailSectionComponent),
    title: `Chi tiết lớp học phần | ${SystemConstant.WEB_NAME}`,
  },
];
