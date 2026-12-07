import { computed, signal, Signal, WritableSignal } from '@angular/core';
import { IApiFieldError } from '@models/common/response-data.model';
import {
  ISyllabusChapterImportResponse,
  ISyllabusCsvImportResponse,
} from '@models/course/syllabus.model';
import { IAcademicYearGroup } from '@models/course/term.model';
import { toApiError, toUserError } from '@services/common/api-error.util';
import {
  ImportTemplateFormat,
  saveBlobAs,
  templateFileNameFor,
  validateImportFile,
} from '@services/common/import-file.util';
import { IImportFilePreview } from '@services/common/import-preview.util';
import { SyllabusService } from '@services/course/syllabus.service';
import { TermService } from '@services/course/term.service';
import { IAcademicYearTermSelection } from '@widget/academic-year-term-select/academic-year-term-select.component';
import { groupTermsByAcademicYear } from '@widget/academic-year-term-select/academic-year-term-select.util';
import { ToastrService } from 'ngx-toastr';
import { catchError, map, of } from 'rxjs';

export interface ISyllabusImportControllerDeps {
  syllabusSvc: SyllabusService;
  termSvc: TermService;
  alert: ToastrService;
  getCourseId: () => string;
  getCourseCode: () => string;
  onImported: () => void;
}

export interface ISyllabusImportController {
  readonly termGroups: WritableSignal<IAcademicYearGroup[]>;
  readonly importAcademicYear: WritableSignal<string | null>;
  readonly isImportModalVisible: WritableSignal<boolean>;
  readonly importStep: WritableSignal<1 | 2 | 3>;
  readonly importVersion: WritableSignal<string>;
  readonly importEffectiveFromTermId: WritableSignal<string | null>;
  readonly selectedFile: WritableSignal<File | null>;
  readonly importPreview: WritableSignal<ISyllabusCsvImportResponse | null>;
  readonly isImporting: WritableSignal<boolean>;
  readonly isConfirmingImport: WritableSignal<boolean>;
  readonly createdSyllabusId: WritableSignal<string>;
  readonly createdSyllabusVersion: WritableSignal<string>;
  readonly createdSyllabusCloCodes: WritableSignal<string[]>;
  readonly selectedChaptersFile: WritableSignal<File | null>;
  readonly chaptersPreview: WritableSignal<IImportFilePreview | null>;
  readonly isImportingChapters: WritableSignal<boolean>;
  readonly chaptersImportResult: WritableSignal<ISyllabusChapterImportResponse | null>;
  readonly chaptersImportError: WritableSignal<string | null>;
  readonly chaptersFieldErrors: WritableSignal<IApiFieldError[]>;
  readonly unknownPreviewCloCodes: Signal<string[]>;
  openImportModal(): void;
  onImportTermChange(termId: string | null): void;
  onImportTermSelectionChange(sel: IAcademicYearTermSelection): void;
  closeImportModal(): void;
  downloadCsvTemplate(format?: ImportTemplateFormat): void;
  onFileSelected(event: Event): void;
  onSyllabusFilePicked(file: File): void;
  onSyllabusFileCleared(): void;
  previewImportStep(): void;
  confirmImportStep(): void;
  downloadChaptersImportTemplate(format?: ImportTemplateFormat): void;
  onChaptersFileSelected(event: Event): void;
  onChaptersFilePicked(file: File): void;
  onChaptersValidationError(err: string | null): void;
  resetChaptersFile(): void;
  onChaptersPreviewLoaded(preview: IImportFilePreview | null): void;
  submitChaptersImport(): void;
}

/** Tạo controller giữ toàn bộ state và nghiệp vụ wizard import Đề cương + Chương 3 bước. */
export function createSyllabusImportController(
  deps: ISyllabusImportControllerDeps,
): ISyllabusImportController {
  const termGroups = signal<IAcademicYearGroup[]>([]);
  const importAcademicYear = signal<string | null>(null);

  const isImportModalVisible = signal(false);
  const importStep = signal<1 | 2 | 3>(1);
  const importVersion = signal('');
  const importEffectiveFromTermId = signal<string | null>(null);
  const selectedFile = signal<File | null>(null);
  const importPreview = signal<ISyllabusCsvImportResponse | null>(null);
  const isImporting = signal(false);
  const isConfirmingImport = signal(false);

  const createdSyllabusId = signal<string>('');
  const createdSyllabusVersion = signal<string>('');
  const createdSyllabusCloCodes = signal<string[]>([]);
  const selectedChaptersFile = signal<File | null>(null);
  const chaptersPreview = signal<IImportFilePreview | null>(null);
  const isImportingChapters = signal(false);
  const chaptersImportResult = signal<ISyllabusChapterImportResponse | null>(null);
  const chaptersImportError = signal<string | null>(null);
  const chaptersFieldErrors = signal<IApiFieldError[]>([]);

  const unknownPreviewCloCodes = computed<string[]>(() => {
    const preview = chaptersPreview();
    const known = createdSyllabusCloCodes();
    if (!preview || preview.unreadable || known.length === 0) {
      return [];
    }
    const cloColIdx = preview.headers.findIndex(h => h.trim().toLowerCase() === 'clocodes');
    if (cloColIdx < 0) {
      return [];
    }
    const knownSet = new Set(known.map(c => c.trim().toLowerCase()).filter(Boolean));
    const unknown: string[] = [];
    const seen = new Set<string>();
    for (const row of preview.rows) {
      const cell = row[cloColIdx] ?? '';
      for (const part of cell.split(';')) {
        const code = part.trim();
        if (!code) {
          continue;
        }
        const key = code.toLowerCase();
        if (!knownSet.has(key) && !seen.has(key)) {
          seen.add(key);
          unknown.push(code);
        }
      }
    }
    return unknown;
  });

  function resetChaptersFile(): void {
    selectedChaptersFile.set(null);
    chaptersPreview.set(null);
    chaptersImportResult.set(null);
    chaptersImportError.set(null);
    chaptersFieldErrors.set([]);
  }

  function loadTermGroups(): void {
    const request$ = typeof deps.termSvc.getGroupedTerms === 'function'
      ? deps.termSvc.getGroupedTerms()
      : (typeof deps.termSvc.getTerms === 'function'
        ? deps.termSvc.getTerms(undefined, undefined, 0, 100).pipe(
          map(res => groupTermsByAcademicYear(res.content ?? [])),
        )
        : of([] as IAcademicYearGroup[]));
    request$.pipe(catchError(() => of([] as IAcademicYearGroup[]))).subscribe(groups => {
      termGroups.set(groups ?? []);
    });
  }

  return {
    termGroups,
    importAcademicYear,
    isImportModalVisible,
    importStep,
    importVersion,
    importEffectiveFromTermId,
    selectedFile,
    importPreview,
    isImporting,
    isConfirmingImport,
    createdSyllabusId,
    createdSyllabusVersion,
    createdSyllabusCloCodes,
    selectedChaptersFile,
    chaptersPreview,
    isImportingChapters,
    chaptersImportResult,
    chaptersImportError,
    chaptersFieldErrors,
    unknownPreviewCloCodes,

    openImportModal(): void {
      importStep.set(1);
      importVersion.set('');
      importAcademicYear.set(null);
      importEffectiveFromTermId.set(null);
      loadTermGroups();
      selectedFile.set(null);
      importPreview.set(null);
      createdSyllabusId.set('');
      createdSyllabusVersion.set('');
      createdSyllabusCloCodes.set([]);
      resetChaptersFile();
      isImportModalVisible.set(true);
    },

    onImportTermChange(termId: string | null): void {
      importEffectiveFromTermId.set(termId);
    },

    onImportTermSelectionChange(sel: IAcademicYearTermSelection): void {
      importAcademicYear.set(sel.academicYear);
      importEffectiveFromTermId.set(sel.termId);
    },

    closeImportModal(): void {
      if (isImporting() || isConfirmingImport() || isImportingChapters()) {
        return;
      }
      isImportModalVisible.set(false);
    },

    downloadCsvTemplate(format: ImportTemplateFormat = 'csv'): void {
      const courseId = deps.getCourseId();
      if (!courseId) {
        return;
      }
      deps.syllabusSvc.downloadImportTemplate(courseId, format).subscribe({
        next: blob => saveBlobAs(
          blob,
          templateFileNameFor(`syllabus-template-${deps.getCourseCode() || 'course'}.csv`, format),
        ),
        error: () => {
          deps.alert.error('Không thể tải tệp mẫu đề cương');
        },
      });
    },

    onFileSelected(event: Event): void {
      const input = event.target as HTMLInputElement | null;
      const file = input?.files?.[0] ?? null;
      selectedFile.set(file);
    },

    onSyllabusFilePicked(file: File): void {
      selectedFile.set(file);
    },

    onSyllabusFileCleared(): void {
      selectedFile.set(null);
    },

    previewImportStep(): void {
      const courseId = deps.getCourseId();
      const version = importVersion().trim();
      const file = selectedFile();
      if (!courseId || !version || !file) {
        deps.alert.warning('Vui lòng nhập mã phiên bản đề cương và chọn tệp (.csv hoặc .xlsx)');
        return;
      }
      isImporting.set(true);
      deps.syllabusSvc
        .previewImportSyllabusCsv(courseId, version, file, importEffectiveFromTermId() ?? undefined)
        .subscribe({
          next: res => {
            isImporting.set(false);
            importPreview.set(res);
            importStep.set(2);
          },
          error: err => {
            isImporting.set(false);
            const apiErr = toApiError(err);
            deps.alert.error(apiErr?.message ?? 'Xem trước CSV đề cương thất bại');
          },
        });
    },

    confirmImportStep(): void {
      const courseId = deps.getCourseId();
      const version = importVersion().trim();
      const file = selectedFile();
      if (!courseId || !version || !file) {
        deps.alert.warning('Thông tin import không hợp lệ');
        return;
      }
      isConfirmingImport.set(true);
      deps.syllabusSvc
        .importSyllabusCsv(courseId, version, file, importEffectiveFromTermId())
        .subscribe({
          next: res => {
            isConfirmingImport.set(false);
            const cloSource = res.clos?.length ? res.clos : (importPreview()?.clos ?? []);
            createdSyllabusId.set(res.syllabusId);
            createdSyllabusVersion.set(res.version || version);
            createdSyllabusCloCodes.set(cloSource.map(c => c.code));
            resetChaptersFile();
            importStep.set(3);
            deps.alert.success('Import đề cương thành công (Đã kích hoạt & Xác nhận). Bạn có thể tiếp tục import danh sách chương.');
            deps.onImported();
          },
          error: err => {
            isConfirmingImport.set(false);
            const apiErr = toApiError(err);
            deps.alert.error(apiErr?.message ?? 'Import đề cương thất bại');
          },
        });
    },

    downloadChaptersImportTemplate(format: ImportTemplateFormat = 'csv'): void {
      const sylId = createdSyllabusId();
      if (!sylId) {
        return;
      }
      deps.syllabusSvc.downloadChaptersImportTemplate(sylId, format).subscribe({
        next: blob => saveBlobAs(blob, templateFileNameFor('syllabus-chapters-template.csv', format)),
        error: err => {
          const userErr = toUserError(err);
          deps.alert.error(userErr.message || 'Không thể tải tệp mẫu chương đề cương.');
        },
      });
    },

    onChaptersFileSelected(event: Event): void {
      const input = event.target as HTMLInputElement | null;
      const file = input?.files?.[0] ?? null;
      chaptersImportResult.set(null);
      chaptersImportError.set(null);
      chaptersFieldErrors.set([]);
      chaptersPreview.set(null);

      if (!file) {
        selectedChaptersFile.set(null);
        return;
      }
      const err = validateImportFile(file);
      if (err) {
        chaptersImportError.set(err);
        selectedChaptersFile.set(null);
        return;
      }
      selectedChaptersFile.set(file);
    },

    onChaptersFilePicked(file: File): void {
      chaptersImportResult.set(null);
      chaptersImportError.set(null);
      chaptersFieldErrors.set([]);
      chaptersPreview.set(null);
      selectedChaptersFile.set(file);
    },

    onChaptersValidationError(err: string | null): void {
      chaptersImportError.set(err);
      if (err) {
        selectedChaptersFile.set(null);
      }
    },

    resetChaptersFile,

    onChaptersPreviewLoaded(preview: IImportFilePreview | null): void {
      chaptersPreview.set(preview);
    },

    submitChaptersImport(): void {
      const sylId = createdSyllabusId();
      const file = selectedChaptersFile();
      if (!sylId || !file || isImportingChapters()) {
        return;
      }
      isImportingChapters.set(true);
      chaptersImportError.set(null);
      chaptersFieldErrors.set([]);

      deps.syllabusSvc.importChapters(sylId, file).subscribe({
        next: res => {
          isImportingChapters.set(false);
          chaptersImportResult.set(res);
          deps.alert.success(
            `Import chương thành công: ${res.importedCount} thêm mới, ${res.updatedCount} cập nhật (tổng ${res.totalRows} dòng).`,
          );
        },
        error: err => {
          isImportingChapters.set(false);
          const userErr = toUserError(err);
          const msg = userErr.serverMessage ?? userErr.message;
          chaptersImportError.set(msg);
          chaptersFieldErrors.set(userErr.fieldErrors ?? []);
          deps.alert.error(msg);
        },
      });
    },
  };
}
