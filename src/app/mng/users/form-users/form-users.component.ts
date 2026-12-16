import { ChangeDetectionStrategy, Component, computed, DestroyRef, inject, input, OnInit, output, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormControl, FormGroup, NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { SystemConstant } from '@constants/system.constant';
import { MakeForm } from '@models/common/make-form.model';
import { ModalData } from '@models/common/modal-data.model';
import { IUserError } from '@models/common/user-error.model';
import { IFaculty } from '@models/faculty/faculty.model';
import { IUser, IUserCreateDTO, IUserUpdateDTO, Role } from '@models/user/user.model';
import { toUserError } from '@services/common/api-error.util';
import { FormValidatorService } from '@services/common/form-validator.service';
import { FacultyService } from '@services/faculty/faculty.service';
import { UserService } from '@services/user/user.service';
import { passwordBytesValidator } from '@validators/password-bytes.validator';
import { notBlankValidator, trimmedEmailValidator, trimmedMinLength } from '@validators/trimmed.validator';
import { ActionDockComponent } from '@widget/action-dock/action-dock.component';
import { FieldErrorDisplayComponent } from '@widget/field-error-display/field-error-display.component';
import { NzButtonModule } from 'ng-zorro-antd/button';
import { NzGridModule } from 'ng-zorro-antd/grid';
import { NzInputModule } from 'ng-zorro-antd/input';
import { NzSelectModule } from 'ng-zorro-antd/select';
import { NzTableModule } from 'ng-zorro-antd/table';
import { ToastrService } from 'ngx-toastr';
import { catchError, EMPTY, exhaustMap, filter, finalize, of, Subject, tap } from 'rxjs';
import {
  describeRoleScope, formatUserFacultyLabel, isFacultyRequiredRole, requiresFacultyForRoles, ROLE_LABELS,
} from '../users.util';

type RoleRowForm = FormGroup<{ role: FormControl<Role>; }>;

/** Tên trường backend có thể trả trong fieldErrors → ô nhập tương ứng trên form. */
type ServerFieldKey = 'username' | 'email' | 'password' | 'fullName' | 'facultyId';

type UserFormControls = MakeForm<Omit<IUserCreateDTO, 'facultyId'>> & {
  facultyId: FormControl<string | null>;
};

@Component({
  selector: 'app-form-users',
  imports: [
    ReactiveFormsModule,
    NzInputModule,
    NzGridModule,
    NzButtonModule,
    NzSelectModule,
    NzTableModule,
    ActionDockComponent,
    FieldErrorDisplayComponent,
  ],
  templateUrl: './form-users.component.html',
  styleUrl: './form-users.component.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class FormUsersComponent implements OnInit {
  private readonly destroyRef = inject(DestroyRef);
  private readonly fb = inject(NonNullableFormBuilder);
  private readonly userSvc = inject(UserService);
  private readonly facultySvc = inject(FacultyService);
  protected readonly formValidSvc = inject(FormValidatorService);
  private readonly alert = inject(ToastrService);

  readonly modalData = input.required<ModalData<IUser>>();
  readonly closeModal = output<boolean>();

  form!: FormGroup<UserFormControls>;
  readonly activeFaculties = signal<IFaculty[]>([]);
  readonly isLoadingFaculties = signal(false);
  readonly requiresFaculty = signal(false);
  readonly selectedFacultyId = signal<string | null>(null);
  readonly selectedFacultyLabel = computed<string | null>(() => {
    const fid = this.selectedFacultyId();
    if (!fid) {
      return null;
    }
    const matched = this.activeFaculties().find(f => f.id === fid);
    if (matched) {
      return `${matched.code} - ${matched.name}`;
    }
    const data = this.modalData().data;
    if (data?.facultyId === fid) {
      return formatUserFacultyLabel(data);
    }
    return null;
  });

  protected readonly roleOptions = SystemConstant.ROLE_TITLE.map(item => ({ value: item.id, label: item.title.vi }));
  protected readonly adminRole: Role = SystemConstant.ROLE.ADMIN;
  protected readonly isFacultyRequiredRole = isFacultyRequiredRole;
  private readonly defaultRole: Role = SystemConstant.ROLE.LECTURER;
  protected readonly roleLabels = ROLE_LABELS;
  protected readonly describeRoleScope = describeRoleScope;

  /** Mỗi phần tử là một dòng chọn vai trò trong danh sách `roles`. */
  readonly roleForms = signal<RoleRowForm[]>([]);

  readonly isSubmitting = signal(false);
  /** Lỗi tổng của form, hiển thị ở thanh dưới (409/422/400 không gắn được vào ô nhập). */
  readonly formErrorMsg = signal('');
  /** Lỗi nghiệp vụ của danh sách vai trò (chưa có vai trò nào). */
  readonly rolesErrorMsg = signal('');
  /** Lỗi theo trường do backend trả (400 fieldErrors, 409 trùng). Xóa khi người dùng sửa lại ô đó. */
  readonly serverFieldErrors = signal<Partial<Record<ServerFieldKey, string>>>({});

  private readonly submit$ = new Subject<void>();

  constructor() {
    this.setupSubmitStream();
  }

  get isEdit(): boolean {
    return this.modalData().action === SystemConstant.ACTION.EDIT;
  }

  ngOnInit(): void {
    this.createForm();
    this.loadActiveFaculties();
  }

  private loadActiveFaculties(): void {
    this.isLoadingFaculties.set(true);
    this.facultySvc.getFaculties(0, 100, undefined, true).pipe(
      catchError(() => of(null)),
      finalize(() => this.isLoadingFaculties.set(false)),
      takeUntilDestroyed(this.destroyRef),
    ).subscribe(res => {
      const list = (res?.content ?? []).filter(f => Boolean(f.isActive ?? f.active));
      this.activeFaculties.set(list);
    });
  }

  createForm(): void {
    this.form = this.fb.group({
      username: ['', [Validators.required, notBlankValidator, trimmedMinLength(3)]],
      password: ['', [Validators.required, passwordBytesValidator]],
      email: ['', [Validators.required, notBlankValidator, trimmedEmailValidator]],
      fullName: ['', [Validators.required, notBlankValidator]],
      facultyId: new FormControl<string | null>(null),
      roles: [[] as Role[], [Validators.required]],
    });

    const modalData = this.modalData();
    if (modalData.action === SystemConstant.ACTION.EDIT && modalData.data) {
      this.form.patchValue({
        username: modalData.data.username,
        email: modalData.data.email,
        fullName: modalData.data.fullName,
        facultyId: modalData.data.facultyId ?? null,
      });
      this.selectedFacultyId.set(modalData.data.facultyId ?? null);
      // Username bất biến và không đổi mật khẩu qua form này (API-CONTRACT.md §5.3.4)
      this.form.controls.username.disable();
      this.form.controls.password.disable();
      const userRoles = modalData.data.roles ?? [];
      this.roleForms.set(
        userRoles.length ? userRoles.map(role => this.createRoleForm(role)) : [this.createRoleForm()],
      );
    } else {
      this.roleForms.set([this.createRoleForm()]);
    }

    this.syncFacultyValidation();

    // Sửa lại ô nào thì bỏ lỗi máy chủ cũ của ô đó
    for (const key of ['username', 'email', 'password', 'fullName'] as const) {
      this.form.controls[key].valueChanges
        .pipe(takeUntilDestroyed(this.destroyRef))
        .subscribe(() => this.clearServerError(key));
    }
    this.form.controls.facultyId.valueChanges
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe(value => {
        this.selectedFacultyId.set(value);
        this.clearServerError('facultyId');
      });
  }

  private createRoleForm(role?: Role): RoleRowForm {
    const row = this.fb.group({
      role: [role ?? this.defaultRole, [Validators.required]],
    });
    row.controls.role.valueChanges
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe(() => this.syncFacultyValidation());
    return row;
  }

  private syncFacultyValidation(): void {
    const roles = this.roleForms().map(row => row.getRawValue().role);
    const required = requiresFacultyForRoles(roles);
    this.requiresFaculty.set(required);
    const facultyCtrl = this.form.controls.facultyId;
    if (required) {
      facultyCtrl.setValidators([Validators.required]);
    } else {
      facultyCtrl.clearValidators();
      facultyCtrl.setValue(null, { emitEvent: false });
      this.selectedFacultyId.set(null);
      this.clearServerError('facultyId');
    }
    facultyCtrl.updateValueAndValidity({ emitEvent: false });
  }

  addRole(): void {
    this.roleForms.update(forms => [...forms, this.createRoleForm()]);
    this.syncFacultyValidation();
  }

  removeRole(index: number): void {
    this.roleForms.update(forms => forms.filter((_, current) => current !== index));
    this.syncFacultyValidation();
  }

  private clearServerError(key: ServerFieldKey): void {
    if (this.serverFieldErrors()[key]) {
      this.serverFieldErrors.update(errors => ({ ...errors, [key]: undefined }));
    }
  }

  onCancel(): void {
    this.closeModal.emit(false);
  }

  onSubmit(): void {
    this.submit$.next();
  }

  /** Đồng bộ các dòng vai trò vào control `roles`, rồi kiểm tra toàn bộ form. */
  private validateBeforeSubmit(): boolean {
    this.formErrorMsg.set('');
    this.rolesErrorMsg.set('');

    const rows = this.roleForms();
    const uniqueRoles = [...new Set(rows.map(row => row.getRawValue().role))];
    this.form.controls.roles.setValue(uniqueRoles);
    this.syncFacultyValidation();

    const rowsInvalid = rows.some(row => row.invalid);
    if (this.form.invalid || rowsInvalid) {
      this.formValidSvc.validateAllFormFields(this.form);
      rows.forEach(row => this.formValidSvc.validateAllFormFields(row));
      if (!rows.length) {
        this.rolesErrorMsg.set('Cần ít nhất một vai trò.');
      }
      return false;
    }
    return true;
  }

  private setupSubmitStream(): void {
    this.submit$.pipe(
      filter(() => this.validateBeforeSubmit()),
      exhaustMap(() => {
        this.isSubmitting.set(true);
        const modalData = this.modalData();
        const raw = this.form.getRawValue();
        const apiCall = (modalData.action === SystemConstant.ACTION.EDIT && modalData.data?.id)
          ? this.userSvc.update(this.buildUpdateDto(raw), modalData.data.id)
          : this.userSvc.create(this.buildCreateDto(raw));

        return apiCall.pipe(
          tap(() => {
            this.closeModal.emit(true);
            this.alert.success(modalData.action === SystemConstant.ACTION.EDIT ? 'Cập nhật thành công!' : 'Thêm mới thành công!');
          }),
          catchError((err: unknown) => {
            this.showServerError(toUserError(err));
            return EMPTY;
          }),
          finalize(() => this.isSubmitting.set(false)),
        );
      }),
      takeUntilDestroyed(this.destroyRef),
    ).subscribe();
  }

  private buildCreateDto(raw: IUserCreateDTO): IUserCreateDTO {
    const facultyId = this.requiresFaculty() ? (raw.facultyId?.trim() ?? undefined) : undefined;
    return {
      // Backend cũng trim + lowercase; làm sẵn để giá trị gửi đi đúng với giá trị người dùng thấy
      username: raw.username.trim().toLowerCase(),
      email: raw.email.trim().toLowerCase(),
      password: raw.password,
      fullName: raw.fullName.trim(),
      ...(facultyId ? { facultyId } : {}),
      roles: raw.roles,
    };
  }

  private buildUpdateDto(raw: IUserCreateDTO): IUserUpdateDTO {
    const facultyId = this.requiresFaculty() ? (raw.facultyId?.trim() ?? undefined) : undefined;
    return {
      email: raw.email.trim().toLowerCase(),
      fullName: raw.fullName.trim(),
      ...(facultyId ? { facultyId } : {}),
      roles: raw.roles,
    };
  }

  /**
   * Ánh xạ lỗi 400/404/409/422 vào form, giữ nguyên dữ liệu người dùng đã nhập (API-CONTRACT.md §3).
   * Lỗi 403, 5xx và mất mạng đã được HandlerErrorService báo bằng toast.
   */
  private showServerError(userErr: IUserError): void {
    if (userErr.status === 0 || userErr.status >= 500 || userErr.status === 403) {
      return;
    }
    const known: ServerFieldKey[] = ['username', 'email', 'password', 'fullName', 'facultyId'];
    const unmapped: string[] = [];
    const fieldErrors: Partial<Record<ServerFieldKey, string>> = {};
    for (const item of userErr.fieldErrors) {
      const key = known.find(name => name === item.field);
      if (key) {
        fieldErrors[key] = item.message;
      } else if (item.field === 'roles' || item.field.startsWith('roles[')) {
        this.rolesErrorMsg.set(item.message);
      } else {
        unmapped.push(item.message);
      }
    }
    if (!fieldErrors.facultyId) {
      if (userErr.code === 'FACULTY_REQUIRED') {
        fieldErrors.facultyId = userErr.serverMessage ?? 'Vui lòng chọn Khoa trực thuộc cho vai trò đã chọn.';
      } else if (userErr.code === 'FACULTY_INACTIVE') {
        fieldErrors.facultyId = userErr.serverMessage ?? 'Khoa đã chọn hiện không còn hoạt động.';
      } else if (userErr.status === 404 && userErr.code === 'FACULTY_NOT_FOUND') {
        fieldErrors.facultyId = userErr.serverMessage ?? 'Không tìm thấy Khoa đã chọn.';
      }
    }
    this.serverFieldErrors.set(fieldErrors);
    for (const key of known) {
      if (fieldErrors[key]) {
        this.form.controls[key].markAsTouched();
      }
    }
    if (unmapped.length || !userErr.fieldErrors.length) {
      // 404 không tìm thấy, 409 trùng username/email và 422 quy tắc nghiệp vụ: dùng thông điệp an toàn của backend
      const msg = unmapped.length
        ? unmapped.join(' ')
        : (userErr.serverMessage ?? userErr.message);
      this.formErrorMsg.set(msg);
    }
  }
}
