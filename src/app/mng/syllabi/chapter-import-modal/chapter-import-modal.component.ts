import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  inject,
  input,
  output,
  signal,
  ViewChild,
} from '@angular/core';
import { IApiFieldError } from '@models/common/response-data.model';
import { ISyllabusChapterImportResponse } from '@models/course/syllabus.model';
import { toUserError } from '@services/common/api-error.util';
import {
  IMPORT_FILE_ACCEPT,
  ImportTemplateFormat,
  importFileNameError,
  saveBlobAs,
  templateFileNameFor,
} from '@services/common/import-file.util';
import { SyllabusService } from '@services/course/syllabus.service';
import { ImportFilePreviewComponent } from '@widget/import-file-preview/import-file-preview.component';
import { NzButtonModule } from 'ng-zorro-antd/button';
import { NzModalModule } from 'ng-zorro-antd/modal';
import { ToastrService } from 'ngx-toastr';

/**
 * Modal import danh sách chương đề cương từ tệp .csv / .xlsx (thay thế tạo tay 1 chương).
 */
@Component({
  selector: 'app-chapter-import-modal',
  templateUrl: './chapter-import-modal.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [NzModalModule, NzButtonModule, ImportFilePreviewComponent],
})
export class ChapterImportModalComponent {
  private readonly syllabusSvc = inject(SyllabusService);
  private readonly alert = inject(ToastrService);

  @ViewChild('fileInput') fileInputRef?: ElementRef<HTMLInputElement>;

  readonly isVisible = input<boolean>(false);
  readonly syllabusId = input.required<string>();

  readonly isVisibleChange = output<boolean>();
  readonly imported = output<ISyllabusChapterImportResponse>();

  protected readonly acceptTypes = IMPORT_FILE_ACCEPT;

  readonly selectedFile = signal<File | null>(null);
  readonly isLoading = signal<boolean>(false);
  readonly isDragging = signal<boolean>(false);
  readonly importResult = signal<ISyllabusChapterImportResponse | null>(null);
  readonly errorMessage = signal<string | null>(null);
  readonly fieldErrors = signal<IApiFieldError[]>([]);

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
    this.fieldErrors.set([]);
    this.importResult.set(null);
    if (this.fileInputRef?.nativeElement) {
      this.fileInputRef.nativeElement.value = '';
    }
  }

  downloadTemplate(format: ImportTemplateFormat = 'csv'): void {
    const sylId = this.syllabusId();
    if (!sylId) {
      return;
    }
    this.syllabusSvc.downloadChaptersImportTemplate(sylId, format).subscribe({
      next: blob => saveBlobAs(blob, templateFileNameFor('syllabus-chapters-template.csv', format)),
      error: err => {
        const userErr = toUserError(err);
        this.alert.error(userErr.message || 'Không thể tải tệp mẫu chương đề cương.');
      },
    });
  }

  submitImport(): void {
    const sylId = this.syllabusId();
    const file = this.selectedFile();
    if (!sylId) {
      this.errorMessage.set('Thiếu mã đề cương để import chương.');
      return;
    }
    if (!file) {
      this.errorMessage.set('Vui lòng chọn tệp (.csv hoặc .xlsx) trước khi import.');
      return;
    }

    this.isLoading.set(true);
    this.errorMessage.set(null);
    this.fieldErrors.set([]);

    this.syllabusSvc.importChapters(sylId, file).subscribe({
      next: res => {
        this.isLoading.set(false);
        this.importResult.set(res);
        this.alert.success(
          `Import chương thành công: ${res.importedCount} thêm mới, ${res.updatedCount} cập nhật (tổng ${res.totalRows} dòng).`,
        );
        this.imported.emit(res);
      },
      error: err => {
        this.isLoading.set(false);
        const userErr = toUserError(err);
        const msg = userErr.serverMessage ?? userErr.message;
        this.errorMessage.set(msg);
        this.fieldErrors.set(userErr.fieldErrors ?? []);
        this.alert.error(msg);
      },
    });
  }

  formatFileSize(bytes: number): string {
    if (bytes === 0) return '0 B';
    const k = 1024;
    const sizes = ['B', 'KB', 'MB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return `${parseFloat((bytes / Math.pow(k, i)).toFixed(1))} ${sizes[i]}`;
  }

  private validateAndSetFile(file: File): void {
    this.importResult.set(null);
    this.errorMessage.set(null);
    this.fieldErrors.set([]);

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
    this.fieldErrors.set([]);
    if (this.fileInputRef?.nativeElement) {
      this.fileInputRef.nativeElement.value = '';
    }
  }
}
