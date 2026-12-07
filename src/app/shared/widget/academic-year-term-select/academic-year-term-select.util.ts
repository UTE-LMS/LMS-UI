import { IAcademicYearGroup, ITerm } from '@models/course/term.model';

/** Suy luận năm học `YYYY-YYYY` từ mã học kỳ (vd: `2025-2026-HK1` -> `2025-2026`) khi thiếu trường `academicYear`. */
export function inferAcademicYearFromCode(code?: string | null): string {
  const match = /\b(\d{4}-\d{4})\b/.exec(code?.trim() ?? '');
  return match ? match[1] : 'Khác';
}

function termOrderValue(term: ITerm): number {
  if (typeof term.sortOrder === 'number') {
    return term.sortOrder;
  }
  if (typeof term.semester === 'number') {
    return term.semester;
  }
  const match = /HK(\d+)/i.exec(term.code ?? '');
  return match ? Number(match[1]) : Number.MAX_SAFE_INTEGER;
}

/** Gom danh sách học kỳ phẳng thành nhóm theo năm học (năm học giảm dần, bên trong xếp HK1 -> HK2 -> HK3). */
export function groupTermsByAcademicYear(terms: readonly ITerm[]): IAcademicYearGroup[] {
  const grouped = new Map<string, ITerm[]>();
  for (const term of terms) {
    const trimmedYear = term.academicYear?.trim();
    const year = trimmedYear && trimmedYear.length > 0 ? trimmedYear : inferAcademicYearFromCode(term.code);
    const list = grouped.get(year);
    if (list) {
      list.push(term);
    } else {
      grouped.set(year, [term]);
    }
  }
  return Array.from(grouped.entries())
    .sort(([a], [b]) => b.localeCompare(a))
    .map(([academicYear, list]) => ({
      academicYear,
      terms: [...list].sort((a, b) => {
        const diff = termOrderValue(a) - termOrderValue(b);
        return diff !== 0 ? diff : a.code.localeCompare(b.code);
      }),
    }));
}

/** Lọc nhóm năm học theo danh sách `allowedTermIds` (nếu có) và bỏ các năm học rỗng. */
export function filterAcademicYearGroups(
  groups: readonly IAcademicYearGroup[],
  allowedTermIds?: readonly string[] | null,
): IAcademicYearGroup[] {
  if (!allowedTermIds || allowedTermIds.length === 0) {
    return groups.filter(g => g.terms.length > 0);
  }
  const allowed = new Set(allowedTermIds);
  return groups
    .map(g => ({
      academicYear: g.academicYear,
      terms: g.terms.filter(t => allowed.has(t.id)),
    }))
    .filter(g => g.terms.length > 0);
}

/** Tìm năm học chứa `termId` trong các nhóm đã nạp. */
export function findAcademicYearByTermId(
  groups: readonly IAcademicYearGroup[],
  termId: string | null | undefined,
): string | null {
  if (!termId) {
    return null;
  }
  for (const group of groups) {
    if (group.terms.some(t => t.id === termId)) {
      return group.academicYear;
    }
  }
  return null;
}

/** Định dạng nhãn hiển thị học kỳ trong dropdown. */
export function formatSemesterOptionLabel(
  term: ITerm,
  showYear = false,
  disableNonOpen = false,
): string {
  const semPrefix = term.semester ? `HK${term.semester}` : '';
  const base = semPrefix && !term.code.includes(semPrefix)
    ? `${semPrefix} · ${term.code}`
    : term.code;
  const yearPart = showYear && term.academicYear && !base.includes(term.academicYear)
    ? ` (${term.academicYear})`
    : '';
  const statusPart = disableNonOpen && term.status !== 'OPEN' ? ' (không còn mở)' : '';
  return `${base}${yearPart}${statusPart}`;
}
