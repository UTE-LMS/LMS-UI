import { Injectable, signal } from '@angular/core';
import { IAssessment } from '@models/assessment/assessment.model';
import { IBreadCrumbItem } from '@widget/breadcrumb/breadcrumb.model';

/**
 * Xây dựng danh sách breadcrumb cha cho trang chi tiết bài đánh giá và các trang con
 * dựa trên ngữ cảnh lớp học phần hoặc đề cương đã tải.
 */
export function buildAssessmentBreadcrumbParents(
  assessment: Pick<IAssessment, 'id' | 'sectionId' | 'syllabusId'>,
  includeAssessmentDetail = false,
): IBreadCrumbItem[] {
  const parents: IBreadCrumbItem[] = [];

  if (assessment.sectionId) {
    parents.push(
      { title: 'Lớp học phần', link: '/mng/sections' },
      { title: 'Chi tiết lớp học phần', link: `/mng/sections/${assessment.sectionId}` },
      { title: 'Bài đánh giá của lớp', link: `/mng/assessments/sections/${assessment.sectionId}` },
    );
  } else if (assessment.syllabusId) {
    parents.push(
      { title: 'Đề cương & CLO', link: '/mng/syllabi' },
      { title: 'Chi tiết đề cương', link: `/mng/syllabi/${assessment.syllabusId}` },
      { title: 'Khung bài đánh giá', link: `/mng/assessments/syllabi/${assessment.syllabusId}` },
    );
  }

  if (includeAssessmentDetail && assessment.id) {
    parents.push({
      title: 'Chi tiết bài đánh giá',
      link: `/mng/assessments/${assessment.id}`,
    });
  }

  return parents;
}

@Injectable({ providedIn: 'root' })
export class BreadcrumbService {
  private readonly _dynamicParents = signal<readonly IBreadCrumbItem[] | null>(null);
  readonly dynamicParents = this._dynamicParents.asReadonly();

  setParents(parents: readonly IBreadCrumbItem[]): void {
    this._dynamicParents.set(parents);
  }

  clear(): void {
    this._dynamicParents.set(null);
  }
}
