import { CommonModule } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { ChangeDetectionStrategy, Component, computed, inject, input, model, effect, signal } from '@angular/core';
import {
  RESULT_LEVEL_LABEL,
  RESULT_STATUS_LABEL,
  TRACE_SOURCE_LABEL,
} from '@constants/analytics-display.constant';
import { IStatusDisplay } from '@models/common/status-display.model';
import {
  IScoreTraceResponse,
  IStudentResultTraceResponse,
} from '@models/measurement/measurement.model';
import { buildReadError, isSafeMessage, toApiError } from '@services/common/api-error.util';
import { ReportService } from '@services/measurement/report.service';
import { DisplayChipComponent } from '@widget/display-chip/display-chip.component';
import { ErrorStateComponent } from '@widget/error-state/error-state.component';
import { NzButtonModule } from 'ng-zorro-antd/button';
import { NzDescriptionsModule } from 'ng-zorro-antd/descriptions';
import { NzModalModule } from 'ng-zorro-antd/modal';
import { NzSpinModule } from 'ng-zorro-antd/spin';
import { NzTableModule } from 'ng-zorro-antd/table';
import { NzTagModule } from 'ng-zorro-antd/tag';

@Component({
  selector: 'app-trace-modal',
  imports: [
    CommonModule,
    NzModalModule,
    NzTableModule,
    NzTagModule,
    NzButtonModule,
    NzSpinModule,
    DisplayChipComponent,
    ErrorStateComponent,
    NzDescriptionsModule,
  ],
  templateUrl: './trace-modal.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class TraceModalComponent {
  private readonly reportSvc = inject(ReportService);

  protected readonly levelLabel = RESULT_LEVEL_LABEL;
  protected readonly resultStatusLabel = RESULT_STATUS_LABEL;
  protected readonly sourceLabel = TRACE_SOURCE_LABEL;

  protected nodeStatusChip(node: IStudentResultTraceResponse): IStatusDisplay {
    if (node.status === 'COMPUTED') {
      const pct = ((node.value ?? 0) * 100).toFixed(1);
      return node.passed
        ? {
          label: `${pct}% (Đạt)`,
          description: 'Kết quả đã tính và đạt ngưỡng.',
          icon: 'fa-circle-check',
          tone: 'success',
          lineStyle: 'solid',
        }
        : {
          label: `${pct}% (Chưa đạt)`,
          description: 'Kết quả đã tính nhưng chưa đạt ngưỡng.',
          icon: 'fa-circle-xmark',
          tone: 'danger',
          lineStyle: 'dotted',
        };
    }
    return {
      label: this.resultStatusLabel[node.status] || node.status,
      description: 'Kết quả chưa đủ điều kiện tính toán.',
      icon: 'fa-triangle-exclamation',
      tone: 'warning',
      lineStyle: 'dashed',
    };
  }

  readonly visible = model<boolean>(false);
  readonly studentResultId = input<string | null>(null);

  readonly loading = signal(false);
  readonly error = signal<string | null>(null);
  readonly isForbidden = signal(false);
  protected readonly traceUserError = computed(() => {
    const errMsg = this.error();
    if (!errMsg) {
      return null;
    }
    return buildReadError(errMsg, {
      kind: this.isForbidden() ? 'FORBIDDEN' : 'SERVER',
      title: this.isForbidden() ? 'Không có quyền truy vết' : 'Không thể truy vết',
      retryable: false,
    });
  });
  readonly traceChain = signal<IStudentResultTraceResponse[]>([]);
  readonly scoreTrace = signal<IScoreTraceResponse | null>(null);

  constructor() {
    effect(() => {
      const isOpen = this.visible();
      const id = this.studentResultId();
      if (isOpen && id) {
        this.loadInitialTrace(id);
      }
    });
  }

  private loadInitialTrace(id: string): void {
    this.traceChain.set([]);
    this.scoreTrace.set(null);
    this.drillDownStudentResult(id);
  }

  private resolveError(err: unknown, forbiddenFallback: string, genericFallback: string): void {
    const apiMsg = toApiError(err)?.message;
    const rawMsg = (err instanceof HttpErrorResponse && typeof err.error === 'object' && err.error !== null)
      ? (err.error as { message?: unknown; }).message
      : undefined;
    const safeMsg = isSafeMessage(apiMsg) ? apiMsg.trim() : (isSafeMessage(rawMsg) ? rawMsg.trim() : null);

    if (err instanceof HttpErrorResponse && err.status === 403) {
      this.isForbidden.set(true);
      this.error.set(safeMsg ?? forbiddenFallback);
    } else {
      this.isForbidden.set(false);
      this.error.set(safeMsg ?? genericFallback);
    }
    this.loading.set(false);
  }

  drillDownStudentResult(id: string): void {
    this.loading.set(true);
    this.error.set(null);
    this.isForbidden.set(false);
    this.reportSvc.traceStudentResult(id).subscribe({
      next: res => {
        this.traceChain.update(chain => {
          const idx = chain.findIndex(c => c.id === res.id);
          return idx >= 0 ? chain.slice(0, idx + 1) : [...chain, res];
        });
        this.loading.set(false);
      },
      error: (err: unknown) => {
        this.resolveError(
          err,
          'Bạn không có quyền truy vết kết quả đo lường này vì kết quả nằm ngoài phạm vi phụ trách của bạn.',
          'Không thể truy vết kết quả này.',
        );
      },
    });
  }

  drillDownScore(scoreId: string): void {
    this.loading.set(true);
    this.error.set(null);
    this.isForbidden.set(false);
    this.reportSvc.traceScore(scoreId).subscribe({
      next: res => {
        this.scoreTrace.set(res);
        this.loading.set(false);
      },
      error: (err: unknown) => {
        this.resolveError(
          err,
          'Bạn không có quyền truy vết điểm gốc này vì bản ghi nằm ngoài phạm vi phụ trách của bạn.',
          'Không thể truy vết điểm gốc.',
        );
      },
    });
  }

  close(): void {
    this.visible.set(false);
  }
}
