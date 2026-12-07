import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { AcademicYearTermSelectComponent } from '@widget/academic-year-term-select/academic-year-term-select.component';
import { ImportFilePickerComponent } from '@widget/import-file-picker/import-file-picker.component';
import { ImportFilePreviewComponent } from '@widget/import-file-preview/import-file-preview.component';
import { ImportGuideBannerComponent } from '@widget/import-guide-banner/import-guide-banner.component';
import { ImportWarningsBoxComponent } from '@widget/import-warnings-box/import-warnings-box.component';
import { NzButtonModule } from 'ng-zorro-antd/button';
import { NzInputModule } from 'ng-zorro-antd/input';
import { NzModalModule } from 'ng-zorro-antd/modal';
import { ChapterImportPanelComponent } from '../chapter-import-panel/chapter-import-panel.component';
import { ISyllabusImportController } from './syllabus-import.controller';

/**
 * Modal wizard 3 bước import Đề cương học phần (CLO) và Chương đề cương.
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
    ImportFilePickerComponent,
    ImportFilePreviewComponent,
    ImportGuideBannerComponent,
    ImportWarningsBoxComponent,
    ChapterImportPanelComponent,
  ],
  templateUrl: './syllabus-import-modal.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SyllabusImportModalComponent {
  readonly ctrl = input.required<ISyllabusImportController>();
}
