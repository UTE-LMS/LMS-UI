import { computed, signal, Signal, WritableSignal } from '@angular/core';
import { IProgramCourseCsvImportResponse } from '@models/course/course.model';
import { IProgramCsvImportResponse } from '@models/program/program-version.model';
import { toUserError } from '@services/common/api-error.util';
import { ImportTemplateFormat, saveBlobAs, templateFileNameFor } from '@services/common/import-file.util';
import { CourseService } from '@services/course/course.service';
import { ProgramVersionService } from '@services/program/program-version.service';
import { ToastrService } from 'ngx-toastr';

export interface ICurriculumPreviewRow {
  code: string;
  typeLabel: string;
  capabilityLevel?: number;
  credits?: number;
  content: string;
}

export interface ICurriculumImportControllerDeps {
  versionSvc: ProgramVersionService;
  courseSvc: CourseService;
  alert: ToastrService;
  getProgramId: () => string;
  onImported: () => void;
}

export interface ICurriculumImportController {
  readonly isImportModalVisible: WritableSignal<boolean>;
  readonly importStep: WritableSignal<0 | 1 | 2>;
  readonly importVersion: WritableSignal<string>;
  readonly importApplicableCohort: WritableSignal<string>;
  readonly importDurationYears: WritableSignal<number | null>;
  readonly importTotalCredits: WritableSignal<number | null>;
  readonly importMode: WritableSignal<ImportTemplateFormat>;
  readonly fileError: WritableSignal<string | null>;
  readonly selectedFile: WritableSignal<File | null>;
  readonly isImporting: WritableSignal<boolean>;
  readonly importResult: WritableSignal<IProgramCsvImportResponse | null>;
  readonly createdProgramVersionId: WritableSignal<string>;
  readonly selectedCoursesFile: WritableSignal<File | null>;
  readonly isImportingCourses: WritableSignal<boolean>;
  readonly coursesImportResult: WritableSignal<IProgramCourseCsvImportResponse | null>;
  readonly previewRows: Signal<ICurriculumPreviewRow[]>;
  setImportMode(mode: ImportTemplateFormat): void;
  openImportModal(): void;
  closeImportModal(): void;
  downloadImportTemplate(format?: ImportTemplateFormat): void;
  onFileSelected(event: Event): void;
  onProgramFilePicked(file: File): void;
  submitPreview(): void;
  submitImport(): void;
  downloadCoursesImportTemplate(format?: ImportTemplateFormat): void;
  onCoursesFileSelected(event: Event): void;
  onCoursesFilePicked(file: File): void;
  onCoursesFileCleared(): void;
  submitCoursesImport(): void;
  finishImportModal(): void;
}

/** Tạo controller giữ toàn bộ state và nghiệp vụ wizard import 3 bước phiên bản CTĐT. */
export function createCurriculumImportController(
  deps: ICurriculumImportControllerDeps,
): ICurriculumImportController {
  const isImportModalVisible = signal(false);
  const importStep = signal<0 | 1 | 2>(0);
  const importVersion = signal('');
  const importApplicableCohort = signal('');
  const importDurationYears = signal<number | null>(null);
  const importTotalCredits = signal<number | null>(null);
  const importMode = signal<ImportTemplateFormat>('xlsx');
  const fileError = signal<string | null>(null);
  const selectedFile = signal<File | null>(null);
  const isImporting = signal(false);
  const importResult = signal<IProgramCsvImportResponse | null>(null);
  const createdProgramVersionId = signal<string>('');
  const selectedCoursesFile = signal<File | null>(null);
  const isImportingCourses = signal(false);
  const coursesImportResult = signal<IProgramCourseCsvImportResponse | null>(null);

  const previewRows = computed<ICurriculumPreviewRow[]>(() => {
    const res = importResult();
    if (!res) {
      return [];
    }
    const rows: ICurriculumPreviewRow[] = [];

    (res.plos || []).forEach(raw => {
      const item = raw as Record<string, unknown>;
      const rawContent = item['contentSummary'] ?? item['contentOriginal'] ?? item['content'];
      rows.push({
        code: typeof item['code'] === 'string' ? item['code'] : '-',
        typeLabel: 'PLO',
        capabilityLevel:
          typeof item['capabilityLevel'] === 'number'
            ? item['capabilityLevel']
            : typeof item['capabilityLevelRaw'] === 'number'
              ? item['capabilityLevelRaw']
              : undefined,
        content: typeof rawContent === 'string' ? rawContent : '-',
      });
    });

    (res.pis || []).forEach(raw => {
      const item = raw as Record<string, unknown>;
      const rawContent = item['contentShort'] ?? item['contentOriginal'] ?? item['content'];
      rows.push({
        code: typeof item['code'] === 'string' ? item['code'] : '-',
        typeLabel: 'PI',
        capabilityLevel:
          typeof item['capabilityLevel'] === 'number'
            ? item['capabilityLevel']
            : typeof item['capabilityLevelRaw'] === 'number'
              ? item['capabilityLevelRaw']
              : undefined,
        content: typeof rawContent === 'string' ? rawContent : '-',
      });
    });

    return rows;
  });

  function buildImportMetadata(): {
    totalCredits: number | null;
    durationYears: number | null;
    applicableCohort: string | null;
  } {
    const rawCredits = importTotalCredits();
    const rawYears = importDurationYears();
    const totalCredits =
      rawCredits !== null && String(rawCredits).trim() !== '' && !Number.isNaN(Number(rawCredits))
        ? Number(rawCredits)
        : null;
    const durationYears =
      rawYears !== null && String(rawYears).trim() !== '' && !Number.isNaN(Number(rawYears))
        ? Number(rawYears)
        : null;
    const cleanCohort = importApplicableCohort().trim();
    return {
      totalCredits,
      durationYears,
      applicableCohort: cleanCohort || null,
    };
  }

  return {
    isImportModalVisible,
    importStep,
    importVersion,
    importApplicableCohort,
    importDurationYears,
    importTotalCredits,
    importMode,
    fileError,
    selectedFile,
    isImporting,
    importResult,
    createdProgramVersionId,
    selectedCoursesFile,
    isImportingCourses,
    coursesImportResult,
    previewRows,

    setImportMode(mode: ImportTemplateFormat): void {
      if (importMode() !== mode) {
        importMode.set(mode);
        fileError.set(null);
        selectedFile.set(null);
      }
    },

    openImportModal(): void {
      importStep.set(0);
      importMode.set('xlsx');
      fileError.set(null);
      importVersion.set('');
      importApplicableCohort.set('');
      importDurationYears.set(null);
      importTotalCredits.set(null);
      selectedFile.set(null);
      importResult.set(null);
      createdProgramVersionId.set('');
      selectedCoursesFile.set(null);
      isImportingCourses.set(false);
      coursesImportResult.set(null);
      isImportModalVisible.set(true);
    },

    closeImportModal(): void {
      isImportModalVisible.set(false);
    },

    downloadImportTemplate(format: ImportTemplateFormat = 'csv'): void {
      deps.versionSvc.downloadImportTemplate(format).subscribe({
        next: blob => saveBlobAs(blob, templateFileNameFor('program-version-template.csv', format)),
        error: () => {
          deps.alert.error('Không thể tải tệp mẫu');
        },
      });
    },

    onFileSelected(event: Event): void {
      const input = event.target as HTMLInputElement;
      selectedFile.set(input.files?.[0] ?? null);
    },

    onProgramFilePicked(file: File): void {
      selectedFile.set(file);
    },

    submitPreview(): void {
      const ver = importVersion().trim();
      const file = selectedFile();
      if (!ver || !file) {
        deps.alert.warning('Vui lòng nhập tên phiên bản và chọn tệp import');
        return;
      }
      const metadata = buildImportMetadata();
      if (metadata.totalCredits !== null && metadata.totalCredits < 0) {
        deps.alert.warning('Tổng tín chỉ không được âm');
        return;
      }
      if (metadata.durationYears !== null && metadata.durationYears < 0) {
        deps.alert.warning('Thời gian đào tạo không được âm');
        return;
      }
      if (metadata.applicableCohort && metadata.applicableCohort.length > 50) {
        deps.alert.warning('Khóa đào tạo tối đa 50 ký tự');
        return;
      }
      isImporting.set(true);
      deps.versionSvc.previewImportProgramCsv(deps.getProgramId(), ver, file, metadata).subscribe({
        next: res => {
          isImporting.set(false);
          importResult.set(res);
          importStep.set(1);
        },
        error: err => {
          isImporting.set(false);
          deps.alert.error(toUserError(err).message);
        },
      });
    },

    submitImport(): void {
      const ver = importVersion().trim();
      const file = selectedFile();
      if (!ver || !file) {
        return;
      }
      const metadata = buildImportMetadata();
      isImporting.set(true);
      deps.versionSvc.importProgramCsv(deps.getProgramId(), ver, file, metadata).subscribe({
        next: res => {
          isImporting.set(false);
          importResult.set(res);
          createdProgramVersionId.set(res.programVersionId ?? '');
          selectedCoursesFile.set(null);
          coursesImportResult.set(null);
          importStep.set(2);
          deps.alert.success(
            `Đã nhập PLO/PI cho phiên bản CTĐT ${res.version} (Đang áp dụng). Vui lòng tiếp tục nhập Khung học phần để hoàn tất.`,
          );
          deps.onImported();
        },
        error: err => {
          isImporting.set(false);
          deps.alert.error(toUserError(err).message);
        },
      });
    },

    downloadCoursesImportTemplate(format: ImportTemplateFormat = 'csv'): void {
      const pvId = createdProgramVersionId();
      if (!pvId) {
        return;
      }
      deps.courseSvc.downloadProgramCoursesImportTemplate(pvId, format).subscribe({
        next: blob => saveBlobAs(blob, templateFileNameFor('program-courses-template.csv', format)),
        error: err => {
          deps.alert.error(toUserError(err).message);
        },
      });
    },

    onCoursesFileSelected(event: Event): void {
      const input = event.target as HTMLInputElement;
      const file = input.files?.[0] ?? null;
      selectedCoursesFile.set(file);
      coursesImportResult.set(null);
    },

    onCoursesFilePicked(file: File): void {
      selectedCoursesFile.set(file);
      coursesImportResult.set(null);
    },

    onCoursesFileCleared(): void {
      selectedCoursesFile.set(null);
      coursesImportResult.set(null);
    },

    submitCoursesImport(): void {
      const pvId = createdProgramVersionId();
      const file = selectedCoursesFile();
      if (!pvId || !file) {
        deps.alert.warning('Vui lòng chọn tệp khung học phần (.csv hoặc .xlsx)');
        return;
      }
      isImportingCourses.set(true);
      deps.courseSvc.importProgramCoursesCsv(pvId, file).subscribe({
        next: res => {
          isImportingCourses.set(false);
          coursesImportResult.set(res);
          deps.alert.success(
            `Đã nhập khung học phần: ${res.importedCount} thêm mới, ${res.updatedCount} cập nhật.`,
          );
        },
        error: err => {
          isImportingCourses.set(false);
          deps.alert.error(toUserError(err).message);
        },
      });
    },

    finishImportModal(): void {
      isImportModalVisible.set(false);
    },
  };
}
