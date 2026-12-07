import { CommonModule } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, input, output, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { IProgramCourse } from '@models/course/course.model';
import { ISyllabus } from '@models/course/syllabus.model';
import { IFaculty } from '@models/faculty/faculty.model';
import { IProgramVersion } from '@models/program/program-version.model';
import { IProgram } from '@models/program/program.model';
import { SYLLABUS_STATUS_DISPLAY } from '@constants/academic-display.constant';
import { DisplayChipComponent } from '@widget/display-chip/display-chip.component';
import { NzSelectModule } from 'ng-zorro-antd/select';
import { HomeFacultyProgramFilterComponent } from '../home-faculty-program-filter/home-faculty-program-filter.component';

@Component({
  selector: 'app-home-syllabus-selector',
  templateUrl: './home-syllabus-selector.component.html',
  styleUrl: './home-syllabus-selector.component.css',
  imports: [CommonModule, FormsModule, NzSelectModule, DisplayChipComponent, HomeFacultyProgramFilterComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class HomeSyllabusSelectorComponent {
  readonly faculties = input<IFaculty[]>([]);
  readonly selectedFacultyId = input<string | null>(null);
  readonly isLoadingFaculties = input<boolean>(false);

  readonly programs = input<IProgram[]>([]);
  readonly selectedProgramId = input<string | null>(null);
  readonly isLoadingPrograms = input<boolean>(false);

  readonly filteredVersions = input<IProgramVersion[]>([]);
  readonly selectedVersionId = input<string | null>(null);
  readonly isLoadingVersions = input<boolean>(false);

  readonly programCourses = input<IProgramCourse[]>([]);
  readonly selectedCourseId = input<string | null>(null);
  readonly isLoadingCourses = input<boolean>(false);

  readonly syllabi = input<ISyllabus[]>([]);
  readonly selectedSyllabusId = input<string | null>(null);

  readonly facultyChange = output<string | null>();
  readonly programChange = output<string | null>();
  readonly versionChange = output<string | null>();
  readonly courseChange = output<string | null>();
  readonly syllabusChange = output<string | null>();

  readonly courseSearch = signal<string>('');
  protected readonly syllabusStatusDisplay = SYLLABUS_STATUS_DISPLAY;

  readonly filteredProgramCourses = computed<IProgramCourse[]>(() => {
    const query = this.courseSearch().trim().toLowerCase();
    const list = this.programCourses();
    if (!query) {
      return list;
    }
    return list.filter(pc => {
      const code = (pc.course?.code ?? pc.courseId).toLowerCase();
      const name = (pc.course?.name ?? '').toLowerCase();
      return code.includes(query) || name.includes(query);
    });
  });
}
