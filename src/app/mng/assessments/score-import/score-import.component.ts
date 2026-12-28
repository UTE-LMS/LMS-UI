import { CommonModule } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, inject, input, OnInit, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { SystemConstant } from '@constants/system.constant';
import { UrlConstant } from '@constants/url.constant';
import { IAssessment } from '@models/assessment/assessment.model';
import {
  IImportBatch,
  IImportRowError,
  ImportSourceSystem,
  ReimportPolicy,
} from '@models/assessment/score-import.model';
import { ISection } from '@models/course/section.model';
import { AssessmentService } from '@services/assessment/assessment.service';
import { ScoreImportService } from '@services/assessment/score-import.service';
import { AuthService } from '@services/auth/auth.service';
import { toUserError } from '@services/common/api-error.util';
import { BreadcrumbService, buildAssessmentBreadcrumbParents } from '@services/common/breadcrumb.service';
import {
  ImportTemplateFormat, importFileNameError, isXlsxFileName, saveBlobAs, templateFileNameFor,
} from '@services/common/import-file.util';
import { SectionService } from '@services/course/section.service';
import { ActionDockComponent } from '@widget/action-dock/action-dock.component';
import { AlertBannerComponent } from '@widget/alert-banner/alert-banner.component';
import { ImportFilePickerComponent } from '@widget/import-file-picker/import-file-picker.component';
import { ImportFilePreviewComponent } from '@widget/import-file-preview/import-file-preview.component';
import { StatCardComponent } from '@widget/stat-card/stat-card.component';
import { ImportAttainmentPreviewComponent } from '../shared/import-attainment-preview/import-attainment-preview.component';
import { NzButtonModule } from 'ng-zorro-antd/button';
import { NzSelectModule } from 'ng-zorro-antd/select';
import { NzTableModule } from 'ng-zorro-antd/table';
import { ToastrService } from 'ngx-toastr';
import { catchError, of } from 'rxjs';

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
    ImportAttainmentPreviewComponent,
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
  private readonly router = inject(Router);
  private readonly toastr = inject(ToastrService);
  private readonly breadcrumbSvc = inject(BreadcrumbService);

  protected readonly urlConst = UrlConstant.ROUTE.MANAGEMENT;
  protected readonly reasonMaxLength = OVERWRITE_REASON_MAX_LENGTH;

  readonly roles = signal<string[]>([]);
  readonly currentUserId = signal<string>('');
  readonly assessment = signal<IAssessment | null>(null);
  readonly section = signal<ISection | null>(null);
  readonly currentBatch = signal<IImportBatch | null>(null);
  readonly errors = signal<IImportRowError[]>([]);
  readonly file = signal<File | null>(null);
  readonly reimportPolicy = signal<ReimportPolicy>('REJECT_ON_CONFLICT');
  readonly overwriteReason = signal<string>('');
  readonly sourceSystem = signal<ImportSourceSystem>('CSV');
  readonly isDownloadingTemplate = signal<boolean>(false);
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
      return 'Chỉ cho phép nhập/sửa điểm khi bài đánh giá đã khóa cấu trúc.';
    }
    if (sec?.status === 'LOCKED') {
      return 'Lớp học phần đã khóa sổ điểm, không cho phép nhập hoặc sửa điểm.';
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
    this.assessmentSvc.getAssessment(this.id()).subscribe({
      next: (a: IAssessment) => {
        this.assessment.set(a);
        this.breadcrumbSvc.setParents(buildAssessmentBreadcrumbParents(a, true));
        if (a.sectionId) {
          // Đợt 2: chỉ còn assessment -> section; trạng thái học kỳ không chặn nhập/sửa điểm.
          this.sectionSvc.getSection(a.sectionId).pipe(
            catchError(() => of(null)),
          ).subscribe(sec => {
            this.section.set(sec);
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
    this.sourceSystem.set(isXlsxFileName(selectedFile.name) ? 'EXCEL' : 'CSV');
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

    this.isSubmitting.set(true);
    this.errorMessage.set(null);

    this.scoreImportSvc
      .createBatch(
        currentAss.sectionId,
        currentAss.id,
        currentFile,
        undefined,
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
            'Đã cập nhật điểm thành công. Mức đạt CLO của bài kiểm tra đã được tính lại; vui lòng tính toán lại đo lường để cập nhật các báo cáo CLO/PI/PLO tổng hợp.',
          );
        } else {
          this.toastr.success('Đã xác nhận và ghi nhận điểm thành công. Mức đạt CLO của bài kiểm tra đã được tính tự động!');
        }
        this.router.navigate([this.urlConst.ASSESSMENT_DETAIL(this.id())], { queryParams: { tab: 'attainment' } });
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
