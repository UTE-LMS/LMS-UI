import { SystemConstant } from '@constants/system.constant';
import { IFaculty } from '@models/faculty/faculty.model';
import { IUser, Role } from '@models/user/user.model';

export type FacultyLookupMap = ReadonlyMap<string, Pick<IFaculty, 'code' | 'name'>>;

/** Nhãn tiếng Việt của vai trò, tạo một lần từ danh sách hằng số dùng chung. */
export const ROLE_LABELS: Record<string, string> = Object.fromEntries(
  SystemConstant.ROLE_TITLE.map(item => [item.id, item.title.vi]),
);

export function roleLabel(role: string): string {
  return ROLE_LABELS[role] ?? role;
}

/** Tra cứu mã/tên Khoa từ trường phẳng hoặc qua `facultyId` trong bảng Khoa đã nạp. */
export function resolveUserFaculty(
  user: Pick<IUser, 'facultyId' | 'facultyCode' | 'facultyName'>,
  facultyMap?: FacultyLookupMap,
): { code?: string; name?: string; } | null {
  const matched = user.facultyId ? facultyMap?.get(user.facultyId) : undefined;
  const code = user.facultyCode ?? matched?.code ?? undefined;
  const name = user.facultyName ?? matched?.name ?? undefined;
  if (!code && !name) {
    return null;
  }
  return { code, name };
}

/** Định dạng nhãn Khoa phụ trách của người dùng, trả `null` khi chưa được gán Khoa. */
export function formatUserFacultyLabel(
  user: Pick<IUser, 'facultyId' | 'facultyCode' | 'facultyName'>,
  facultyMap?: FacultyLookupMap,
): string | null {
  const resolved = resolveUserFaculty(user, facultyMap);
  if (resolved?.code && resolved?.name) {
    return `${resolved.code} - ${resolved.name}`;
  }
  if (resolved?.name ?? resolved?.code) {
    return resolved?.name ?? resolved?.code ?? null;
  }
  return user.facultyId ? 'Đã gán Khoa' : null;
}

/** Kiểm tra vai trò bắt buộc phải có Khoa trực thuộc (DEAN, VICE_DEAN, LECTURER). */
export function isFacultyRequiredRole(role: string): boolean {
  return role === SystemConstant.ROLE.DEAN
    || role === SystemConstant.ROLE.VICE_DEAN
    || role === SystemConstant.ROLE.LECTURER;
}

/** Kiểm tra danh sách vai trò có yêu cầu bắt buộc chọn Khoa trực thuộc hay không. */
export function requiresFacultyForRoles(roles: readonly string[]): boolean {
  return roles.some(isFacultyRequiredRole);
}

/** Kiểm tra vai trò quản lý cấp Khoa (Trưởng khoa / Phó trưởng khoa). */
export function isFacultyManagerRole(role: string): boolean {
  return role === SystemConstant.ROLE.DEAN || role === SystemConstant.ROLE.VICE_DEAN;
}

/** Mô tả phạm vi quản lý/truy cập theo vai trò phẳng và Khoa phụ trách. */
export function describeRoleScope(
  role: Role,
  user: Pick<IUser, 'facultyId' | 'facultyCode' | 'facultyName'>,
  facultyMap?: FacultyLookupMap,
): string {
  switch (role) {
    case SystemConstant.ROLE.ADMIN:
      return 'Toàn hệ thống';
    case SystemConstant.ROLE.DEAN:
    case SystemConstant.ROLE.VICE_DEAN:
    case SystemConstant.ROLE.LECTURER:
      return formatUserFacultyLabel(user, facultyMap) ?? 'Chưa gán Khoa';
    default:
      return '-';
  }
}
