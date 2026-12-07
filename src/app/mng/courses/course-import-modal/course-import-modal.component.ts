import {
  ChangeDetectionStrategy,
  Component,
  computed,
  effect,
  inject,
  input,
  output,
  signal,
  ViewChild,
} from '@angular/core';
import { FormsModule } from '@angular/forms';
import { SystemConstant } from '@constants/system.constant';
import { ICsvImportRowError } from '@models/common/response-data.model';
import { ICourseImportResultResponse } from '@models/course/course.model';
import { IFaculty } from '@models/faculty/faculty.model';
import { AuthService } from '@services/auth/auth.service';
import { toApiError } from '@services/common/api-error.util';
import {
  formatFileSize,
  ImportTemplateFormat,
  saveBlobAs,
  templateFileNameFor,
  validateImportFile,
} from '@services/common/import-file.util';
import { CourseService } from '@services/course/course.service';
import { FacultyService } from '@services/faculty/faculty.service';
import { AlertBannerComponent } from '@widget/alert-banner/alert-banner.component';
import { ImportErrorTableComponent } from '@widget/import-error-table/import-error-table.component';
import { ImportFilePickerComponent } from '@widget/import-file-picker/import-file-picker.component';
import { ImportFilePreviewComponent } from '@widget/import-file-preview/import-file-preview.component';
import { ImportGuideBannerComponent } from '@widget/import-guide-banner/import-guide-banner.component';
import { IImportSummaryItem, ImportResultSummaryComponent } from '@widget/import-result-summary/import-result-summary.component';
import { NzButtonModule } from 'ng-zorro-antd/button';
import { NzModalModule } from 'ng-zorro-antd/modal';
import { NzSelectModule } from 'ng-zorro-antd/select';
import { ToastrService } from 'ngx-toastr';

/**
 * Modal nạp danh mục học phần hàng loạt từ tệp CSV (F03 US-09/AC-4, ADR 0017 - ADMIN, DEAN, VICE_DEAN).
 */
@Component({
  selector: 'app-course-import-modal',
  templateUrl: './course-import-modal.component.html',
  styleUrl: './course-import-modal.component.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    FormsModule,
    NzModalModule,
    NzButtonModule,
    NzSelectModule,
    AlertBannerComponent,
    ImportErrorTableComponent,
    ImportFilePickerComponent,
    ImportFilePreviewComponent,
    ImportGuideBannerComponent,
    ImportResultSummaryComponent,
  ],
})
export class CourseImportModalComponent {
  private readonly courseSvc = inject(CourseService);
  private readonly facultySvc = inject(FacultyService, { optional: true });
  private readonly authSvc = inject(AuthService, { optional: true });
  private readonly alert = inject(ToastrService);

  @ViewChild('filePicker') filePickerRef?: ImportFilePickerComponent;

  readonly isVisible = input<boolean>(false);
  readonly isVisibleChange = output<boolean>();
  readonly importSuccess = output<void>();

  readonly selectedFile = signal<File | null>(null);
  readonly isLoading = signal<boolean>(false);
  readonly importResult = signal<ICourseImportResultResponse | null>(null);
  readonly errorMessage = signal<string | null>(null);
  readonly activeFaculties = signal<IFaculty[]>([]);
  readonly selectedFacultyId = signal<string | null>(null);

  readonly isAdmin = computed(() => this.authSvc?.getRoles().includes(SystemConstant.ROLE.ADMIN) ?? false);
  readonly isFacultyManagerOnly = computed(() => {
    const roles = this.authSvc?.getRoles() ?? [];
    return (
      roles.includes(SystemConstant.ROLE.DEAN)
      || roles.includes(SystemConstant.ROLE.VICE_DEAN)
    ) && !this.isAdmin();
  });

  protected readonly summaryItems = computed<IImportSummaryItem[]>(() => {
    const res = this.importResult();
    if (!res) {
      return [];
    }
    return [
      { label: 'Tổng số dòng', value: res.totalRows, tone: 'neutral' },
      { label: 'Thành công', value: res.successCount, tone: 'success' },
      { label: 'Dòng bị lỗi', value: res.failureCount, tone: res.failureCount > 0 ? 'danger' : 'neutral' },
    ];
  });

  protected readonly mappedErrors = computed<ICsvImportRowError[]>(() => (
    (this.importResult()?.errors ?? []).map(err => ({
      row: err.row,
      key: err.code ?? '',
      message: err.message,
    }))
  ));

  constructor() {
    effect(() => {
      if (this.isVisible() && this.isAdmin() && this.facultySvc) {
        this.facultySvc.getFaculties(0, 100, undefined, true).subscribe({
          next: res => {
            this.activeFaculties.set((res.content ?? []).filter(f => f.isActive));
          },
          error: () => {
            this.activeFaculties.set([]);
          },
        });
      }
    });
  }

  handleCancel(): void {
    if (this.isLoading()) {
      return;
    }
    this.resetState();
    this.isVisibleChange.emit(false);
  }

  onVisibleChange(visible: boolean): void {
    if (!visible) {
      this.handleCancel();
    }
  }

  onPickerFileSelected(file: File): void {
    this.importResult.set(null);
    this.errorMessage.set(null);
    this.selectedFile.set(file);
  }

  onPickerValidationError(err: string | null): void {
    this.importResult.set(null);
    this.errorMessage.set(err);
    if (err) {
      this.selectedFile.set(null);
    }
  }

  onFileSelected(event: Event): void {
    const inputEl = event.target as HTMLInputElement;
    if (inputEl.files && inputEl.files.length > 0) {
      this.validateAndSetFile(inputEl.files[0]);
    }
  }

  removeSelectedFile(): void {
    this.selectedFile.set(null);
    this.errorMessage.set(null);
    this.importResult.set(null);
    this.filePickerRef?.resetNativeInput();
  }

  downloadTemplate(format: ImportTemplateFormat = 'csv'): void {
    this.courseSvc.downloadCoursesImportTemplate(format).subscribe({
      next: blob => saveBlobAs(blob, templateFileNameFor('courses-template.csv', format)),
      error: err => {
        const apiErr = toApiError(err);
        this.alert.error(apiErr?.message ?? 'Không thể tải tệp mẫu');
      },
    });
  }

  submitImport(): void {
    const file = this.selectedFile();
    if (!file) {
      this.errorMessage.set('Vui lòng chọn tệp (.csv hoặc .xlsx) trước khi nạp dữ liệu.');
      return;
    }

    this.isLoading.set(true);
    this.errorMessage.set(null);

    const facultyId = this.isAdmin() ? (this.selectedFacultyId() ?? undefined) : undefined;
    const import$ = facultyId
      ? this.courseSvc.importCourses(file, facultyId)
      : this.courseSvc.importCourses(file);

    import$.subscribe({
      next: res => {
        this.isLoading.set(false);
        this.importResult.set(res);

        if (res.successCount > 0) {
          this.alert.success(`Đã nạp thành công ${res.successCount}/${res.totalRows} học phần!`);
          this.importSuccess.emit();
        } else {
          this.alert.warning('Không có học phần nào được thêm mới.');
        }
      },
      error: err => {
        this.isLoading.set(false);
        const apiErr = toApiError(err);
        this.errorMessage.set(apiErr?.message ?? 'Đã xảy ra lỗi trong quá trình nạp tệp.');
        this.alert.error(this.errorMessage()!);
      },
    });
  }

  formatFileSize(bytes: number): string {
    return formatFileSize(bytes);
  }

  private validateAndSetFile(file: File): void {
    this.importResult.set(null);
    this.errorMessage.set(null);
    const err = validateImportFile(file);
    if (err) {
      this.errorMessage.set(err);
      this.selectedFile.set(null);
      return;
    }
    this.selectedFile.set(file);
  }

  private resetState(): void {
    this.selectedFile.set(null);
    this.isLoading.set(false);
    this.importResult.set(null);
    this.errorMessage.set(null);
    this.selectedFacultyId.set(null);
    this.filePickerRef?.resetNativeInput();
  }
}
