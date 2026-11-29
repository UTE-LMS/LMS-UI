import { PaginatedSelect } from '@builder/paginated-select.builder';
import { IPagedResults } from '@models/common/response-data.model';
import { ICourse, IProgramCourse } from '@models/course/course.model';
import { ISection } from '@models/course/section.model';
import { ITerm } from '@models/course/term.model';

/** Chuyển trang `IProgramCourse` sang trang `ICourse` để tái sử dụng trong dropdown học phần. */
export function mapProgramCoursesToCoursePage(res: IPagedResults<IProgramCourse>): IPagedResults<ICourse> {
  return {
    ...res,
    content: (res.content ?? []).map(pc => (
      pc.course ?? { id: pc.courseId, code: pc.courseId, name: '' }
    )),
  };
}

/** Định dạng nhãn hiển thị học phần (`mã · tên` hoặc chỉ `mã`). */
export function formatCourseOptionLabel(course: ICourse): string {
  const name = course.name?.trim();
  if (name) {
    return `${course.code} · ${name}`;
  }
  return course.code;
}

/** Định dạng nhãn lớp học phần kèm mã học phần và học kỳ nếu có. */
export function formatSectionOptionLabel(section: ISection): string {
  const parts = [
    section.code.trim(),
    section.courseCode?.trim(),
    section.termCode?.trim(),
  ].filter((v): v is string => Boolean(v));
  return parts.length > 0 ? parts.join(' · ') : section.code;
}

/** Làm mới dropdown khi bộ lọc cha thay đổi nhưng vẫn giữ lazy-load nếu chưa từng mở. */
export function invalidatePaginatedSelect<T>(select: PaginatedSelect<T>): void {
  if (select.initialized()) {
    select.reload(true);
  } else {
    select.reset();
  }
}

/** Lọc danh sách lớp học phần chỉ giữ các lớp do giảng viên trực tiếp phụ trách. */
export function filterLecturerSections(sections: readonly ISection[], userId: string): ISection[] {
  if (!userId) {
    return [];
  }
  return sections.filter(s => Array.isArray(s.lecturerIds) && s.lecturerIds.includes(userId));
}

/** Trích xuất danh sách học phần duy nhất từ danh sách lớp học phần và lọc theo từ khóa. */
export function extractCoursesFromSections(
  sections: readonly ISection[],
  search?: string,
): IPagedResults<ICourse> {
  const keyword = search?.trim().toLowerCase() ?? '';
  const courseMap = new Map<string, ICourse>();
  for (const sec of sections) {
    if (!sec.courseId || courseMap.has(sec.courseId)) {
      continue;
    }
    const rawCode = sec.courseCode?.trim();
    const code = rawCode && rawCode.length > 0 ? rawCode : sec.courseId;
    const rawName = sec.courseName?.trim();
    const name = rawName && rawName.length > 0 ? rawName : '';
    if (keyword && !code.toLowerCase().includes(keyword) && !name.toLowerCase().includes(keyword)) {
      continue;
    }
    courseMap.set(sec.courseId, { id: sec.courseId, code, name });
  }
  const content = Array.from(courseMap.values());
  return {
    content,
    page: 0,
    size: content.length,
    totalElements: content.length,
    totalPages: 1,
    last: true,
  };
}

/** Rút gọn danh sách học phần duy nhất từ các lớp học phần của giảng viên. */
export function mapSectionsToCoursePage(
  res: IPagedResults<ISection>,
  userId: string,
  search?: string,
): IPagedResults<ICourse> {
  return extractCoursesFromSections(filterLecturerSections(res.content ?? [], userId), search);
}

/** Trích xuất danh sách học kỳ duy nhất từ danh sách lớp học phần và lọc theo từ khóa. */
export function extractTermsFromSections(
  sections: readonly ISection[],
  search?: string,
): IPagedResults<ITerm> {
  const keyword = search?.trim().toLowerCase() ?? '';
  const termMap = new Map<string, ITerm>();
  for (const sec of sections) {
    if (!sec.termId || termMap.has(sec.termId)) {
      continue;
    }
    const rawCode = sec.termCode?.trim();
    const code = rawCode && rawCode.length > 0 ? rawCode : sec.termId;
    if (keyword && !code.toLowerCase().includes(keyword)) {
      continue;
    }
    termMap.set(sec.termId, { id: sec.termId, code, status: 'OPEN' });
  }
  const content = Array.from(termMap.values());
  return {
    content,
    page: 0,
    size: content.length,
    totalElements: content.length,
    totalPages: 1,
    last: true,
  };
}
