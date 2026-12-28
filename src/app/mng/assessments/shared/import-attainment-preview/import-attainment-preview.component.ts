import { DecimalPipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, DestroyRef, inject, input, OnInit, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { PLACEHOLDER } from '@constants/measurement-display.constant';
import { IAssessmentAttainmentByClo } from '@models/assessment/assessment.model';
import { IImportAttainmentPreview } from '@models/assessment/score-import.model';
import { IUserError } from '@models/common/user-error.model';
import { ScoreImportService } from '@services/assessment/score-import.service';
import { toUserError } from '@services/common/api-error.util';
import { ErrorStateComponent } from '@widget/error-state/error-state.component';

/**
 * Mức đạt CLO dự kiến của lô điểm đã kiểm tra và chưa xác nhận (ADR 0028).
 * Mọi số liệu do backend tính; component chỉ hiển thị, luôn kèm mẫu số và nhãn "Dự kiến, chưa lưu".
 */
@Component({
  selector: 'app-import-attainment-preview',
  imports: [DecimalPipe, ErrorStateComponent],
  templateUrl: './import-attainment-preview.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ImportAttainmentPreviewComponent implements OnInit {
  private readonly scoreImportSvc = inject(ScoreImportService);
  private readonly destroyRef = inject(DestroyRef);

  readonly batchId = input.required<string>();

  protected readonly placeholder = PLACEHOLDER;

  readonly loading = signal(false);
  readonly error = signal<IUserError | null>(null);
  readonly preview = signal<IImportAttainmentPreview | null>(null);

  protected readonly currentByCloId = computed<ReadonlyMap<string, IAssessmentAttainmentByClo>>(
    () => new Map((this.preview()?.current?.byClo ?? []).map(c => [c.cloId, c])),
  );

  ngOnInit(): void {
    this.load();
  }

  load(): void {
    this.loading.set(true);
    this.error.set(null);
    this.scoreImportSvc
      .getAttainmentPreview(this.batchId())
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: preview => {
          this.preview.set(preview);
          this.loading.set(false);
        },
        error: (err: unknown) => {
          this.error.set(toUserError(err));
          this.loading.set(false);
        },
      });
  }
}
