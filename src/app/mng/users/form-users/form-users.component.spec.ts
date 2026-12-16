import { HttpErrorResponse } from '@angular/common/http';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { SystemConstant } from '@constants/system.constant';
import { ModalData } from '@models/common/modal-data.model';
import { IUser } from '@models/user/user.model';
import { FacultyService } from '@services/faculty/faculty.service';
import { UserService } from '@services/user/user.service';
import { ToastrService } from 'ngx-toastr';
import { Observable, of, Subject, throwError } from 'rxjs';
import { FormUsersComponent } from './form-users.component';

const apiError = (
  status: number,
  message: string,
  fieldErrors?: { field: string; message: string; }[],
  code = 'X',
): HttpErrorResponse => new HttpErrorResponse({
  status,
  error: { timestamp: 't', status, code, message, path: '/api/v1/users', fieldErrors },
});

const activeFaculty = { id: 'fac_fit_01', code: 'FIT', name: 'Khoa Công nghệ Thông tin', isActive: true };
const inactiveFaculty = { id: 'fac_old_02', code: 'OLD', name: 'Khoa Đã Ngưng', isActive: false };

const existingUser: IUser = {
  id: '671dcba5f123456789abcde1',
  username: 'gv.oop01',
  email: 'gv.oop01@example.test',
  fullName: 'Giảng viên thử nghiệm',
  status: 'ACTIVE',
  facultyId: 'fac_fit_01',
  facultyCode: 'FIT',
  facultyName: 'Khoa Công nghệ Thông tin',
  roles: ['LECTURER'],
  createdAt: '2026-10-27T05:00:00Z',
  updatedAt: '2026-10-27T05:00:00Z',
};

describe('FormUsersComponent (F01 US-02)', () => {
  let fixture: ComponentFixture<FormUsersComponent>;
  let component: FormUsersComponent;
  const userSvc = {
    create: vi.fn((): Observable<unknown> => of({})),
    update: vi.fn((): Observable<unknown> => of({})),
  };
  const facultySvc = {
    getFaculties: vi.fn(() => of({
      content: [activeFaculty, inactiveFaculty],
      page: 0,
      size: 100,
      totalElements: 2,
      totalPages: 1,
      last: true,
    })),
  };
  const alert = { success: vi.fn(), error: vi.fn(), warning: vi.fn() };
  let closed: boolean[];

  const setup = (mode: 'add' | 'edit', userOverride: IUser = existingUser): void => {
    TestBed.configureTestingModule({
      imports: [FormUsersComponent],
      providers: [
        { provide: UserService, useValue: userSvc },
        { provide: FacultyService, useValue: facultySvc },
        { provide: ToastrService, useValue: alert },
      ],
    });
    const modal = new ModalData<IUser>();
    if (mode === 'edit') {
      modal.action = SystemConstant.ACTION.EDIT;
      modal.data = userOverride;
    }
    fixture = TestBed.createComponent(FormUsersComponent);
    fixture.componentRef.setInput('modalData', modal);
    component = fixture.componentInstance;
    closed = [];
    component.closeModal.subscribe(value => closed.push(value));
    fixture.detectChanges();
  };

  const fillValidCreate = (): void => {
    component.form.patchValue({
      username: '  GV_TranThiB ',
      password: 'Password123!',
      email: ' TranThiB@Example.Test ',
      fullName: ' Trần Thị B ',
    });
  };

  beforeEach(() => {
    vi.clearAllMocks();
    userSvc.create.mockImplementation(() => of({}));
    userSvc.update.mockImplementation(() => of({}));
    facultySvc.getFaculties.mockImplementation(() => of({
      content: [activeFaculty, inactiveFaculty],
      page: 0,
      size: 100,
      totalElements: 2,
      totalPages: 1,
      last: true,
    }));
  });

  describe('thêm người dùng', () => {
    beforeEach(() => setup('add'));

    it('bắt đầu với đúng một dòng vai trò mặc định và không có UI chọn scope cũ', () => {
      expect(component.roleForms()).toHaveLength(1);
      expect(component.isEdit).toBe(false);
      expect((fixture.nativeElement as HTMLElement).querySelector('.scope-grid')).toBeNull();
    });

    it('form trống: không gọi API và đánh dấu lỗi', () => {
      component.onSubmit();
      expect(userSvc.create).not.toHaveBeenCalled();
      expect(component.form.controls.username.touched).toBe(true);
      expect(closed).toEqual([]);
    });

    it('mật khẩu 73 byte bị chặn ở client; 72 byte được qua', () => {
      fillValidCreate();
      component.form.controls.facultyId.setValue('fac_fit_01');
      component.form.controls.password.setValue('a'.repeat(73));
      component.onSubmit();
      expect(userSvc.create).not.toHaveBeenCalled();
      expect(component.form.controls.password.hasError('passwordTooLong')).toBe(true);

      component.form.controls.password.setValue('a'.repeat(72));
      component.onSubmit();
      expect(userSvc.create).toHaveBeenCalledTimes(1);
    });

    it('email sai định dạng bị chặn', () => {
      fillValidCreate();
      component.form.controls.email.setValue('khong-phai-email');
      component.onSubmit();
      expect(userSvc.create).not.toHaveBeenCalled();
      expect(component.form.controls.email.hasError('invalidEmail')).toBe(true);
    });

    it('US-02/AC-1: gửi username/email đã trim + lowercase và mảng roles phẳng', () => {
      fillValidCreate();
      component.roleForms()[0].patchValue({ role: 'ADMIN' });
      component.onSubmit();

      expect(userSvc.create).toHaveBeenCalledWith({
        username: 'gv_tranthib',
        email: 'tranthib@example.test',
        password: 'Password123!',
        fullName: 'Trần Thị B',
        roles: ['ADMIN'],
      });
      expect(closed).toEqual([true]);
      expect(alert.success).toHaveBeenCalledWith('Thêm mới thành công!');
    });

    it('loại bỏ vai trò trùng lặp khi gửi lên backend', () => {
      fillValidCreate();
      component.addRole();
      component.roleForms()[0].patchValue({ role: 'LECTURER' });
      component.roleForms()[1].patchValue({ role: 'LECTURER' });
      component.form.controls.facultyId.setValue('fac_fit_01');
      component.onSubmit();

      const payload = userSvc.create.mock.calls[0] as unknown as [{ roles: string[]; facultyId?: string; }];
      expect(payload[0].roles).toEqual(['LECTURER']);
      expect(payload[0].facultyId).toBe('fac_fit_01');
    });

    it('US-02/AC-1: không có vai trò nào thì bị chặn kèm thông báo', () => {
      fillValidCreate();
      component.removeRole(0);
      component.onSubmit();
      expect(userSvc.create).not.toHaveBeenCalled();
      expect(component.rolesErrorMsg()).toBe('Cần ít nhất một vai trò.');
    });

    it('có thể thêm và bỏ dòng vai trò', () => {
      component.addRole();
      expect(component.roleForms()).toHaveLength(2);
      component.removeRole(0);
      expect(component.roleForms()).toHaveLength(1);
    });

    it('US-02/AC-2: 409 trùng tên đăng nhập hiện thông điệp của backend và giữ nguyên dữ liệu đã nhập', () => {
      userSvc.create.mockImplementation(() => throwError(() => apiError(409, 'Tên đăng nhập đã tồn tại')));
      fillValidCreate();
      component.roleForms()[0].patchValue({ role: 'ADMIN' });
      component.onSubmit();

      expect(component.formErrorMsg()).toBe('Tên đăng nhập đã tồn tại');
      expect(closed).toEqual([]);
      expect(component.form.controls.fullName.value).toBe(' Trần Thị B ');
      expect(component.isSubmitting()).toBe(false);
    });

    it('400 có fieldErrors: gắn lỗi vào đúng ô và xóa khi người dùng sửa ô đó', () => {
      userSvc.create.mockImplementation(() => throwError(() => apiError(400, 'Dữ liệu yêu cầu không hợp lệ', [
        { field: 'email', message: 'Email đã được dùng ở nơi khác' },
        { field: 'roles[0]', message: 'Vai trò không hợp lệ' },
      ])));
      fillValidCreate();
      component.roleForms()[0].patchValue({ role: 'ADMIN' });
      component.onSubmit();

      expect(component.serverFieldErrors().email).toBe('Email đã được dùng ở nơi khác');
      expect(component.rolesErrorMsg()).toBe('Vai trò không hợp lệ');
      expect(component.formErrorMsg()).toBe('');

      component.form.controls.email.setValue('khac@example.test');
      expect(component.serverFieldErrors().email).toBeUndefined();
    });

    it('chống bấm đúp: bấm Lưu hai lần khi đang chờ chỉ tạo một lần', () => {
      const pending = new Subject<unknown>();
      userSvc.create.mockImplementation(() => pending);
      fillValidCreate();
      component.roleForms()[0].patchValue({ role: 'ADMIN' });
      component.onSubmit();
      component.onSubmit();
      expect(userSvc.create).toHaveBeenCalledTimes(1);
      expect(component.isSubmitting()).toBe(true);
      pending.next({});
      pending.complete();
      expect(component.isSubmitting()).toBe(false);
    });

    it('Hủy phát closeModal(false) và không gọi API', () => {
      component.onCancel();
      expect(closed).toEqual([false]);
      expect(userSvc.create).not.toHaveBeenCalled();
    });

    it('chỉ nạp Khoa đang hoạt động (isActive = true) và lọc bỏ Khoa ngưng hoạt động', () => {
      expect(facultySvc.getFaculties).toHaveBeenCalledWith(0, 100, undefined, true);
      expect(component.activeFaculties().map(f => f.id)).toEqual(['fac_fit_01']);
    });

    it('DEAN / VICE_DEAN / LECTURER bắt buộc chọn Khoa trực thuộc; bỏ trống bị chặn submit', () => {
      fillValidCreate();
      for (const role of ['DEAN', 'VICE_DEAN', 'LECTURER'] as const) {
        component.roleForms()[0].patchValue({ role });
        component.form.controls.facultyId.setValue(null);
        fixture.detectChanges();

        expect(component.requiresFaculty()).toBe(true);
        expect((fixture.nativeElement as HTMLElement).querySelector('#user-faculty')).not.toBeNull();

        component.onSubmit();
        expect(userSvc.create).not.toHaveBeenCalled();
        expect(component.form.controls.facultyId.hasError('required')).toBe(true);
      }

      component.roleForms()[0].patchValue({ role: 'DEAN' });
      component.form.controls.facultyId.setValue('fac_fit_01');
      fixture.detectChanges();
      component.onSubmit();

      expect(userSvc.create).toHaveBeenCalledWith({
        username: 'gv_tranthib',
        email: 'tranthib@example.test',
        password: 'Password123!',
        fullName: 'Trần Thị B',
        facultyId: 'fac_fit_01',
        roles: ['DEAN'],
      });
    });

    it('chỉ có vai trò ADMIN thì ẩn trường chọn Khoa và không gửi facultyId; thêm LECTURER thì bắt buộc lại', () => {
      fillValidCreate();
      component.roleForms()[0].patchValue({ role: 'ADMIN' });
      fixture.detectChanges();

      expect(component.requiresFaculty()).toBe(false);
      expect((fixture.nativeElement as HTMLElement).querySelector('#user-faculty')).toBeNull();

      component.addRole();
      component.roleForms()[1].patchValue({ role: 'LECTURER' });
      fixture.detectChanges();

      expect(component.requiresFaculty()).toBe(true);
      expect((fixture.nativeElement as HTMLElement).querySelector('#user-faculty')).not.toBeNull();

      component.onSubmit();
      expect(userSvc.create).not.toHaveBeenCalled();
    });

    it('hiển thị đúng lỗi backend FACULTY_REQUIRED, FACULTY_INACTIVE và 404', () => {
      fillValidCreate();
      component.form.controls.facultyId.setValue('fac_fit_01');

      userSvc.create.mockImplementationOnce(() => throwError(() => apiError(422, 'Vai trò yêu cầu Khoa trực thuộc', undefined, 'FACULTY_REQUIRED')));
      component.onSubmit();
      expect(component.serverFieldErrors().facultyId).toBe('Vai trò yêu cầu Khoa trực thuộc');
      expect(component.formErrorMsg()).toBe('Vai trò yêu cầu Khoa trực thuộc');

      userSvc.create.mockImplementationOnce(() => throwError(() => apiError(422, 'Khoa đã chọn không còn hoạt động', undefined, 'FACULTY_INACTIVE')));
      component.onSubmit();
      expect(component.serverFieldErrors().facultyId).toBe('Khoa đã chọn không còn hoạt động');
      expect(component.formErrorMsg()).toBe('Khoa đã chọn không còn hoạt động');

      userSvc.create.mockImplementationOnce(() => throwError(() => apiError(404, 'Không tìm thấy Khoa', undefined, 'FACULTY_NOT_FOUND')));
      component.onSubmit();
      expect(component.serverFieldErrors().facultyId).toBe('Không tìm thấy Khoa');
      expect(component.formErrorMsg()).toBe('Không tìm thấy Khoa');
    });
  });

  describe('sửa người dùng', () => {
    beforeEach(() => setup('edit'));

    it('đổ dữ liệu cũ vào form và khóa username + mật khẩu (bất biến)', () => {
      expect(component.isEdit).toBe(true);
      expect(component.form.controls.username.value).toBe('gv.oop01');
      expect(component.form.controls.username.disabled).toBe(true);
      expect(component.form.controls.password.disabled).toBe(true);
      expect(component.roleForms()).toHaveLength(1);
      expect(component.roleForms()[0].getRawValue().role).toBe('LECTURER');
    });

    it('mật khẩu bị khóa nên không đòi nhập khi sửa', () => {
      component.onSubmit();
      expect(userSvc.update).toHaveBeenCalledTimes(1);
    });

    it('gửi PUT gồm email, fullName, facultyId, roles (không có username/password)', () => {
      component.form.patchValue({ email: 'Moi@Example.Test', fullName: 'Tên mới' });
      component.onSubmit();

      expect(userSvc.update).toHaveBeenCalledTimes(1);
      const [body, id] = userSvc.update.mock.calls[0] as unknown as [Record<string, unknown>, string];
      expect(id).toBe(existingUser.id);
      expect(Object.keys(body).sort()).toEqual(['email', 'facultyId', 'fullName', 'roles']);
      expect(body['email']).toBe('moi@example.test');
      expect(body['facultyId']).toBe('fac_fit_01');
      expect(alert.success).toHaveBeenCalledWith('Cập nhật thành công!');
      expect(closed).toEqual([true]);
      expect(userSvc.create).not.toHaveBeenCalled();
    });

    it('US-02/AC-5: 422 tự gỡ vai trò ADMIN hiện thông điệp và giữ nguyên form', () => {
      userSvc.update.mockImplementation(() => throwError(() => apiError(422, 'Không thể tự gỡ vai trò quản trị viên của chính mình')));
      component.roleForms()[0].patchValue({ role: 'VICE_DEAN' });
      component.onSubmit();
      expect(component.formErrorMsg()).toBe('Không thể tự gỡ vai trò quản trị viên của chính mình');
      expect(component.roleForms()[0].getRawValue().role).toBe('VICE_DEAN');
      expect(closed).toEqual([]);
    });

    it('409 trùng email khi sửa hiện thông điệp của backend', () => {
      userSvc.update.mockImplementation(() => throwError(() => apiError(409, 'Email đã tồn tại')));
      component.onSubmit();
      expect(component.formErrorMsg()).toBe('Email đã tồn tại');
    });

    it('nạp sẵn facultyId khi sửa người dùng DEAN và gọi getFaculties với isActive=true', () => {
      TestBed.resetTestingModule();
      setup('edit', {
        ...existingUser,
        roles: ['DEAN'],
        facultyId: 'fac_fit_01',
      });
      expect(facultySvc.getFaculties).toHaveBeenCalledWith(0, 100, undefined, true);
      expect(component.form.controls.facultyId.value).toBe('fac_fit_01');
      expect((fixture.nativeElement as HTMLElement).textContent).toContain(
        'Khoa trực thuộc: FIT - Khoa Công nghệ Thông tin',
      );
    });
  });
});
