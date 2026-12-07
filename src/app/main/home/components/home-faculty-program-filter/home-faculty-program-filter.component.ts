import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { IFaculty } from '@models/faculty/faculty.model';
import { IProgram } from '@models/program/program.model';
import { NzSelectModule } from 'ng-zorro-antd/select';

/**
 * Bộ chọn Khoa đào tạo và Chương trình đào tạo (kèm các thẻ chọn nhanh)
 * dùng chung giữa `HomeVersionSelectorComponent` và `HomeSyllabusSelectorComponent`.
 */
@Component({
  selector: 'app-home-faculty-program-filter',
  imports: [FormsModule, NzSelectModule],
  templateUrl: './home-faculty-program-filter.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class HomeFacultyProgramFilterComponent {
  readonly faculties = input<IFaculty[]>([]);
  readonly selectedFacultyId = input<string | null>(null);
  readonly isLoadingFaculties = input<boolean>(false);

  readonly programs = input<IProgram[]>([]);
  readonly selectedProgramId = input<string | null>(null);
  readonly isLoadingPrograms = input<boolean>(false);

  readonly columns = input<2 | 3>(2);
  readonly showProgramLevel = input<boolean>(false);
  readonly facultyLabel = input<string>('1. Khoa / Viện đào tạo');
  readonly facultyPlaceholder = input<string>('Chọn Khoa đào tạo...');

  readonly facultyChange = output<string | null>();
  readonly programChange = output<string | null>();
}
