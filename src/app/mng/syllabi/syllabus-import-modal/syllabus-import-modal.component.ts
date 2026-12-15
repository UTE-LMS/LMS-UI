import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { IMPORT_CSV_ACCEPT, IMPORT_XLSX_ACCEPT } from '@services/common/import-file.util';
import { AcademicYearTermSelectComponent } from '@widget/academic-year-term-select/academic-year-term-select.component';
import { AlertBannerComponent } from '@widget/alert-banner/alert-banner.component';
import { ImportFilePickerComponent } from '@widget/import-file-picker/import-file-picker.component';
import { ImportFilePreviewComponent } from '@widget/import-file-preview/import-file-preview.component';
import { ImportWarningsBoxComponent } from '@widget/import-warnings-box/import-warnings-box.component';
import { NzButtonModule } from 'ng-zorro-antd/button';
import { NzInputModule } from 'ng-zorro-antd/input';
import { NzModalModule } from 'ng-zorro-antd/modal';
import { ISyllabusImportController } from './syllabus-import.controller';

const SYLLABUS_IMPORT_FIELD_LABELS: Readonly<Record<string, string>> = {
  version: 'Phiên bản',
  courseId: 'Học phần',
  effectiveFromTermId: 'Học kỳ áp dụng',
  file: 'Tệp dữ liệu',
  chaptersFile: 'Tệp chương học',
  cloCode: 'Mã CLO',
  chapterCode: 'Mã chương',
};

/**
 * Modal wizard 2 bước import Đề cương học phần hợp nhất (CLO + Chương) theo ADR 0019.
 */
@Component({
  selector: 'app-syllabus-import-modal',
  imports: [
    FormsModule,
    RouterLink,
    NzButtonModule,
    NzModalModule,
    NzInputModule,
    AcademicYearTermSelectComponent,
    AlertBannerComponent,
    ImportFilePickerComponent,
    ImportFilePreviewComponent,
    ImportWarningsBoxComponent,
  ],
  templateUrl: './syllabus-import-modal.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SyllabusImportModalComponent {
  readonly ctrl = input.required<ISyllabusImportController>();
  protected readonly xlsxAccept = IMPORT_XLSX_ACCEPT;
  protected readonly csvAccept = IMPORT_CSV_ACCEPT;

  protected fieldErrorLabel(field?: string | null): string | null {
    const trimmed = field?.trim();
    if (!trimmed) {
      return null;
    }
    if (SYLLABUS_IMPORT_FIELD_LABELS[trimmed]) {
      return SYLLABUS_IMPORT_FIELD_LABELS[trimmed];
    }
    // Ẩn tên biến kỹ thuật (camelCase / path không khoảng trắng), giữ lại nhãn đã định dạng sẵn như "Sheet Chapters (dòng 3)"
    if (/^[A-Za-z0-9_.[\]]+$/.test(trimmed)) {
      return null;
    }
    return trimmed;
  }
}
