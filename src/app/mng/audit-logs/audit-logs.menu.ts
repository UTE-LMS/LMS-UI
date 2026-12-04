import { SystemConstant } from '@constants/system.constant';
import { UrlConstant } from '@constants/url.constant';
import { ISiderMenu } from '@models/common/sider-menu.model';

/** AuditLogController cho ADMIN, DEAN, VICE_DEAN (theo Khoa). */
export const auditLogsMngMenu: ISiderMenu[] = [
  {
    roles: [
      SystemConstant.MNG_ROLE.ADMIN,
      SystemConstant.MNG_ROLE.DEAN,
      SystemConstant.MNG_ROLE.VICE_DEAN,
    ],
    icon: 'fa-solid fa-clock-rotate-left',
    title: 'Nhật ký thao tác',
    routerLink: UrlConstant.ROUTE.MANAGEMENT.AUDIT_LOGS,
    listChild: [],
  },
];
