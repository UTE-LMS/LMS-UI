import { Routes } from '@angular/router';
import { SystemConstant } from '@constants/system.constant';
import { canDeactivate } from '@guards/deactivate.guard';

export const assessmentsRoutes: Routes = [
  {
    path: 'sections/:sectionId',
    data: {
      breadcrumb: 'Bài đánh giá của lớp',
      breadcrumbParents: [{ title: 'Lớp học phần', link: '/mng/sections' }],
    },
    loadComponent: () => import('./list-assessments/list-assessments.component')
      .then(m => m.ListAssessmentsComponent),
    title: `Bài đánh giá của lớp | ${SystemConstant.WEB_NAME}`,
  },
  {
    path: 'syllabi/:syllabusId',
    data: {
      breadcrumb: 'Khung bài đánh giá',
      breadcrumbParents: [{ title: 'Đề cương & CLO', link: '/mng/syllabi' }],
    },
    loadComponent: () => import('./list-assessments/list-assessments.component')
      .then(m => m.ListAssessmentsComponent),
    title: `Khung bài đánh giá | ${SystemConstant.WEB_NAME}`,
  },
  {
    path: ':id/review',
    data: { breadcrumb: 'Độ phủ ma trận' },
    loadComponent: () => import('./review-assessment/review-assessment.component')
      .then(m => m.ReviewAssessmentComponent),
    title: `Xem độ phủ ma trận | ${SystemConstant.WEB_NAME}`,
  },
  {
    path: ':id/score-import',
    data: { breadcrumb: 'Nhập điểm CSV' },
    loadComponent: () => import('./score-import/score-import.component')
      .then(m => m.ScoreImportComponent),
    title: `Nhập điểm thi theo lô | ${SystemConstant.WEB_NAME}`,
  },
  {
    path: ':id/import-batches',
    data: { breadcrumb: 'Lịch sử nhập điểm' },
    loadComponent: () => import('./import-batches/import-batches.component')
      .then(m => m.ImportBatchesComponent),
    title: `Lịch sử nhập điểm | ${SystemConstant.WEB_NAME}`,
  },
  {
    path: ':id/scores',
    data: { breadcrumb: 'Bảng điểm sinh viên' },
    loadComponent: () => import('./assessment-scores/assessment-scores.component')
      .then(m => m.AssessmentScoresComponent),
    title: `Bảng điểm sinh viên | ${SystemConstant.WEB_NAME}`,
  },
  {
    path: ':id',
    data: { breadcrumb: 'Chi tiết bài đánh giá' },
    loadComponent: () => import('./detail-assessment/detail-assessment.component')
      .then(m => m.DetailAssessmentComponent),
    canDeactivate: [canDeactivate],
    title: `Chi tiết bài đánh giá | ${SystemConstant.WEB_NAME}`,
  },
];
