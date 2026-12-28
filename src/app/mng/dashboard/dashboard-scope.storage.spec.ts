import { SystemConstant } from '@constants/system.constant';
import { beforeEach, describe, expect, it } from 'vitest';
import { clearDashboardScope, readDashboardScope, saveDashboardScope } from './dashboard-scope.storage';

describe('dashboard-scope.storage', () => {
  beforeEach(() => sessionStorage.clear());

  it('US-DASH-02/AC-5: lưu, đọc lại và xóa phạm vi đang xem', () => {
    const scope = { facultyId: 'f1', programId: 'p1', programVersionId: 'v1' };
    saveDashboardScope(scope);
    expect(readDashboardScope()).toEqual(scope);
    clearDashboardScope();
    expect(readDashboardScope()).toBeNull();
  });

  it.each(['{hỏng', 'null', '{}', '{"facultyId":"f1","programId":"p1"}'])('US-DASH-02/AC-5: dữ liệu không dùng được (%s) coi như chưa chọn', raw => {
    sessionStorage.setItem(SystemConstant.DASHBOARD_SCOPE, raw);
    expect(readDashboardScope()).toBeNull();
  });
});
