import { SystemConstant } from '@constants/system.constant';

/** Phạm vi đang xem ở Tổng quan. Chỉ giữ ID; tên và quyền luôn đối chiếu lại với API khi khôi phục. */
export interface IDashboardScope {
  readonly facultyId: string;
  readonly programId: string;
  readonly programVersionId: string;
}

/** Đọc phạm vi đã nhớ trong tab hiện tại; dữ liệu hỏng hoặc thiếu trường thì coi như chưa chọn. */
export function readDashboardScope(): IDashboardScope | null {
  const raw = sessionStorage.getItem(SystemConstant.DASHBOARD_SCOPE);
  if (!raw) {
    return null;
  }
  try {
    const { facultyId, programId, programVersionId } = (JSON.parse(raw) ?? {}) as Partial<IDashboardScope>;
    return facultyId && programId && programVersionId ? { facultyId, programId, programVersionId } : null;
  } catch {
    return null;
  }
}

export function saveDashboardScope(scope: IDashboardScope): void {
  sessionStorage.setItem(SystemConstant.DASHBOARD_SCOPE, JSON.stringify(scope));
}

export function clearDashboardScope(): void {
  sessionStorage.removeItem(SystemConstant.DASHBOARD_SCOPE);
}
