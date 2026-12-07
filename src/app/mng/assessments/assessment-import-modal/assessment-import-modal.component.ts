import {
  ChangeDetectionStrategy, Component, computed, effect, inject, input, output, signal, untracked,
} from '@angular/core';
import { FormsModule, NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import {
  AssessmentPhase, AssessmentType, IAssessment, IAssessmentImportMetadata, IAssessmentImportPreview,
} from '@models/assessment/assessment.model';
import { IClo } from '@models/course/clo.model';
import { ISyllabusChapter } from '@models/course/syllabus.model';
import { AssessmentService } from '@services/assessment/assessment.service';
import { toUserError } from '@services/common/api-error.util';
import {
  IMPORT_FILE_FORMAT_HINT, ImportTemplateFormat, importFileNameError, saveBlobAs,
  templateFileNameFor,
} from '@services/common/import-file.util';
import { AlertBannerComponent } from '@widget/alert-banner/alert-banner.component';
import { ImportFilePickerComponent } from '@widget/import-file-picker/import-file-picker.component';
import { ImportFilePreviewComponent } from '@widget/import-file-preview/import-file-preview.component';
import { ImportGuideBannerComponent } from '@widget/import-guide-banner/import-guide-banner.component';
import { NzButtonModule } from 'ng-zorro-antd/button';
import { NzModalModule } from 'ng-zorro-antd/modal';
import { ToastrService } from 'ngx-toastr';
import { chapterOptionLabel, cleanOptional, formatNumber, formatWeightPercent } from '../assessments.util';
import { AssessmentItemsTableComponent } from '../shared/assessment-items-table/assessment-items-table.component';
import { AssessmentMetadataFieldsComponent } from '../shared/assessment-metadata-fields/assessment-metadata-fields.component';
import { ChapterCoverageBannerComponent } from '../shared/chapter-coverage-banner/chapter-coverage-banner.component';

export type AssessmentImportMode = 'SECTION' | 'TEMPLATE' | 'ITEMS';

/**
 * Modal import ma trận bài đánh giá từ tệp .xlsx / .csv (2 bước):
 * - Bước 1: Chọn thông tin bài, chọn 1–nhiều chương của đề cương, tải tệp .csv / .xlsx.
 * - Bước 2: Xem trước câu hỏi + kiểm tra độ bao phủ CLO theo chương (Superset). Nếu thiếu CLO,
 *   hiển thị cảnh báo rõ ràng nhưng VẪN CHO PHÉP LƯU bài kiểm tra kèm cảnh báo.
 */
@Component({
  selector: 'app-assessment-import-modal',
  templateUrl: './assessment-import-modal.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    FormsModule, ReactiveFormsModule, NzModalModule, NzButtonModule,
    AlertBannerComponent, ImportFilePickerComponent, ImportFilePreviewComponent, ImportGuideBannerComponent,
    AssessmentItemsTableComponent, AssessmentMetadataFieldsComponent, ChapterCoverageBannerComponent,
  ],
})
export class AssessmentImportModalComponent {
  private readonly fb = inject(NonNullableFormBuilder);
  private readonly assessmentSvc = inject(AssessmentService);
  private readonly alert = inject(ToastrService);

  readonly isVisible = input(false);
  readonly mode = input.required<AssessmentImportMode>();
  readonly sectionId = input<string | null>(null);
  readonly syllabusId = input<string | null>(null);
  readonly assessmentId = input<string | null>(null);
  readonly chapters = input<ISyllabusChapter[]>([]);
  readonly clos = input<IClo[]>([]);
  readonly presetChapterIds = input<string[]>([]);

  readonly visibleChange = output<boolean>();
  readonly imported = output<IAssessment>();

  protected readonly fileFormatHint = IMPORT_FILE_FORMAT_HINT;
  protected readonly formatNumber = formatNumber;
  protected readonly formatWeightPercent = formatWeightPercent;

  readonly step = signal<1 | 2>(1);
  readonly selectedFile = signal<File | null>(null);
  readonly preview = signal<IAssessmentImportPreview | null>(null);
  readonly isPreviewing = signal(false);
  readonly isSaving = signal(false);
  readonly errorMessage = signal<string | null>(null);

  readonly form = this.fb.group({
    code: ['', [Validators.required, Validators.pattern(/^[A-Za-z0-9._-]{1,40}$/)]],
    name: ['', [Validators.required, Validators.maxLength(200)]],
    type: [null as AssessmentType | null],
    phase: [null as AssessmentPhase | null],
    scheduledDate: [''],
    chapterIds: [[] as string[]],
  });

  readonly cloCodes = computed<ReadonlyMap<string, string>>(() => {
    const map = new Map<string, string>();
    for (const c of this.clos()) {
      map.set(c.id, c.code);
    }
    const cov = this.preview()?.coverageSummary?.byClo ?? [];
    for (const row of cov) {
      if (row.cloCode) {
        map.set(row.cloId, row.cloCode);
      }
    }
    return map;
  });

  readonly modalTitle = computed(() => {
    if (this.mode() === 'ITEMS') {
      return 'Import ma trận câu hỏi từ CSV / Excel (.xlsx)';
    }
    return this.mode() === 'SECTION'
      ? 'Import bài kiểm tra cho lớp học phần (CSV / XLSX)'
      : 'Import khung bài đánh giá theo đề cương (CSV / XLSX)';
  });

  readonly hasChapterMissingWarning = computed(() => {
    const cc = this.preview()?.chapterCoverage;
    return !!cc && !cc.covered && cc.missingCloCodes.length > 0;
  });

  constructor() {
    effect(() => {
      if (this.isVisible()) {
        const presetChapters = this.presetChapterIds();
        untracked(() => {
          this.step.set(1);
          this.selectedFile.set(null);
          this.preview.set(null);
          this.errorMessage.set(null);
          this.form.reset({
            code: '',
            name: '',
            type: null,
            phase: null,
            scheduledDate: '',
            chapterIds: [...presetChapters],
          });
        });
      }
    });
  }

  chapterOptionLabel(ch: ISyllabusChapter): string {
    return chapterOptionLabel(ch, true);
  }

  downloadTemplate(format: ImportTemplateFormat): void {
    const sylId = this.syllabusId();
    if (!sylId) {
      this.errorMessage.set('Thiếu thông tin đề cương để tải tệp mẫu.');
      return;
    }
    this.assessmentSvc.downloadImportTemplate(sylId, format).subscribe({
      next: blob => {
        saveBlobAs(blob, templateFileNameFor('assessment-matrix-template.csv', format));
      },
      error: err => {
        this.errorMessage.set(toUserError(err).message);
      },
    });
  }

  onFileSelected(event: Event): void {
    const inputEl = event.target as HTMLInputElement;
    const file = inputEl.files?.[0] ?? null;
    this.errorMessage.set(null);
    if (!file) {
      this.selectedFile.set(null);
      return;
    }
    const nameErr = importFileNameError(file.name);
    if (nameErr) {
      this.errorMessage.set(nameErr);
      this.selectedFile.set(null);
      inputEl.value = '';
      return;
    }
    this.selectedFile.set(file);
  }

  onFilePicked(file: File): void {
    this.errorMessage.set(null);
    const nameErr = importFileNameError(file.name);
    if (nameErr) {
      this.errorMessage.set(nameErr);
      this.selectedFile.set(null);
      return;
    }
    this.selectedFile.set(file);
  }

  onFileCleared(): void {
    this.selectedFile.set(null);
    this.errorMessage.set(null);
  }

  runPreview(): void {
    if (this.isPreviewing()) {
      return;
    }
    this.errorMessage.set(null);
    const file = this.selectedFile();
    if (!file) {
      this.errorMessage.set('Vui lòng chọn tệp .csv hoặc .xlsx chứa ma trận bài kiểm tra.');
      return;
    }

    if (this.mode() !== 'ITEMS') {
      Object.values(this.form.controls).forEach(c => {
        c.markAsDirty();
        c.markAsTouched();
      });
      if (this.form.invalid) {
        return;
      }
    }

    const req$ = this.buildPreviewObservable(file);
    if (!req$) {
      this.errorMessage.set('Thiếu thông tin lớp học phần, đề cương hoặc bài đánh giá.');
      return;
    }

    this.isPreviewing.set(true);
    req$.subscribe({
      next: res => {
        this.isPreviewing.set(false);
        this.preview.set(res);
        this.step.set(2);
      },
      error: err => {
        this.isPreviewing.set(false);
        this.errorMessage.set(toUserError(err).message);
      },
    });
  }

  confirmSave(): void {
    if (this.isSaving()) {
      return;
    }
    const file = this.selectedFile();
    if (!file) {
      this.errorMessage.set('Tệp tải lên không còn khả dụng, vui lòng chọn lại tệp.');
      this.step.set(1);
      return;
    }
    const req$ = this.buildSaveObservable(file);
    if (!req$) {
      this.errorMessage.set('Thiếu thông tin để lưu bài đánh giá.');
      return;
    }

    this.isSaving.set(true);
    this.errorMessage.set(null);
    req$.subscribe({
      next: saved => {
        this.isSaving.set(false);
        if (saved.chapterCoverage && !saved.chapterCoverage.covered) {
          this.alert.warning(
            `Đã lưu bài đánh giá ${saved.code} kèm cảnh báo: chưa bao phủ ${saved.chapterCoverage.missingCloCodes.join(', ')}.`,
          );
        } else {
          this.alert.success(`Đã lưu bài đánh giá ${saved.code} từ tệp.`);
        }
        this.visibleChange.emit(false);
        this.imported.emit(saved);
      },
      error: err => {
        this.isSaving.set(false);
        this.errorMessage.set(toUserError(err).message);
      },
    });
  }

  backToStep1(): void {
    if (!this.isSaving()) {
      this.step.set(1);
      this.errorMessage.set(null);
    }
  }

  handleCancel(): void {
    if (!this.isPreviewing() && !this.isSaving()) {
      this.visibleChange.emit(false);
    }
  }

  private buildMeta(): IAssessmentImportMetadata {
    const v = this.form.getRawValue();
    return {
      code: v.code.trim(),
      name: v.name.trim(),
      type: v.type ?? undefined,
      phase: v.phase ?? undefined,
      scheduledAt: cleanOptional(v.scheduledDate) ? `${v.scheduledDate}T00:00:00Z` : undefined,
      chapterIds: v.chapterIds ?? [],
    };
  }

  private buildPreviewObservable(file: File) {
    const mode = this.mode();
    if (mode === 'ITEMS') {
      const aid = this.assessmentId();
      if (!aid) return null;
      const chapterIds = this.form.controls.chapterIds.value;
      return this.assessmentSvc.previewItemsImport(aid, file, chapterIds.length > 0 ? chapterIds : undefined);
    }
    const meta = this.buildMeta();
    if (mode === 'SECTION') {
      const sid = this.sectionId();
      return sid ? this.assessmentSvc.previewSectionImport(sid, meta, file) : null;
    }
    const sylId = this.syllabusId();
    return sylId ? this.assessmentSvc.previewTemplateImport(sylId, meta, file) : null;
  }

  private buildSaveObservable(file: File) {
    const mode = this.mode();
    if (mode === 'ITEMS') {
      const aid = this.assessmentId();
      if (!aid) return null;
      const chapterIds = this.form.controls.chapterIds.value;
      return this.assessmentSvc.importItems(aid, file, chapterIds.length > 0 ? chapterIds : undefined);
    }
    const meta = this.buildMeta();
    if (mode === 'SECTION') {
      const sid = this.sectionId();
      return sid ? this.assessmentSvc.importSectionAssessment(sid, meta, file) : null;
    }
    const sylId = this.syllabusId();
    return sylId ? this.assessmentSvc.importTemplateAssessment(sylId, meta, file) : null;
  }
}
