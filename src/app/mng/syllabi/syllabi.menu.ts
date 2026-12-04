import { SystemConstant } from '@constants/system.constant';
import { UrlConstant } from '@constants/url.constant';
import { ISiderMenu } from '@models/common/sider-menu.model';

export const syllabiMngMenu: ISiderMenu[] = [
  {
    roles: [
      SystemConstant.MNG_ROLE.ADMIN,
      SystemConstant.MNG_ROLE.DEAN,
      SystemConstant.MNG_ROLE.VICE_DEAN,
      SystemConstant.MNG_ROLE.LECTURER,
    ],
    icon: 'fa-solid fa-file-signature',
    title: 'Đề cương & CLO',
    routerLink: UrlConstant.ROUTE.MANAGEMENT.SYLLABI,
    listChild: [],
  },
];
