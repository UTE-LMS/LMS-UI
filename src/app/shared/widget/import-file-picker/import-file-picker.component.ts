import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  input,
  model,
  output,
  signal,
  ViewChild,
} from '@angular/core';
import {
  formatFileSize,
  IMPORT_FILE_ACCEPT,
  IMPORT_MAX_BYTES,
  ImportTemplateFormat,
  validateImportFile,
  validateImportFileForFormat,
} from '@services/common/import-file.util';

/**
 * Ô chọn tệp import dùng chung với hai kiểu hiển thị (`dropzone` hoặc `compact` gọn trong form), cả hai đều hỗ trợ kéo-thả tệp.
 * Tự kiểm tra định dạng `.csv` / `.xlsx`, tệp rỗng và giới hạn dung lượng, kèm nút gỡ bỏ tệp.
 */
@Component({
  selector: 'app-import-file-picker',
  templateUrl: './import-file-picker.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ImportFilePickerComponent {
  @ViewChild('fileInput') fileInputRef?: ElementRef<HTMLInputElement>;

  readonly file = model<File | null>(null);
  readonly variant = input<'dropzone' | 'compact'>('dropzone');
  readonly inputId = input<string>('importFileInput');
  readonly label = input<string | null>(null);
  readonly required = input<boolean>(false);
  readonly disabled = input<boolean>(false);
  readonly accept = input<string>(IMPORT_FILE_ACCEPT);
  readonly hint = input<string>('Hỗ trợ định dạng .csv (UTF-8) hoặc .xlsx, dung lượng tối đa 10MB');
  readonly compactEmptyText = input<string>('Kéo thả tệp vào đây hoặc chọn tệp');
  readonly maxBytes = input<number>(IMPORT_MAX_BYTES);
  readonly validateClient = input<boolean>(true);
  readonly expectedFormat = input<ImportTemplateFormat | null>(null);

  readonly fileSelected = output<File>();
  readonly fileCleared = output<void>();
  readonly validationError = output<string | null>();

  protected readonly isDragging = signal<boolean>(false);
  protected readonly formatFileSize = formatFileSize;

  onDragOver(event: DragEvent): void {
    event.preventDefault();
    event.stopPropagation();
    if (!this.disabled()) {
      if (event.dataTransfer) {
        event.dataTransfer.dropEffect = 'copy';
      }
      this.isDragging.set(true);
    }
  }

  onDragLeave(event: DragEvent): void {
    event.preventDefault();
    event.stopPropagation();
    const currentTarget = event.currentTarget as HTMLElement | null;
    const relatedTarget = event.relatedTarget as Node | null;
    if (currentTarget && relatedTarget && currentTarget.contains(relatedTarget)) {
      return;
    }
    this.isDragging.set(false);
  }

  onDrop(event: DragEvent): void {
    event.preventDefault();
    event.stopPropagation();
    this.isDragging.set(false);
    if (this.disabled()) {
      return;
    }
    const files = event.dataTransfer?.files;
    if (files && files.length > 0) {
      this.pickFile(files[0]);
    }
  }

  onFileChange(event: Event): void {
    const inputEl = event.target as HTMLInputElement | null;
    const picked = inputEl?.files?.[0] ?? null;
    if (picked) {
      this.pickFile(picked);
    }
  }

  clear(): void {
    this.file.set(null);
    this.validationError.emit(null);
    this.fileCleared.emit();
    this.resetNativeInput();
  }

  resetNativeInput(): void {
    if (this.fileInputRef?.nativeElement) {
      this.fileInputRef.nativeElement.value = '';
    }
  }

  openPicker(): void {
    this.fileInputRef?.nativeElement.click();
  }

  private pickFile(picked: File): void {
    if (this.validateClient()) {
      const expected = this.expectedFormat();
      const err = expected
        ? validateImportFileForFormat(picked, expected, this.maxBytes())
        : validateImportFile(picked, this.maxBytes());
      if (err) {
        this.file.set(null);
        this.validationError.emit(err);
        this.resetNativeInput();
        return;
      }
    }
    this.validationError.emit(null);
    this.file.set(picked);
    this.fileSelected.emit(picked);
  }
}
