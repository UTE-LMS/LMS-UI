import { computed, signal, Signal, WritableSignal } from '@angular/core';
import { IApiFieldError } from '@models/common/response-data.model';
import { ISyllabusCsvImportResponse, SyllabusTemplatePart } from '@models/course/syllabus.model';
import { IAcademicYearGroup } from '@models/course/term.model';
import { toUserError } from '@services/common/api-error.util';
import {
  ImportTemplateFormat,
  isCsvFileName,
  isXlsxFileName,
  saveBlobAs,
  validateImportFileForFormat,
} from '@services/common/import-file.util';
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
  readonly importStep: WritableSignal<1 | 2>;
  readonly importMode: WritableSignal<ImportTemplateFormat>;
  readonly importVersion: WritableSignal<string>;
  readonly importEffectiveFromTermId: WritableSignal<string | null>;
  readonly selectedFile: WritableSignal<File | null>;
  readonly selectedChaptersFile: WritableSignal<File | null>;
  readonly importPreview: WritableSignal<ISyllabusCsvImportResponse | null>;
  readonly importResult: WritableSignal<ISyllabusCsvImportResponse | null>;
  readonly importError: WritableSignal<string | null>;
  readonly importFieldErrors: WritableSignal<IApiFieldError[]>;
  readonly isImporting: WritableSignal<boolean>;
  readonly isConfirmingImport: WritableSignal<boolean>;
  readonly canPreviewImport: Signal<boolean>;
  openImportModal(): void;
  setImportMode(mode: ImportTemplateFormat): void;
  onImportTermChange(termId: string | null): void;
  onImportTermSelectionChange(sel: IAcademicYearTermSelection): void;
  closeImportModal(): void;
  downloadTemplate(format?: ImportTemplateFormat, part?: SyllabusTemplatePart): void;
  onFileSelected(event: Event): void;
  onSyllabusFilePicked(file: File): void;
  onSyllabusFileCleared(): void;
  onChaptersFileSelected(event: Event): void;
  onChaptersFilePicked(file: File): void;
  onChaptersFileCleared(): void;
  onFileValidationError(err: string | null): void;
  backToStep1(): void;
  previewImportStep(): void;
  submitImportStep(): void;
}

function templateDownloadFileName(format: ImportTemplateFormat, part?: SyllabusTemplatePart): string {
  if (format === 'xlsx') {
    return 'syllabus-template.xlsx';
  }
  return part === 'chapters' ? 'syllabus-chapters-template.csv' : 'syllabus-clo-template.csv';
}

/** Tạo controller giữ toàn bộ state và nghiệp vụ import Đề cương hợp nhất (CLO + Chương) theo ADR 0019. */
export function createSyllabusImportController(
  deps: ISyllabusImportControllerDeps,
): ISyllabusImportController {
  const termGroups = signal<IAcademicYearGroup[]>([]);
  const importAcademicYear = signal<string | null>(null);

  const isImportModalVisible = signal(false);
  const importStep = signal<1 | 2>(1);
  const importMode = signal<ImportTemplateFormat>('xlsx');
  const importVersion = signal('');
  const importEffectiveFromTermId = signal<string | null>(null);
  const selectedFile = signal<File | null>(null);
  const selectedChaptersFile = signal<File | null>(null);
  const importPreview = signal<ISyllabusCsvImportResponse | null>(null);
  const importResult = signal<ISyllabusCsvImportResponse | null>(null);
  const importError = signal<string | null>(null);
  const importFieldErrors = signal<IApiFieldError[]>([]);
  const isImporting = signal(false);
  const isConfirmingImport = signal(false);

  const canPreviewImport = computed<boolean>(() => {
    if (!deps.getCourseId() || !importVersion().trim() || isImporting()) {
      return false;
    }
    const mainFile = selectedFile();
    if (!mainFile || mainFile.size === 0) {
      return false;
    }
    if (importMode() === 'xlsx') {
      return isXlsxFileName(mainFile.name);
    }
    const chaptersFile = selectedChaptersFile();
    return Boolean(
      chaptersFile
      && chaptersFile.size > 0
      && isCsvFileName(mainFile.name)
      && isCsvFileName(chaptersFile.name),
    );
  });

  function clearErrors(): void {
    importError.set(null);
    importFieldErrors.set([]);
  }

  function resetFilesAndPreview(): void {
    selectedFile.set(null);
    selectedChaptersFile.set(null);
    importPreview.set(null);
    importResult.set(null);
    clearErrors();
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

  function handlePrimaryFile(file: File | null): void {
    clearErrors();
    importPreview.set(null);
    importResult.set(null);
    if (!file) {
      selectedFile.set(null);
      return;
    }
    const err = validateImportFileForFormat(file, importMode());
    if (err) {
      selectedFile.set(null);
      importError.set(err);
      return;
    }
    selectedFile.set(file);
  }

  function handleChaptersFile(file: File | null): void {
    clearErrors();
    importPreview.set(null);
    importResult.set(null);
    if (!file) {
      selectedChaptersFile.set(null);
      return;
    }
    const err = validateImportFileForFormat(file, 'csv');
    if (err) {
      selectedChaptersFile.set(null);
      importError.set(err);
      return;
    }
    selectedChaptersFile.set(file);
  }

  return {
    termGroups,
    importAcademicYear,
    isImportModalVisible,
    importStep,
    importMode,
    importVersion,
    importEffectiveFromTermId,
    selectedFile,
    selectedChaptersFile,
    importPreview,
    importResult,
    importError,
    importFieldErrors,
    isImporting,
    isConfirmingImport,
    canPreviewImport,

    openImportModal(): void {
      importStep.set(1);
      importMode.set('xlsx');
      importVersion.set('');
      importAcademicYear.set(null);
      importEffectiveFromTermId.set(null);
      resetFilesAndPreview();
      loadTermGroups();
      isImportModalVisible.set(true);
    },

    setImportMode(mode: ImportTemplateFormat): void {
      if (importMode() === mode) {
        return;
      }
      importMode.set(mode);
      resetFilesAndPreview();
    },

    onImportTermChange(termId: string | null): void {
      importEffectiveFromTermId.set(termId);
    },

    onImportTermSelectionChange(sel: IAcademicYearTermSelection): void {
      importAcademicYear.set(sel.academicYear);
      importEffectiveFromTermId.set(sel.termId);
    },

    closeImportModal(): void {
      if (isImporting() || isConfirmingImport()) {
        return;
      }
      isImportModalVisible.set(false);
    },

    downloadTemplate(format: ImportTemplateFormat = 'xlsx', part?: SyllabusTemplatePart): void {
      const courseId = deps.getCourseId();
      if (!courseId) {
        return;
      }
      const resolvedPart = format === 'csv' ? (part ?? 'clos') : undefined;
      deps.syllabusSvc.downloadImportTemplate(courseId, format, resolvedPart).subscribe({
        next: blob => saveBlobAs(blob, templateDownloadFileName(format, resolvedPart)),
        error: err => {
          const userErr = toUserError(err);
          deps.alert.error(userErr.message || 'Không thể tải tệp mẫu đề cương');
        },
      });
    },

    onFileSelected(event: Event): void {
      const input = event.target as HTMLInputElement | null;
      handlePrimaryFile(input?.files?.[0] ?? null);
    },

    onSyllabusFilePicked(file: File): void {
      handlePrimaryFile(file);
    },

    onSyllabusFileCleared(): void {
      handlePrimaryFile(null);
    },

    onChaptersFileSelected(event: Event): void {
      const input = event.target as HTMLInputElement | null;
      handleChaptersFile(input?.files?.[0] ?? null);
    },

    onChaptersFilePicked(file: File): void {
      handleChaptersFile(file);
    },

    onChaptersFileCleared(): void {
      handleChaptersFile(null);
    },

    onFileValidationError(err: string | null): void {
      importError.set(err);
      importFieldErrors.set([]);
    },

    backToStep1(): void {
      clearErrors();
      importStep.set(1);
    },

    previewImportStep(): void {
      const courseId = deps.getCourseId();
      const version = importVersion().trim();
      const mode = importMode();
      const file = selectedFile();
      const chaptersFile = mode === 'csv' ? selectedChaptersFile() : null;

      if (!courseId || !version || !file) {
        const msg = mode === 'xlsx'
          ? 'Vui lòng nhập mã phiên bản đề cương và chọn tệp Excel (.xlsx).'
          : 'Vui lòng nhập mã phiên bản đề cương và chọn đủ 2 tệp CSV (CLO và Chương học).';
        importError.set(msg);
        deps.alert.warning(msg);
        return;
      }
      const mainErr = validateImportFileForFormat(file, mode);
      if (mainErr) {
        importError.set(mainErr);
        deps.alert.warning(mainErr);
        return;
      }
      if (mode === 'csv') {
        if (!chaptersFile) {
          const msg = 'Chế độ CSV bắt buộc chọn đủ cả tệp CLO (.csv) và tệp Chương học (.csv).';
          importError.set(msg);
          deps.alert.warning(msg);
          return;
        }
        const chErr = validateImportFileForFormat(chaptersFile, 'csv');
        if (chErr) {
          importError.set(chErr);
          deps.alert.warning(chErr);
          return;
        }
      }

      clearErrors();
      isImporting.set(true);
      deps.syllabusSvc
        .previewImportSyllabusCsv(
          courseId,
          version,
          file,
          importEffectiveFromTermId() ?? undefined,
          chaptersFile ?? undefined,
        )
        .subscribe({
          next: res => {
            isImporting.set(false);
            importPreview.set(res);
            importResult.set(null);
            importStep.set(2);
          },
          error: err => {
            isImporting.set(false);
            const userErr = toUserError(err);
            const msg = userErr.serverMessage ?? userErr.message;
            importError.set(msg);
            importFieldErrors.set(userErr.fieldErrors ?? []);
            deps.alert.error(msg);
          },
        });
    },

    submitImportStep(): void {
      const courseId = deps.getCourseId();
      const version = importVersion().trim();
      const mode = importMode();
      const file = selectedFile();
      const chaptersFile = mode === 'csv' ? selectedChaptersFile() : null;

      if (!courseId || !version || !file || (mode === 'csv' && !chaptersFile)) {
        deps.alert.warning('Thông tin nhập đề cương chưa đầy đủ hoặc không hợp lệ.');
        return;
      }
      clearErrors();
      isConfirmingImport.set(true);
      deps.syllabusSvc
        .importSyllabusCsv(
          courseId,
          version,
          file,
          importEffectiveFromTermId(),
          chaptersFile ?? undefined,
        )
        .subscribe({
          next: res => {
            isConfirmingImport.set(false);
            importResult.set(res);
            const cloCount = res.cloCount ?? res.clos?.length ?? 0;
            const chapterCount = res.chapterCount ?? res.chapters?.length ?? 0;
            deps.alert.success(
              `Đã nhập đề cương ${res.version || version} thành công: ${cloCount} CLO và ${chapterCount} chương.`,
            );
            deps.onImported();
          },
          error: err => {
            isConfirmingImport.set(false);
            const userErr = toUserError(err);
            const msg = userErr.serverMessage ?? userErr.message;
            importError.set(msg);
            importFieldErrors.set(userErr.fieldErrors ?? []);
            deps.alert.error(msg);
          },
        });
    },
  };
}
