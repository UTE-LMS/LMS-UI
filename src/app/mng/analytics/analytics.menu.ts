import { SystemConstant } from '@constants/system.constant';
import { UrlConstant } from '@constants/url.constant';
import { ISiderMenu } from '@models/common/sider-menu.model';

/** Cùng tập vai trò với @PreAuthorize của AnalyticsController (ADMIN, DEAN, VICE_DEAN, LECTURER). */
export const analyticsMngMenu: ISiderMenu[] = [
  {
    roles: [
      SystemConstant.MNG_ROLE.ADMIN,
      SystemConstant.MNG_ROLE.DEAN,
      SystemConstant.MNG_ROLE.VICE_DEAN,
      SystemConstant.MNG_ROLE.LECTURER,
    ],
    icon: 'fa-solid fa-chart-column',
    title: 'Phân tích đa chiều',
    routerLink: UrlConstant.ROUTE.MANAGEMENT.ANALYTICS,
    listChild: [],
  },
];
