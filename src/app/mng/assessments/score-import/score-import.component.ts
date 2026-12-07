import { CommonModule } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, inject, input, OnInit, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { SystemConstant } from '@constants/system.constant';
import { UrlConstant } from '@constants/url.constant';
import { IAssessment } from '@models/assessment/assessment.model';
import {
  IImportBatch,
  IImportColumnMapping,
  IImportRowError,
  ImportSourceSystem,
  ReimportPolicy,
} from '@models/assessment/score-import.model';
import { ISection } from '@models/course/section.model';
import { ITerm } from '@models/course/term.model';
import { AssessmentService } from '@services/assessment/assessment.service';
import { ScoreImportService } from '@services/assessment/score-import.service';
import { AuthService } from '@services/auth/auth.service';
import { toUserError } from '@services/common/api-error.util';
import {
  ImportTemplateFormat, importFileNameError, isXlsxFileName, saveBlobAs, templateFileNameFor,
} from '@services/common/import-file.util';
import { SectionService } from '@services/course/section.service';
import { TermService } from '@services/course/term.service';
import { ActionDockComponent } from '@widget/action-dock/action-dock.component';
import { AlertBannerComponent } from '@widget/alert-banner/alert-banner.component';
import { ImportFilePickerComponent } from '@widget/import-file-picker/import-file-picker.component';
import { ImportFilePreviewComponent } from '@widget/import-file-preview/import-file-preview.component';
import { StatCardComponent } from '@widget/stat-card/stat-card.component';
import { NzButtonModule } from 'ng-zorro-antd/button';
import { NzSelectModule } from 'ng-zorro-antd/select';
import { NzTableModule } from 'ng-zorro-antd/table';
import { ToastrService } from 'ngx-toastr';
import { catchError, finalize, of, switchMap } from 'rxjs';

export type ScoreImportStep = 'UPLOAD' | 'PREVIEW';

export const OVERWRITE_REASON_MAX_LENGTH = 500;

@Component({
  selector: 'app-score-import',
  templateUrl: './score-import.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    CommonModule,
    FormsModule,
    RouterLink,
    NzButtonModule,
    NzSelectModule,
    NzTableModule,
    ActionDockComponent,
    AlertBannerComponent,
    ImportFilePickerComponent,
    ImportFilePreviewComponent,
    StatCardComponent,
  ],
})
export class ScoreImportComponent implements OnInit {
  readonly id = input.required<string>();

  private readonly assessmentSvc = inject(AssessmentService);
  private readonly scoreImportSvc = inject(ScoreImportService);
  private readonly authSvc = inject(AuthService);
  private readonly sectionSvc = inject(SectionService);
  private readonly termSvc = inject(TermService);
  private readonly router = inject(Router);
  private readonly toastr = inject(ToastrService);

  protected readonly urlConst = UrlConstant.ROUTE.MANAGEMENT;
  protected readonly reasonMaxLength = OVERWRITE_REASON_MAX_LENGTH;

  readonly roles = signal<string[]>([]);
  readonly currentUserId = signal<string>('');
  readonly assessment = signal<IAssessment | null>(null);
  readonly section = signal<ISection | null>(null);
  readonly term = signal<ITerm | null>(null);
  readonly currentBatch = signal<IImportBatch | null>(null);
  readonly errors = signal<IImportRowError[]>([]);
  readonly file = signal<File | null>(null);
  readonly csvHeaders = signal<string[]>([]);
  readonly studentColumn = signal<string>('studentCode');
  readonly reimportPolicy = signal<ReimportPolicy>('REJECT_ON_CONFLICT');
  readonly overwriteReason = signal<string>('');
  readonly sourceSystem = signal<ImportSourceSystem>('CSV');
  readonly isTemplateFormat = signal<boolean>(false);
  readonly isDownloadingTemplate = signal<boolean>(false);
  readonly isReadingHeaders = signal<boolean>(false);
  readonly itemMappings = signal<{
    column: string;
    itemId: string;
    itemCode: string;
    cloId?: string;
    maxScore?: number;
    multiClo?: boolean;
  }[]>([]);
  readonly isLoading = signal<boolean>(false);
  readonly isSubmitting = signal<boolean>(false);
  readonly step = signal<ScoreImportStep>('UPLOAD');
  readonly errorMessage = signal<string | null>(null);

  readonly isOverwritePolicy = computed(() => this.reimportPolicy() === 'OVERWRITE');
  readonly reasonLength = computed(() => this.overwriteReason().length);
  readonly isReasonValid = computed(() => {
    if (!this.isOverwritePolicy()) {
      return true;
    }
    const raw = this.overwriteReason();
    return raw.trim().length > 0 && raw.length <= OVERWRITE_REASON_MAX_LENGTH;
  });

  readonly importBlockReason = computed<string | null>(() => {
    const roles = this.roles();
    const isAdmin = roles.includes(SystemConstant.ROLE.ADMIN);
    const isLecturer = roles.includes(SystemConstant.ROLE.LECTURER);
    if (!isAdmin && !isLecturer) {
      return 'Chỉ quản trị viên hoặc giảng viên phụ trách lớp học phần mới có quyền nhập hoặc ghi đè điểm.';
    }
    const sec = this.section();
    const userId = this.currentUserId();
    if (!isAdmin && sec && userId && !sec.lecturerIds.includes(userId)) {
      return 'Chỉ giảng viên trực tiếp phụ trách lớp học phần này mới có quyền nhập hoặc ghi đè điểm.';
    }
    const a = this.assessment();
    if (a && a.status !== 'LOCKED' && a.status !== 'SCORE_ENTERED') {
      return 'Chỉ cho phép nhập/sửa điểm khi bài đánh giá đã khóa cấu trúc (LOCKED hoặc SCORE_ENTERED).';
    }
    if (sec?.status === 'LOCKED') {
      return 'Lớp học phần đã khóa điểm (LOCKED), không cho phép nhập hoặc sửa điểm.';
    }
    const t = this.term();
    if (t?.status === 'SCORE_LOCKED') {
      return 'Học kỳ đã khóa điểm (SCORE_LOCKED), không cho phép nhập hoặc sửa điểm.';
    }
    if (t?.status === 'CLOSED') {
      return 'Học kỳ đã đóng (CLOSED), không cho phép nhập hoặc sửa điểm.';
    }
    if (sec?.syllabusStatus === 'ARCHIVED') {
      return 'Đề cương đã bị khóa (ARCHIVED), không cho phép nhập hoặc sửa điểm.';
    }
    return null;
  });

  readonly canImportScores = computed(() => this.importBlockReason() === null);
  readonly canUploadAndValidate = computed(
    () => this.canImportScores() && !!this.file() && this.isReasonValid() && !this.isSubmitting(),
  );

  ngOnInit(): void {
    this.roles.set(this.authSvc.getRoles());
    this.currentUserId.set(this.authSvc.getUserId());
    this.loadAssessment();
  }

  loadAssessment(): void {
    this.isLoading.set(true);
    this.errorMessage.set(null);
    this.section.set(null);
    this.term.set(null);
    this.assessmentSvc.getAssessment(this.id()).subscribe({
      next: (a: IAssessment) => {
        this.assessment.set(a);
        this.initItemMappings(a);
        if (a.sectionId) {
          this.sectionSvc.getSection(a.sectionId).pipe(
            catchError(() => of(null)),
            switchMap(sec => {
              this.section.set(sec);
              return sec?.termId
                ? this.termSvc.getTermById(sec.termId).pipe(catchError(() => of(null)))
                : of(null);
            }),
          ).subscribe(t => {
            this.term.set(t);
            this.isLoading.set(false);
          });
        } else {
          this.isLoading.set(false);
        }
      },
      error: (err: unknown) => {
        this.isLoading.set(false);
        this.errorMessage.set(this.extractErrorMessage(err));
      },
    });
  }

  private initItemMappings(a: IAssessment): void {
    const mappings: {
      column: string;
      itemId: string;
      itemCode: string;
      cloId?: string;
      maxScore?: number;
      multiClo?: boolean;
    }[] = [];

    for (const item of a.items ?? []) {
      const itemId = item.id ?? item.code;
      const outcomes = item.outcomeMappings ?? [];
      if (outcomes.length > 0) {
        const multiClo = outcomes.length > 1;
        for (const om of outcomes) {
          mappings.push({
            column: '',
            itemId,
            itemCode: item.code,
            cloId: om.cloId,
            maxScore: om.maxScore,
            multiClo,
          });
        }
      } else {
        mappings.push({
          column: '',
          itemId,
          itemCode: item.code,
        });
      }
    }
    this.itemMappings.set(mappings);
  }

  downloadTemplateCsv(format: ImportTemplateFormat = 'csv'): void {
    const currentAss = this.assessment();
    if (!currentAss) {
      return;
    }
    this.isDownloadingTemplate.set(true);
    this.errorMessage.set(null);
    this.scoreImportSvc.downloadTemplateCsv(currentAss.id, format).subscribe({
      next: (blob: Blob) => {
        this.isDownloadingTemplate.set(false);
        saveBlobAs(blob, templateFileNameFor(`${currentAss.code || 'assessment'}-scores-template.csv`, format));
      },
      error: (err: unknown) => {
        this.isDownloadingTemplate.set(false);
        this.errorMessage.set(this.extractErrorMessage(err));
      },
    });
  }

  onReimportPolicyChange(policy: ReimportPolicy): void {
    this.reimportPolicy.set(policy);
    this.errorMessage.set(null);
  }

  onFileChange(event: Event): void {
    const inputEl = event.target as HTMLInputElement;
    if (!inputEl.files || inputEl.files.length === 0) {
      return;
    }
    this.processSelectedFile(inputEl.files[0]);
  }

  onFilePicked(selectedFile: File): void {
    this.processSelectedFile(selectedFile);
  }

  onFileCleared(): void {
    this.file.set(null);
    this.csvHeaders.set([]);
    this.errorMessage.set(null);
  }

  private processSelectedFile(selectedFile: File): void {
    const block = this.importBlockReason();
    if (block) {
      this.errorMessage.set(block);
      return;
    }
    const nameError = importFileNameError(selectedFile.name);
    if (nameError) {
      this.errorMessage.set(nameError);
      return;
    }
    this.file.set(selectedFile);
    this.errorMessage.set(null);

    if (isXlsxFileName(selectedFile.name)) {
      // Trình duyệt không đọc được .xlsx nên nhờ API đọc dòng tiêu đề
      this.sourceSystem.set('EXCEL');
      this.readHeadersFromServer(selectedFile);
      return;
    }
    this.sourceSystem.set('CSV');

    // Đọc header của CSV để tự động ánh xạ (loại bỏ UTF-8 BOM nếu có)
    const reader = new FileReader();
    reader.onload = e => {
      const text = (e.target?.result as string) ?? '';
      const firstLine = (text.split(/\r?\n/)[0] ?? '').replace(/^\uFEFF/, '');
      const headers = firstLine
        .split(',')
        .map(h => h.trim().replace(/^"|"$/g, ''))
        .filter(h => h.length > 0);

      this.csvHeaders.set(headers);
      this.autoMapHeaders(headers);
    };
    reader.readAsText(selectedFile, 'UTF-8');
  }

  private readHeadersFromServer(selectedFile: File): void {
    const currentAss = this.assessment();
    if (!currentAss?.sectionId) {
      this.file.set(null);
      this.errorMessage.set('Thiếu thông tin lớp học phần');
      return;
    }
    this.isReadingHeaders.set(true);
    this.scoreImportSvc.previewFile(currentAss.sectionId, currentAss.id, selectedFile).pipe(
      finalize(() => this.isReadingHeaders.set(false)),
    ).subscribe({
      next: preview => {
        this.csvHeaders.set(preview.headers);
        this.autoMapHeaders(preview.headers);
      },
      error: (err: unknown) => {
        this.file.set(null);
        this.csvHeaders.set([]);
        this.errorMessage.set(this.extractErrorMessage(err));
      },
    });
  }

  private autoMapHeaders(headers: string[]): void {
    // Tìm cột MSSV (mặc định studentCode)
    const foundStudentCol = headers.find(h => /^(studentcode|student_code|mssv|ma_sv|masv|id)$/i.test(h));
    if (foundStudentCol) {
      this.studentColumn.set(foundStudentCol);
    } else if (headers.length > 0) {
      this.studentColumn.set(headers[0]);
    }

    const templateCols = headers.filter(h => / - .+ \(Max:\s*[\d.]+\)$/i.test(h));
    const looksLikeTemplate =
      (foundStudentCol?.toLowerCase() === 'studentcode' || foundStudentCol?.toLowerCase() === 'masv')
      && templateCols.length >= this.itemMappings().length && templateCols.length > 0;
    this.isTemplateFormat.set(looksLikeTemplate);

    // Tự động map các câu hỏi (theo cặp item + CLO nếu dùng tệp mẫu)
    const usedHeaders = new Set<string>();
    const currentMappings = this.itemMappings();
    const updated = currentMappings.map(m => {
      const lowerCode = m.itemCode.toLowerCase();
      const matched = headers.find(h => {
        if (usedHeaders.has(h)) {
          return false;
        }
        const lowerH = h.toLowerCase();
        if (lowerH.startsWith(`${lowerCode} - `)) {
          if (m.maxScore !== undefined && lowerH.includes('(max:')) {
            return lowerH.includes(`(max: ${m.maxScore})`) || lowerH.includes(`(max: ${Number(m.maxScore)})`);
          }
          return true;
        }
        return (
          lowerH === lowerCode ||
          lowerH.includes(lowerCode) ||
          (m.itemCode.replace(/[^0-9]/g, '').length > 0 &&
            h.replace(/[^0-9]/g, '') === m.itemCode.replace(/[^0-9]/g, ''))
        );
      });
      if (matched) {
        usedHeaders.add(matched);
      }
      return {
        ...m,
        column: matched ?? '',
      };
    });
    this.itemMappings.set(updated);
  }

  uploadAndValidate(): void {
    const block = this.importBlockReason();
    if (block) {
      this.errorMessage.set(block);
      return;
    }
    const currentFile = this.file();
    const currentAss = this.assessment();
    if (!currentFile || !currentAss?.sectionId) {
      this.errorMessage.set('Thiếu thông tin tệp hoặc lớp học phần');
      return;
    }

    const policy = this.reimportPolicy();
    let trimmedReason: string | undefined;
    if (policy === 'OVERWRITE') {
      const rawReason = this.overwriteReason();
      const cleaned = rawReason.trim();
      if (!cleaned) {
        this.errorMessage.set('Vui lòng nhập lý do ghi đè điểm.');
        return;
      }
      if (rawReason.length > OVERWRITE_REASON_MAX_LENGTH) {
        this.errorMessage.set(`Lý do ghi đè điểm không được vượt quá ${OVERWRITE_REASON_MAX_LENGTH} ký tự.`);
        return;
      }
      trimmedReason = cleaned;
    }

    let columnMapping: IImportColumnMapping | undefined;
    if (!this.isTemplateFormat()) {
      const unmapped = this.itemMappings().find(m => !m.column);
      if (unmapped) {
        this.errorMessage.set(`Vui lòng chọn cột trong tệp cho câu "${unmapped.itemCode}"`);
        return;
      }

      columnMapping = {
        studentColumn: this.studentColumn(),
        items: this.itemMappings().map(m => ({
          column: m.column,
          item: m.itemId,
          ...(m.cloId ? { cloId: m.cloId } : {}),
        })),
      };
    }

    this.isSubmitting.set(true);
    this.errorMessage.set(null);

    this.scoreImportSvc
      .createBatch(
        currentAss.sectionId,
        currentAss.id,
        currentFile,
        columnMapping,
        policy,
        this.sourceSystem(),
        trimmedReason,
      )
      .subscribe({
        next: (batch: IImportBatch) => {
          // Tự động kích hoạt validate batch
          this.scoreImportSvc.validateBatch(batch.id).subscribe({
            next: (validatedBatch: IImportBatch) => {
              this.currentBatch.set(validatedBatch);
              this.isSubmitting.set(false);
              this.step.set('PREVIEW');

              if (validatedBatch.status === 'HAS_ERRORS') {
                this.loadErrors(validatedBatch.id);
              }
            },
            error: (err: unknown) => {
              this.isSubmitting.set(false);
              this.errorMessage.set(this.extractErrorMessage(err));
            },
          });
        },
        error: (err: unknown) => {
          this.isSubmitting.set(false);
          this.errorMessage.set(this.extractErrorMessage(err));
        },
      });
  }

  loadErrors(batchId: string): void {
    this.scoreImportSvc.getErrors(batchId, 0, 100).subscribe({
      next: page => {
        this.errors.set(page.content);
      },
    });
  }

  confirmImport(): void {
    const block = this.importBlockReason();
    if (block) {
      this.errorMessage.set(block);
      return;
    }
    const batch = this.currentBatch();
    if (batch?.status !== 'VALIDATED') {
      return;
    }

    this.isSubmitting.set(true);
    this.errorMessage.set(null);
    this.scoreImportSvc.confirmBatch(batch.id).subscribe({
      next: confirmed => {
        this.isSubmitting.set(false);
        const appliedPolicy = confirmed.reimportPolicy ?? batch.reimportPolicy ?? this.reimportPolicy();
        if (appliedPolicy === 'OVERWRITE') {
          this.toastr.success(
            'Đã ghi đè điểm và ghi nhật ký kiểm toán. Các lượt đo lường chuẩn đầu ra trước đó của lớp đã được đánh dấu dữ liệu cũ — vui lòng chạy lại đo lường để cập nhật báo cáo.',
          );
        } else {
          this.toastr.success('Đã xác nhận và ghi nhận điểm thành công vào bài đánh giá!');
        }
        this.router.navigate([this.urlConst.ASSESSMENT_DETAIL(this.id())]);
      },
      error: (err: unknown) => {
        this.isSubmitting.set(false);
        this.errorMessage.set(this.extractErrorMessage(err));
      },
    });
  }

  private extractErrorMessage(err: unknown): string {
    const userErr = toUserError(err);
    return userErr.serverMessage ?? userErr.message;
  }

  cancelBatch(): void {
    const batch = this.currentBatch();
    if (!batch) {
      this.step.set('UPLOAD');
      return;
    }

    this.isSubmitting.set(true);
    this.scoreImportSvc.rollbackBatch(batch.id).subscribe({
      next: () => {
        this.isSubmitting.set(false);
        this.currentBatch.set(null);
        this.errors.set([]);
        this.file.set(null);
        this.step.set('UPLOAD');
        this.toastr.info('Đã hủy bỏ lô nhập điểm');
      },
      error: () => {
        this.isSubmitting.set(false);
        this.step.set('UPLOAD');
      },
    });
  }
}
