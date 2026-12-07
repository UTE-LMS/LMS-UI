import {
  ChangeDetectionStrategy,
  Component,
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
  formatFileSize,
  ImportTemplateFormat,
  saveBlobAs,
  templateFileNameFor,
  validateImportFile,
} from '@services/common/import-file.util';
import { SyllabusService } from '@services/course/syllabus.service';
import { NzButtonModule } from 'ng-zorro-antd/button';
import { NzModalModule } from 'ng-zorro-antd/modal';
import { ToastrService } from 'ngx-toastr';
import { ChapterImportPanelComponent } from '../chapter-import-panel/chapter-import-panel.component';

/**
 * Modal import danh sách chương đề cương từ tệp .csv / .xlsx (thay thế tạo tay 1 chương).
 */
@Component({
  selector: 'app-chapter-import-modal',
  templateUrl: './chapter-import-modal.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [NzModalModule, NzButtonModule, ChapterImportPanelComponent],
})
export class ChapterImportModalComponent {
  private readonly syllabusSvc = inject(SyllabusService);
  private readonly alert = inject(ToastrService);

  @ViewChild('chapterPanel') chapterPanelRef?: ChapterImportPanelComponent;

  readonly isVisible = input<boolean>(false);
  readonly syllabusId = input.required<string>();

  readonly isVisibleChange = output<boolean>();
  readonly imported = output<ISyllabusChapterImportResponse>();

  readonly selectedFile = signal<File | null>(null);
  readonly isLoading = signal<boolean>(false);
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

  onPanelFileSelected(file: File): void {
    this.importResult.set(null);
    this.errorMessage.set(null);
    this.fieldErrors.set([]);
    this.selectedFile.set(file);
  }

  onPanelValidationError(err: string | null): void {
    this.importResult.set(null);
    this.errorMessage.set(err);
    this.fieldErrors.set([]);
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
    this.fieldErrors.set([]);
    this.importResult.set(null);
    this.chapterPanelRef?.resetNativeInput();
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
    return formatFileSize(bytes);
  }

  private validateAndSetFile(file: File): void {
    this.importResult.set(null);
    this.errorMessage.set(null);
    this.fieldErrors.set([]);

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
    this.fieldErrors.set([]);
    this.chapterPanelRef?.resetNativeInput();
  }
}
