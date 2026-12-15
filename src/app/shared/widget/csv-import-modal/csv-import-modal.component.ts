import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  input,
  output,
  signal,
  ViewChild,
} from '@angular/core';
import { ICsvImportResultResponse } from '@models/common/response-data.model';
import { toUserError } from '@services/common/api-error.util';
import {
  formatFileSize,
  ImportTemplateFormat,
  saveBlobAs,
  templateFileNameFor,
  validateImportFile,
} from '@services/common/import-file.util';
import { AlertBannerComponent } from '@widget/alert-banner/alert-banner.component';
import { ImportErrorTableComponent } from '@widget/import-error-table/import-error-table.component';
import { ImportFilePickerComponent } from '@widget/import-file-picker/import-file-picker.component';
import { ImportFilePreviewComponent } from '@widget/import-file-preview/import-file-preview.component';
import { ImportGuideBannerComponent } from '@widget/import-guide-banner/import-guide-banner.component';
import { IImportSummaryItem, ImportResultSummaryComponent } from '@widget/import-result-summary/import-result-summary.component';
import { NzButtonModule } from 'ng-zorro-antd/button';
import { NzModalModule } from 'ng-zorro-antd/modal';
import { ToastrService } from 'ngx-toastr';
import { Observable } from 'rxjs';

@Component({
  selector: 'app-csv-import-modal',
  templateUrl: './csv-import-modal.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    NzModalModule,
    NzButtonModule,
    AlertBannerComponent,
    ImportErrorTableComponent,
    ImportFilePickerComponent,
    ImportFilePreviewComponent,
    ImportGuideBannerComponent,
    ImportResultSummaryComponent,
  ],
})
export class CsvImportModalComponent {
  private readonly alert = inject(ToastrService);

  @ViewChild('filePicker') filePickerRef?: ImportFilePickerComponent;

  readonly isVisible = input<boolean>(false);
  readonly nzTitle = input.required<string>();
  readonly guideTitle = input<string>('Quy cách tệp nhập (.csv hoặc .xlsx)');
  readonly guideText = input<string>('');
  readonly templateFileName = input.required<string>();
  readonly keyColumnLabel = input<string>('Mã');
  readonly entityLabel = input<string>('bản ghi');
  readonly requiredColumns = input<readonly string[]>([]);
  /** Tải tệp mẫu theo định dạng: caller phải truyền `format` xuống service (mặc định của service là CSV). */
  readonly downloadTemplateFn = input.required<(format: ImportTemplateFormat) => Observable<Blob>>();
  readonly importFileFn = input.required<(file: File) => Observable<ICsvImportResultResponse>>();

  readonly isVisibleChange = output<boolean>();
  readonly importSuccess = output<ICsvImportResultResponse>();

  readonly selectedFile = signal<File | null>(null);
  readonly isLoading = signal<boolean>(false);
  readonly importResult = signal<ICsvImportResultResponse | null>(null);
  readonly errorMessage = signal<string | null>(null);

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
    this.downloadTemplateFn()(format).subscribe({
      next: blob => saveBlobAs(blob, templateFileNameFor(this.templateFileName(), format)),
      error: err => {
        this.alert.error(toUserError(err).message);
      },
    });
  }

  submitImport(): void {
    const file = this.selectedFile();
    if (!file) {
      this.errorMessage.set('Vui lòng chọn tệp (.csv hoặc .xlsx) trước khi nhập dữ liệu.');
      return;
    }

    this.isLoading.set(true);
    this.errorMessage.set(null);

    this.importFileFn()(file).subscribe({
      next: res => {
        this.isLoading.set(false);
        this.importResult.set(res);
        if (res.successCount > 0) {
          this.alert.success(`Đã nhập thành công ${res.successCount}/${res.totalRows} ${this.entityLabel()}.`);
          this.importSuccess.emit(res);
        } else {
          this.alert.warning(`Không có ${this.entityLabel()} nào được nhập thành công.`);
        }
      },
      error: err => {
        this.isLoading.set(false);
        this.errorMessage.set(toUserError(err).message);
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
    this.filePickerRef?.resetNativeInput();
  }
}
