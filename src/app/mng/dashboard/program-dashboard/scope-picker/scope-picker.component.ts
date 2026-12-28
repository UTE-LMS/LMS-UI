import { NgTemplateOutlet } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, input, output, signal } from '@angular/core';
import { PROGRAM_VERSION_STATUS_DISPLAY } from '@constants/academic-display.constant';
import { PLACEHOLDER } from '@constants/measurement-display.constant';
import { IFaculty } from '@models/faculty/faculty.model';
import { IProgramVersion } from '@models/program/program-version.model';
import { IProgram } from '@models/program/program.model';
import { DisplayChipComponent } from '@widget/display-chip/display-chip.component';
import { SearchInputComponent } from '@widget/search-input/search-input.component';
import { NzButtonModule } from 'ng-zorro-antd/button';

export type ScopeLevel = 'FACULTY' | 'PROGRAM' | 'VERSION';

/** Danh sách của một cột. `idle`: chưa chọn mục ở cột trước nên chưa có gì để tải. */
export interface IScopeList<T> {
  readonly status: 'idle' | 'loading' | 'ready' | 'error';
  readonly items: readonly T[];
}

/** Bỏ dấu tiếng Việt và chữ hoa để tìm "cong nghe" vẫn ra "Công nghệ". */
function toSearchKey(text: string): string {
  return text.normalize('NFD').replace(/\p{Diacritic}/gu, '').replace(/đ/gi, 'd').toLowerCase().trim();
}

function filterByCodeOrName<T extends { code: string; name: string; }>(items: readonly T[], keyword: string): T[] {
  const key = toSearchKey(keyword);
  return items.filter(item => toSearchKey(`${item.code} ${item.name}`).includes(key));
}

/**
 * Bộ chọn phạm vi Khoa → CTĐT → Phiên bản hiển thị trước khi xem Tổng quan.
 * Chỉ trình bày và phát sự kiện; việc gọi API nằm ở component cha.
 */
@Component({
  selector: 'app-scope-picker',
  templateUrl: './scope-picker.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [NgTemplateOutlet, NzButtonModule, DisplayChipComponent, SearchInputComponent],
})
export class ScopePickerComponent {
  readonly faculties = input.required<IScopeList<IFaculty>>();
  readonly programs = input.required<IScopeList<IProgram>>();
  readonly versions = input.required<IScopeList<IProgramVersion>>();
  readonly facultyId = input<string | null>(null);
  readonly programId = input<string | null>(null);
  readonly versionId = input<string | null>(null);
  /** Trưởng khoa, phó trưởng khoa: khoa cố định theo tài khoản, không có cột chọn khoa. */
  readonly facultyLocked = input(false);

  readonly facultyPick = output<string>();
  readonly programPick = output<string>();
  readonly versionPick = output<string>();
  readonly retry = output<ScopeLevel>();
  readonly confirmed = output<void>();

  protected readonly statusDisplay = PROGRAM_VERSION_STATUS_DISPLAY;
  protected readonly placeholder = PLACEHOLDER;
  protected readonly facultyKeyword = signal('');
  protected readonly programKeyword = signal('');

  protected readonly visibleFaculties = computed(() => filterByCodeOrName(this.faculties().items, this.facultyKeyword()));
  protected readonly visiblePrograms = computed(() => filterByCodeOrName(this.programs().items, this.programKeyword()));

  protected readonly faculty = computed(() => this.faculties().items.find(f => f.id === this.facultyId()) ?? null);
  private readonly program = computed(() => this.programs().items.find(p => p.id === this.programId()) ?? null);
  private readonly version = computed(() => this.versions().items.find(v => v.id === this.versionId()) ?? null);

  protected readonly ready = computed(() => this.version() !== null);
  protected readonly summary = computed(() => {
    const program = this.program();
    const version = this.version();
    if (program && version) {
      return `${program.code} - ${program.name}, phiên bản ${version.version}`;
    }
    if (program) {
      return 'Còn thiếu phiên bản.';
    }
    if (this.facultyId()) {
      return 'Còn thiếu chương trình đào tạo và phiên bản.';
    }
    return 'Chọn đủ khoa, chương trình đào tạo và phiên bản để tiếp tục.';
  });

  protected pickFaculty(id: string): void {
    this.programKeyword.set('');
    this.facultyPick.emit(id);
  }

  protected optionClass(selected: boolean, outlined = false): string {
    const base = 'flex w-full min-h-12 cursor-pointer items-center justify-between gap-2.5 rounded-lg border px-3 py-2.5 '
      + 'text-left text-sm text-slate-900 transition-colors focus-visible:outline-2 focus-visible:outline-blue-600';
    if (selected) {
      return `${base} border-blue-600 bg-blue-50 font-semibold`;
    }
    return `${base} bg-white font-medium hover:bg-slate-50 ${outlined ? 'border-slate-200' : 'border-transparent'}`;
  }
}
