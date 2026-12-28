export class SystemConstant {
  public static REVISON = '260703.1';
  public static WEB_NAME = 'HCM-UTE LOMS';

  public static CURRENT_INFO = 'CURRENT_INFO';
  public static CURRENT_INFO_DATA = 'CURRENT_INFO_DATA';
  public static CURRENT_INFO_SKEY = 'CURRENT_INFO_SKEY';
  // Phạm vi đang xem ở Tổng quan, lưu trong sessionStorage (chỉ ID).
  public static DASHBOARD_SCOPE = 'DASHBOARD_SCOPE';

  public static WEBVIEW_UA = ['Instagram', 'FBAV', 'FBAN', 'Zalo'];

  public static ACTION = {
    ADD: 'ADD',
    EDIT: 'EDIT',
    DELETE: 'DELETE',
    VIEW: 'VIEW',
  };

  // 4 vai trò cốt lõi của backend (ADR 0017). Không thêm tiền tố ROLE_.
  public static ROLE = {
    ADMIN: 'ADMIN',
    DEAN: 'DEAN',
    VICE_DEAN: 'VICE_DEAN',
    LECTURER: 'LECTURER',
  } as const;

  // Vai trò được vào khu quản lý (/mng).
  public static MNG_ROLE = {
    ADMIN: SystemConstant.ROLE.ADMIN,
    DEAN: SystemConstant.ROLE.DEAN,
    VICE_DEAN: SystemConstant.ROLE.VICE_DEAN,
    LECTURER: SystemConstant.ROLE.LECTURER,
  } as const;

  public static ROLE_TITLE = [
    { id: SystemConstant.ROLE.ADMIN, title: { vi: 'Quản trị viên', en: 'Administrator' } },
    { id: SystemConstant.ROLE.DEAN, title: { vi: 'Trưởng khoa', en: 'Dean' } },
    { id: SystemConstant.ROLE.VICE_DEAN, title: { vi: 'Phó trưởng khoa', en: 'Vice dean' } },
    { id: SystemConstant.ROLE.LECTURER, title: { vi: 'Giảng viên', en: 'Lecturer' } },
  ];

  // Khớp rule 03 của backend: ObjectId là chuỗi 24 ký tự hex (API-CONTRACT.md §1.3).
  public static OBJECT_ID_REGEX = /^[0-9a-fA-F]{24}$/;
}
