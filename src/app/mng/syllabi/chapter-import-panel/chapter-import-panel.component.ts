import {
  ChangeDetectionStrategy,
  Component,
  computed,
  input,
  output,
  ViewChild,
} from '@angular/core';
import { IApiFieldError } from '@models/common/response-data.model';
import { ISyllabusChapterImportResponse } from '@models/course/syllabus.model';
import { ImportTemplateFormat } from '@services/common/import-file.util';
import { IImportFilePreview } from '@services/common/import-preview.util';
import { AlertBannerComponent } from '@widget/alert-banner/alert-banner.component';
import { ImportFilePickerComponent } from '@widget/import-file-picker/import-file-picker.component';
import { ImportFilePreviewComponent } from '@widget/import-file-preview/import-file-preview.component';
import { ImportGuideBannerComponent } from '@widget/import-guide-banner/import-guide-banner.component';
import { IImportSummaryItem, ImportResultSummaryComponent } from '@widget/import-result-summary/import-result-summary.component';
import { ImportWarningsBoxComponent } from '@widget/import-warnings-box/import-warnings-box.component';

/**
 * Khối giao diện import chương đề cương dùng chung giữa `ChapterImportModalComponent`
 * và Bước 3 của wizard Import Đề cương trong `ListSyllabiComponent`.
 */
@Component({
  selector: 'app-chapter-import-panel',
  templateUrl: './chapter-import-panel.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    AlertBannerComponent,
    ImportFilePickerComponent,
    ImportFilePreviewComponent,
    ImportGuideBannerComponent,
    ImportResultSummaryComponent,
    ImportWarningsBoxComponent,
  ],
})
export class ChapterImportPanelComponent {
  @ViewChild('filePicker') filePickerRef?: ImportFilePickerComponent;

  readonly selectedFile = input<File | null>(null);
  readonly isLoading = input<boolean>(false);
  readonly importResult = input<ISyllabusChapterImportResponse | null>(null);
  readonly errorMessage = input<string | null>(null);
  readonly fieldErrors = input<readonly IApiFieldError[]>([]);
  readonly pickerVariant = input<'dropzone' | 'compact'>('dropzone');
  readonly pickerInputId = input<string>('chaptersImportFile');
  readonly pickerLabel = input<string | null>(null);
  readonly csvButtonId = input<string | null>('btn-chapter-template-csv');
  readonly xlsxButtonId = input<string | null>('btn-chapter-template-xlsx');
  readonly previewMaxRows = input<number>(10);
  readonly previewTitle = input<string>('Xem trước dữ liệu chương trước khi nhập');

  readonly downloadTemplate = output<ImportTemplateFormat>();
  readonly fileSelected = output<File>();
  readonly fileCleared = output<void>();
  readonly validationError = output<string | null>();
  readonly previewLoaded = output<IImportFilePreview | null>();

  protected readonly summaryItems = computed<IImportSummaryItem[]>(() => {
    const res = this.importResult();
    if (!res) {
      return [];
    }
    return [
      { label: 'Tổng số dòng', value: res.totalRows, tone: 'neutral' },
      { label: 'Thêm mới', value: res.importedCount, tone: 'success' },
      { label: 'Cập nhật', value: res.updatedCount, tone: 'info' },
    ];
  });

  resetNativeInput(): void {
    this.filePickerRef?.resetNativeInput();
  }
}
