import { DatePipe } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { ChangeDetectionStrategy, Component, OnInit, computed, inject, signal } from '@angular/core';
import { FormBuilder, FormGroup, FormsModule, ReactiveFormsModule, Validators } from '@angular/forms';
import { createListManagerNoFilter } from '@builder/list-mng-no-filter.builder';
import { FACULTY_STATUS_DISPLAY } from '@constants/academic-display.constant';
import { SystemConstant } from '@constants/system.constant';
import {
  IFaculty,
  IFacultyRequest,
  IFacultyUpdateRequest,
} from '@models/faculty/faculty.model';
import { AuthService } from '@services/auth/auth.service';
import { buildReadError, isSafeMessage, toUserError } from '@services/common/api-error.util';
import { FacultyService } from '@services/faculty/faculty.service';
import { notBlankValidator } from '@validators/trimmed.validator';
import { ImportTemplateFormat } from '@services/common/import-file.util';
import { CsvImportModalComponent } from '@widget/csv-import-modal/csv-import-modal.component';
import { DisplayChipComponent } from '@widget/display-chip/display-chip.component';
import { EmptyStateComponent } from '@widget/empty-state/empty-state.component';
import { ErrorStateComponent } from '@widget/error-state/error-state.component';
import { PageHeaderComponent } from '@widget/page-header/page-header.component';
import { TablePaginateComponent } from '@widget/paginate/paginate.component';
import { SearchInputComponent } from '@widget/search-input/search-input.component';
import { NzButtonModule } from 'ng-zorro-antd/button';
import { NzModalModule, NzModalService } from 'ng-zorro-antd/modal';
import { NzTableModule } from 'ng-zorro-antd/table';
import { ToastrService } from 'ngx-toastr';
import { FacultyFormModalComponent } from '../faculty-form-modal/faculty-form-modal.component';

@Component({
  selector: 'app-list-faculties',
  templateUrl: './list-faculties.component.html',
  styleUrl: './list-faculties.component.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    FormsModule,
    ReactiveFormsModule,
    DatePipe,
    NzTableModule,
    NzButtonModule,
    NzModalModule,
    CsvImportModalComponent,
    DisplayChipComponent,
    EmptyStateComponent,
    ErrorStateComponent,
    PageHeaderComponent,
    SearchInputComponent,
    TablePaginateComponent,
    FacultyFormModalComponent,
  ],
})
export class ListFacultiesComponent implements OnInit {
  private readonly facultySvc = inject(FacultyService);
  private readonly authSvc = inject(AuthService);
  private readonly fb = inject(FormBuilder);
  private readonly alert = inject(ToastrService);
  private readonly nzModalSvc = inject(NzModalService);

  /** Quản lý danh sách phân trang (UI 1-indexed, backend 0-indexed) */
  readonly manager = createListManagerNoFilter<IFaculty>(
    (page: number, size: number) => this.facultySvc.getFaculties(page - 1, size),
  );
  protected readonly facultyStatusDisplay = FACULTY_STATUS_DISPLAY;
  protected readonly facultiesReadError = computed(() => buildReadError('Không tải được danh sách Khoa.', {
    kind: this.manager.loadError()?.kind ?? 'SERVER',
    retryable: true,
    correlationId: this.manager.loadError()?.correlationId ?? null,
  }));

  readonly isAdmin = signal(false);
  readonly isImportModalVisible = signal(false);
  readonly searchKeyword = signal('');

  readonly downloadFacultyTemplate = (format: ImportTemplateFormat) => this.facultySvc.downloadImportTemplate(format);
  readonly importFacultyCsv = (file: File) => this.facultySvc.importFaculties(file);
  readonly selectedSwitcherId = signal('');

  /** Lọc danh sách Khoa hiển thị theo từ khóa tìm kiếm */
  readonly displayFaculties = computed(() => {
    const list = this.manager.listData().data || [];
    const kw = this.searchKeyword().toLowerCase().trim();
    if (!kw) {
      return list;
    }
    return list.filter(f => {
      const codeMatch = f.code.toLowerCase().includes(kw);
      const nameMatch = f.name.toLowerCase().includes(kw);
      const descMatch = (f.description ?? '').toLowerCase().includes(kw);
      return codeMatch || nameMatch || descMatch;
    });
  });

  /** Trạng thái Modal Thêm/Sửa Khoa */
  readonly isModalVisible = signal(false);
  readonly isSubmitting = signal(false);
  readonly editingFacultyId = signal<string | null>(null);
  readonly formErrorMsg = signal('');

  facultyForm!: FormGroup;

  isFacultyActive(faculty: IFaculty): boolean {
    return Boolean(faculty.isActive ?? faculty.active);
  }

  ngOnInit(): void {
    const roles = this.authSvc.getRoles();
    this.isAdmin.set(roles.includes(SystemConstant.ROLE.ADMIN));

    this.initForm();
  }

  private initForm(): void {
    this.facultyForm = this.fb.group({
      code: ['', [Validators.required, Validators.pattern(/^\s*[A-Za-z0-9_-]{2,20}\s*$/)]],
      name: ['', [Validators.required, notBlankValidator, Validators.maxLength(200)]],
      description: ['', [Validators.maxLength(500)]],
    });
  }

  clearSearch(): void {
    this.searchKeyword.set('');
  }

  // ==========================================================================
  // 1. Tạo mới / Chỉnh sửa Khoa
  // ==========================================================================

  openCreateModal(): void {
    this.editingFacultyId.set(null);
    this.formErrorMsg.set('');
    this.facultyForm.reset({
      code: '',
      name: '',
      description: '',
    });
    this.facultyForm.get('code')?.enable();
    this.isModalVisible.set(true);
  }

  openEditModal(item: IFaculty): void {
    this.editingFacultyId.set(item.id);
    this.formErrorMsg.set('');
    this.facultyForm.reset({
      code: item.code,
      name: item.name,
      description: item.description ?? '',
    });
    this.facultyForm.get('code')?.disable();
    this.isModalVisible.set(true);
  }

  closeModal(): void {
    this.isModalVisible.set(false);
    this.formErrorMsg.set('');
  }

  submitFaculty(): void {
    if (this.facultyForm.invalid) {
      Object.values(this.facultyForm.controls).forEach(c => {
        c.markAsDirty();
        c.markAsTouched();
        c.updateValueAndValidity({ onlySelf: true });
      });
      return;
    }

    this.isSubmitting.set(true);
    this.formErrorMsg.set('');
    const raw = this.facultyForm.getRawValue() as { code: string; name: string; description?: string; };
    const trimmedDesc = raw.description?.trim();
    const editId = this.editingFacultyId();

    if (editId) {
      const updateDto: IFacultyUpdateRequest = {
        name: raw.name.trim(),
        ...(trimmedDesc ? { description: trimmedDesc } : { description: '' }),
      };
      this.facultySvc.updateFaculty(editId, updateDto).subscribe({
        next: () => {
          this.alert.success('Cập nhật thông tin Khoa thành công');
          this.isSubmitting.set(false);
          this.closeModal();
          this.manager.triggerReload();
        },
        error: (err: unknown) => {
          this.isSubmitting.set(false);
          const apiErr = this.extractError(err);
          const msg = apiErr.message || 'Cập nhật Khoa không thành công';
          this.formErrorMsg.set(msg);
          this.alert.error(msg);
        },
      });
    } else {
      const createDto: IFacultyRequest = {
        code: raw.code.trim().toUpperCase(),
        name: raw.name.trim(),
        ...(trimmedDesc ? { description: trimmedDesc } : {}),
      };
      this.facultySvc.createFaculty(createDto).subscribe({
        next: () => {
          this.alert.success('Thêm Khoa mới thành công');
          this.isSubmitting.set(false);
          this.closeModal();
          this.manager.triggerReload();
        },
        error: (err: unknown) => {
          this.isSubmitting.set(false);
          const apiErr = this.extractError(err);
          const msg = apiErr.message || 'Thêm Khoa không thành công';
          this.formErrorMsg.set(msg);
          this.alert.error(msg);
        },
      });
    }
  }

  // ==========================================================================
  // 2. Bật / Tắt trạng thái hoạt động Khoa & xử lý lỗi 422
  // ==========================================================================

  toggleFacultyStatus(faculty: IFaculty): void {
    const targetActive = !this.isFacultyActive(faculty);
    const isDeactivating = !targetActive;

    this.nzModalSvc.confirm({
      nzWidth: 440,
      nzTitle: isDeactivating
        ? `Vô hiệu hóa Khoa ${faculty.code}?`
        : `Kích hoạt lại Khoa ${faculty.code}?`,
      nzContent: isDeactivating
        ? `Bạn có chắc chắn muốn vô hiệu hóa "${faculty.name}"? Khoa đang có chương trình đào tạo hoạt động sẽ không thể vô hiệu hóa.`
        : `Kích hoạt lại "${faculty.name}" để cho phép quản lý và hiển thị trên cổng thông tin.`,
      nzCancelText: 'Hủy',
      nzOkText: isDeactivating ? 'Vô hiệu hóa' : 'Kích hoạt',
      nzOkDanger: isDeactivating,
      nzOnOk: () => this.applyStatusToggle(faculty),
    });
  }

  applyStatusToggle(faculty: IFaculty): void {
    const targetActive = !this.isFacultyActive(faculty);
    this.selectedSwitcherId.set(faculty.id);

    this.facultySvc.updateFacultyStatus(faculty.id, { isActive: targetActive }).subscribe({
      next: () => {
        this.selectedSwitcherId.set('');
        this.alert.success(
          targetActive ? 'Đã kích hoạt Khoa thành công.' : 'Đã vô hiệu hóa Khoa thành công.',
        );
        this.manager.triggerReload();
      },
      error: (err: unknown) => {
        this.selectedSwitcherId.set('');
        const api = this.extractError(err);
        if (
          api.status === 422 ||
          api.code === 'FACULTY_HAS_ACTIVE_PROGRAMS' ||
          api.code === 'FACULTY_LOCKED_BY_PROGRAM_VERSION'
        ) {
          const warningMsg =
            api.message ||
            'Khoa còn chương trình đào tạo đang hoạt động. Không thể tắt trạng thái hoạt động của Khoa.';
          this.nzModalSvc.warning({
            nzTitle: 'Không thể vô hiệu hóa Khoa',
            nzContent: warningMsg,
            nzOkText: 'Đã hiểu',
            nzWidth: 440,
          });
        } else {
          this.alert.error(api.message || 'Không thể thay đổi trạng thái Khoa.');
        }
        this.manager.triggerReload();
      },
    });
  }

  openImportModal(): void {
    this.isImportModalVisible.set(true);
  }

  onImportSuccess(): void {
    this.manager.triggerReload();
  }

  private extractError(err: unknown): { status: number; code: string; message: string; } {
    const userErr = toUserError(err);
    if (userErr.serverMessage || userErr.code) {
      const message = userErr.status >= 400 && userErr.status < 500
        ? (userErr.serverMessage ?? userErr.message)
        : userErr.message;
      return { status: userErr.status, code: userErr.code ?? '', message };
    }
    if (err instanceof HttpErrorResponse && err.status >= 400 && err.status < 500) {
      const body = (typeof err.error === 'object' && err.error !== null)
        ? (err.error as { code?: unknown; message?: unknown; })
        : {};
      return {
        status: err.status,
        code: typeof body.code === 'string' ? body.code : '',
        message: isSafeMessage(body.message) ? body.message.trim() : userErr.message,
      };
    }
    return { status: userErr.status, code: userErr.code ?? '', message: userErr.message };
  }
}
