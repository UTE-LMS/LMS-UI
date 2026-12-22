import { HttpErrorResponse } from '@angular/common/http';
import {
  ChangeDetectionStrategy,
  Component,
  computed,
  effect,
  inject,
  input,
  output,
  signal,
  untracked,
} from '@angular/core';
import { IClo, ICloPiLinkImportResponse } from '@models/course/clo.model';
import { toUserError } from '@services/common/api-error.util';
import {
  ImportTemplateFormat,
  saveBlobAs,
  templateFileNameFor,
  validateImportFile,
} from '@services/common/import-file.util';
import { CloService } from '@services/course/clo.service';
import { AlertBannerComponent } from '@widget/alert-banner/alert-banner.component';
import { ImportFilePickerComponent } from '@widget/import-file-picker/import-file-picker.component';
import { ImportFilePreviewComponent } from '@widget/import-file-preview/import-file-preview.component';
import { ImportGuideBannerComponent } from '@widget/import-guide-banner/import-guide-banner.component';
import { ImportWarningsBoxComponent } from '@widget/import-warnings-box/import-warnings-box.component';
import { NzButtonModule } from 'ng-zorro-antd/button';
import { NzModalModule } from 'ng-zorro-antd/modal';
import { NzTableModule } from 'ng-zorro-antd/table';
import { ToastrService } from 'ngx-toastr';

/**
 * Modal 2 bước import liên kết CLO-PI liên khoa theo Phiên bản CTĐT (ADR 0017).
 * Chỉ đặt tại Tab "Ma trận CLO-PI" trong Chi tiết Phiên bản CTĐT.
 */
@Component({
  selector: 'app-clo-pi-links-import-modal',
  templateUrl: './clo-pi-links-import-modal.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    NzModalModule,
    NzButtonModule,
    NzTableModule,
    AlertBannerComponent,
    ImportFilePickerComponent,
    ImportFilePreviewComponent,
    ImportGuideBannerComponent,
    ImportWarningsBoxComponent,
  ],
})
export class CloPiLinksImportModalComponent {
  private readonly cloSvc = inject(CloService);
  private readonly alert = inject(ToastrService, { optional: true });

  readonly visible = input<boolean>(false);
  readonly syllabusId = input<string>('');
  readonly programVersionId = input<string>('');
  readonly syllabusLabel = input<string>('');
  readonly programVersionLabel = input<string>('');
  readonly clos = input<readonly IClo[]>([]);

  readonly closed = output<void>();
  readonly imported = output<ICloPiLinkImportResponse>();

  readonly step = signal<1 | 2>(1);
  readonly selectedFile = signal<File | null>(null);
  readonly isPreviewLoading = signal(false);
  readonly isImporting = signal(false);
  readonly errorMessage = signal<string | null>(null);
  readonly previewResult = signal<ICloPiLinkImportResponse | null>(null);

  readonly cloCodeMap = computed<ReadonlyMap<string, string>>(
    () => new Map(this.clos().map(c => [c.id, c.code])),
  );

  constructor() {
    effect(() => {
      if (this.visible()) {
        untracked(() => this.resetState());
      }
    });
  }

  resolveCloCode(cloId: string): string {
    return this.cloCodeMap().get(cloId) ?? cloId;
  }

  handleCancel(): void {
    if (this.isPreviewLoading() || this.isImporting()) {
      return;
    }
    this.resetState();
    this.closed.emit();
  }

  onVisibleChange(nextVisible: boolean): void {
    if (!nextVisible && this.visible()) {
      this.handleCancel();
    }
  }

  downloadTemplate(format: ImportTemplateFormat = 'csv'): void {
    const sylId = this.syllabusId();
    const programVersionId = this.programVersionId();
    if (!sylId || !programVersionId) {
      this.errorMessage.set('Thiếu đề cương hoặc phiên bản CTĐT để tải tệp mẫu.');
      return;
    }
    this.errorMessage.set(null);
    this.cloSvc.downloadCloPiLinksImportTemplate(sylId, programVersionId, format).subscribe({
      next: blob => saveBlobAs(blob, templateFileNameFor('clo-pi-links-template.csv', format)),
      error: err => this.showTemplateError(err),
    });
  }

  private showTemplateError(err: unknown): void {
    const show = (error: unknown): void => {
      const message = this.extractApiErrorMessage(error, 'Không thể tải tệp mẫu.');
      this.errorMessage.set(message);
      this.alert?.error(message);
    };
    if (!(err instanceof HttpErrorResponse) || !(err.error instanceof Blob) || err.error.size > 65536) {
      show(err);
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result !== 'string') {
        show(err);
        return;
      }
      try {
        const body: unknown = JSON.parse(reader.result);
        show(new HttpErrorResponse({ error: body, status: err.status, headers: err.headers }));
      } catch {
        show(err);
      }
    };
    reader.onerror = () => show(err);
    reader.readAsText(err.error);
  }

  onFileSelected(event: Event): void {
    const inputEl = event.target as HTMLInputElement | null;
    const file = inputEl?.files?.[0] ?? null;
    this.errorMessage.set(null);
    this.previewResult.set(null);

    if (!file) {
      this.selectedFile.set(null);
      return;
    }

    const err = validateImportFile(file);
    if (err) {
      this.errorMessage.set(err);
      this.selectedFile.set(null);
      return;
    }

    this.selectedFile.set(file);
  }

  onFilePicked(file: File): void {
    this.errorMessage.set(null);
    this.previewResult.set(null);
    this.selectedFile.set(file);
  }

  onFileValidationError(err: string | null): void {
    this.errorMessage.set(err);
    if (err) {
      this.selectedFile.set(null);
      this.previewResult.set(null);
    }
  }

  removeSelectedFile(fileInput?: HTMLInputElement): void {
    this.selectedFile.set(null);
    this.errorMessage.set(null);
    this.previewResult.set(null);
    if (fileInput) {
      fileInput.value = '';
    }
  }

  previewLinks(): void {
    const sylId = this.syllabusId();
    const pvId = this.programVersionId();
    const file = this.selectedFile();
    if (!sylId || !pvId || !file || this.isPreviewLoading()) {
      this.errorMessage.set('Vui lòng chọn tệp (.csv hoặc .xlsx) trước khi xem trước.');
      return;
    }

    this.isPreviewLoading.set(true);
    this.errorMessage.set(null);
    this.cloSvc.previewImportCloPiLinks(sylId, pvId, file).subscribe({
      next: res => {
        this.isPreviewLoading.set(false);
        this.previewResult.set(res);
        this.step.set(2);
      },
      error: err => {
        this.isPreviewLoading.set(false);
        const msg = this.extractApiErrorMessage(err, 'Xem trước tệp liên kết CLO-PI thất bại');
        this.errorMessage.set(msg);
        this.alert?.error(msg);
      },
    });
  }

  backToStep1(): void {
    if (this.isImporting()) {
      return;
    }
    this.errorMessage.set(null);
    this.step.set(1);
  }

  submitImport(): void {
    const sylId = this.syllabusId();
    const pvId = this.programVersionId();
    const file = this.selectedFile();
    if (!sylId || !pvId || !file || this.isImporting()) {
      return;
    }

    this.isImporting.set(true);
    this.errorMessage.set(null);
    this.cloSvc.importCloPiLinks(sylId, pvId, file).subscribe({
      next: res => {
        this.isImporting.set(false);
        this.alert?.success(`Đã cập nhật ${res.linkCount} liên kết CLO-PI cho phiên bản CTĐT hiện tại.`);
        this.imported.emit(res);
        this.resetState();
        this.closed.emit();
      },
      error: err => {
        this.isImporting.set(false);
        const msg = this.extractApiErrorMessage(err, 'Không thể nhập liên kết CLO-PI.');
        this.errorMessage.set(msg);
        this.alert?.error(msg);
      },
    });
  }

  private extractApiErrorMessage(err: unknown, fallback: string): string {
    const userErr = toUserError(err);
    if (userErr.serverMessage) {
      return userErr.serverMessage;
    }
    if (userErr.code === 'CLO_PI_LINK_LOCKED') {
      return 'Ánh xạ CLO-PI đã được thiết lập và khóa, không thể nhập đè lại.';
    }
    return userErr.message || fallback;
  }

  private resetState(): void {
    this.step.set(1);
    this.selectedFile.set(null);
    this.isPreviewLoading.set(false);
    this.isImporting.set(false);
    this.errorMessage.set(null);
    this.previewResult.set(null);
  }
}
