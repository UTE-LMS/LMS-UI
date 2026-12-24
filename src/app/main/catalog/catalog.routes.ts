import { Routes } from '@angular/router';
import { SystemConstant } from '@constants/system.constant';

export const catalogRoutes: Routes = [
  {
    path: '',
    redirectTo: 'faculties',
    pathMatch: 'full',
  },
  {
    path: 'faculties',
    loadComponent: () => import('./catalog-faculties/catalog-faculties.component')
      .then(m => m.CatalogFacultiesComponent),
    title: `Khoa đào tạo | ${SystemConstant.WEB_NAME}`,
  },
  {
    path: 'faculties/:facultyId/programs',
    loadComponent: () => import('./catalog-programs/catalog-programs.component')
      .then(m => m.CatalogProgramsComponent),
    title: `Chương trình đào tạo theo Khoa | ${SystemConstant.WEB_NAME}`,
  },
  {
    path: 'faculties/:facultyId/programs/:programId/versions',
    loadComponent: () => import('./catalog-program-versions/catalog-program-versions.component')
      .then(m => m.CatalogProgramVersionsComponent),
    title: `Phiên bản chương trình đào tạo | ${SystemConstant.WEB_NAME}`,
  },
  {
    path: 'faculties/:facultyId/programs/:programId/versions/:versionId/courses/:courseId/syllabi',
    loadComponent: () => import('./catalog-course-syllabi/catalog-course-syllabi.component')
      .then(m => m.CatalogCourseSyllabiComponent),
    title: `Đề cương học phần | ${SystemConstant.WEB_NAME}`,
  },
  {
    path: 'courses',
    loadComponent: () => import('./catalog-courses/catalog-courses.component')
      .then(m => m.CatalogCoursesComponent),
    title: `Danh mục học phần & Đề cương | ${SystemConstant.WEB_NAME}`,
  },
  {
    path: 'courses/:courseId/syllabi',
    loadComponent: () => import('./catalog-course-syllabi/catalog-course-syllabi.component')
      .then(m => m.CatalogCourseSyllabiComponent),
    title: `Đề cương học phần | ${SystemConstant.WEB_NAME}`,
  },
];
