import { SystemConstant } from '@constants/system.constant';
import { UrlConstant } from '@constants/url.constant';
import { ISiderMenu } from '@models/common/sider-menu.model';

// ADMIN xem/sửa toàn hệ thống; DEAN/VICE_DEAN theo Khoa; LECTURER chỉ đọc theo lớp phụ trách.
export const studentsMngMenu: ISiderMenu[] = [
  {
    roles: Object.values(SystemConstant.MNG_ROLE),
    icon: 'fa-solid fa-user-graduate',
    title: 'Sinh viên',
    routerLink: UrlConstant.ROUTE.MANAGEMENT.STUDENTS,
    listChild: [],
  },
];
