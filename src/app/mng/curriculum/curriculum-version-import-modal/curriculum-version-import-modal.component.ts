import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { ImportFilePickerComponent } from '@widget/import-file-picker/import-file-picker.component';
import { ImportFilePreviewComponent } from '@widget/import-file-preview/import-file-preview.component';
import { ImportWarningsBoxComponent } from '@widget/import-warnings-box/import-warnings-box.component';
import { NzButtonModule } from 'ng-zorro-antd/button';
import { NzInputModule } from 'ng-zorro-antd/input';
import { NzModalModule } from 'ng-zorro-antd/modal';
import { NzStepsModule } from 'ng-zorro-antd/steps';
import { NzTableModule } from 'ng-zorro-antd/table';
import { ProgramCoursesImportPanelComponent } from '../shared/program-courses-import-panel/program-courses-import-panel.component';
import { ICurriculumImportController } from './curriculum-import.controller';

/**
 * Modal wizard 3 bước import Phiên bản CTĐT (PLO/PI) và Khung học phần.
 */
@Component({
  selector: 'app-curriculum-version-import-modal',
  imports: [
    FormsModule,
    RouterLink,
    NzTableModule,
    NzButtonModule,
    NzModalModule,
    NzInputModule,
    NzStepsModule,
    ImportFilePickerComponent,
    ImportFilePreviewComponent,
    ImportWarningsBoxComponent,
    ProgramCoursesImportPanelComponent,
  ],
  templateUrl: './curriculum-version-import-modal.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class CurriculumVersionImportModalComponent {
  readonly ctrl = input.required<ICurriculumImportController>();
}
