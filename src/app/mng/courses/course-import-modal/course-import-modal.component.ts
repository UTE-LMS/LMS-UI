import {
  ChangeDetectionStrategy,
  Component,
  computed,
  effect,
  ElementRef,
  inject,
  input,
  output,
  signal,
  ViewChild,
} from '@angular/core';
import { FormsModule } from '@angular/forms';
import { SystemConstant } from '@constants/system.constant';
import { ICourseImportResultResponse } from '@models/course/course.model';
import { IFaculty } from '@models/faculty/faculty.model';
import { AuthService } from '@services/auth/auth.service';
import { toApiError } from '@services/common/api-error.util';
import { CourseService } from '@services/course/course.service';
import { FacultyService } from '@services/faculty/faculty.service';
import { NzButtonModule } from 'ng-zorro-antd/button';
import { NzModalModule } from 'ng-zorro-antd/modal';
import { NzSelectModule } from 'ng-zorro-antd/select';
import { NzTableModule } from 'ng-zorro-antd/table';
import { ToastrService } from 'ngx-toastr';
import { ImportTemplateFormat, importFileNameError, saveBlobAs, templateFileNameFor } from '@services/common/import-file.util';
import { ImportFilePreviewComponent } from '@widget/import-file-preview/import-file-preview.component';

/**
 * Modal nạp danh mục học phần hàng loạt từ tệp CSV (F03 US-09/AC-4, ADR 0017 - ADMIN, DEAN, VICE_DEAN).
 */
@Component({
  selector: 'app-course-import-modal',
  templateUrl: './course-import-modal.component.html',
  styleUrl: './course-import-modal.component.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [FormsModule, NzModalModule, NzButtonModule, NzSelectModule, NzTableModule, ImportFilePreviewComponent],
})
export class CourseImportModalComponent {
  private readonly courseSvc = inject(CourseService);
  private readonly facultySvc = inject(FacultyService, { optional: true });
  private readonly authSvc = inject(AuthService, { optional: true });
  private readonly alert = inject(ToastrService);

  @ViewChild('fileInput') fileInputRef?: ElementRef<HTMLInputElement>;

  readonly isVisible = input<boolean>(false);
  readonly isVisibleChange = output<boolean>();
  readonly importSuccess = output<void>();

  readonly selectedFile = signal<File | null>(null);
  readonly isLoading = signal<boolean>(false);
  readonly isDragging = signal<boolean>(false);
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

  onDragOver(event: DragEvent): void {
    event.preventDefault();
    event.stopPropagation();
    if (!this.isLoading()) {
      this.isDragging.set(true);
    }
  }

  onDragLeave(event: DragEvent): void {
    event.preventDefault();
    event.stopPropagation();
    this.isDragging.set(false);
  }

  onDrop(event: DragEvent): void {
    event.preventDefault();
    event.stopPropagation();
    this.isDragging.set(false);
    if (this.isLoading()) {
      return;
    }

    const files = event.dataTransfer?.files;
    if (files && files.length > 0) {
      this.validateAndSetFile(files[0]);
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
    if (this.fileInputRef?.nativeElement) {
      this.fileInputRef.nativeElement.value = '';
    }
  }

  downloadTemplate(format: ImportTemplateFormat = 'csv'): void {
    this.courseSvc.downloadCoursesImportTemplate(format).subscribe({
      next: (blob) => saveBlobAs(blob, templateFileNameFor('courses-template.csv', format)),
      error: (err) => {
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
      next: (res) => {
        this.isLoading.set(false);
        this.importResult.set(res);

        if (res.successCount > 0) {
          this.alert.success(`Đã nạp thành công ${res.successCount}/${res.totalRows} học phần!`);
          this.importSuccess.emit();
        } else {
          this.alert.warning('Không có học phần nào được thêm mới.');
        }
      },
      error: (err) => {
        this.isLoading.set(false);
        const apiErr = toApiError(err);
        this.errorMessage.set(apiErr?.message ?? 'Đã xảy ra lỗi trong quá trình nạp tệp.');
        this.alert.error(this.errorMessage()!);
      },
    });
  }

  formatFileSize(bytes: number): string {
    if (bytes === 0) return '0 B';
    const k = 1024;
    const sizes = ['B', 'KB', 'MB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(1)) + ' ' + sizes[i];
  }

  private validateAndSetFile(file: File): void {
    this.importResult.set(null);
    this.errorMessage.set(null);

    const nameError = importFileNameError(file.name);
    if (nameError) {
      this.errorMessage.set(nameError);
      this.selectedFile.set(null);
      return;
    }

    if (file.size === 0) {
      this.errorMessage.set('Tệp đã chọn rỗng, không có dữ liệu.');
      this.selectedFile.set(null);
      return;
    }

    // Tối đa 10MB
    if (file.size > 10 * 1024 * 1024) {
      this.errorMessage.set('Kích thước tệp vượt quá giới hạn cho phép (10MB).');
      this.selectedFile.set(null);
      return;
    }

    this.selectedFile.set(file);
  }

  private resetState(): void {
    this.selectedFile.set(null);
    this.isLoading.set(false);
    this.isDragging.set(false);
    this.importResult.set(null);
    this.errorMessage.set(null);
    this.selectedFacultyId.set(null);
    if (this.fileInputRef?.nativeElement) {
      this.fileInputRef.nativeElement.value = '';
    }
  }
}
