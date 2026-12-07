import {
  ChangeDetectionStrategy,
  Component,
  computed,
  input,
  output,
} from '@angular/core';
import { IProgramCourseCsvImportResponse } from '@models/course/course.model';
import { ImportTemplateFormat } from '@services/common/import-file.util';
import { AlertBannerComponent } from '@widget/alert-banner/alert-banner.component';
import { ImportFilePickerComponent } from '@widget/import-file-picker/import-file-picker.component';
import { ImportFilePreviewComponent } from '@widget/import-file-preview/import-file-preview.component';
import { ImportGuideBannerComponent } from '@widget/import-guide-banner/import-guide-banner.component';
import { IImportSummaryItem, ImportResultSummaryComponent } from '@widget/import-result-summary/import-result-summary.component';
import { ImportWarningsBoxComponent } from '@widget/import-warnings-box/import-warnings-box.component';

/**
 * Khối giao diện import khung học phần dùng chung giữa `ProgramCoursesTableComponent`
 * và Bước 2 của wizard Import Phiên bản CTĐT trong `ListCurriculumVersionsComponent`.
 */
@Component({
  selector: 'app-program-courses-import-panel',
  templateUrl: './program-courses-import-panel.component.html',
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
export class ProgramCoursesImportPanelComponent {
  readonly selectedFile = input<File | null>(null);
  readonly isLoading = input<boolean>(false);
  readonly importResult = input<IProgramCourseCsvImportResponse | null>(null);
  readonly errorMessage = input<string | null>(null);
  readonly pickerInputId = input<string>('programCoursesCsvFile');
  readonly pickerLabel = input<string>('Chọn tệp Khung học phần (.csv hoặc .xlsx)');
  readonly pickerRequired = input<boolean>(false);
  readonly csvButtonId = input<string | null>(null);
  readonly xlsxButtonId = input<string | null>(null);
  readonly csvButtonTestId = input<string | null>(null);
  readonly xlsxButtonTestId = input<string | null>(null);
  readonly resultTestId = input<string | null>(null);

  readonly downloadTemplate = output<ImportTemplateFormat>();
  readonly fileSelected = output<File>();
  readonly fileCleared = output<void>();
  readonly validationError = output<string | null>();

  protected readonly summaryItems = computed<IImportSummaryItem[]>(() => {
    const res = this.importResult();
    if (!res) {
      return [];
    }
    return [
      { label: 'Thêm mới', value: res.importedCount, tone: 'success' },
      { label: 'Cập nhật', value: res.updatedCount, tone: 'info' },
    ];
  });
}
