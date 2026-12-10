import {
  ChangeDetectionStrategy, Component, computed, effect, inject, input, output, signal, untracked,
} from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { FormsModule, NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { BLOOM_LEVEL_OPTIONS } from '@constants/assessment-display.constant';
import { IAssessmentItem } from '@models/assessment/assessment.model';
import { IClo } from '@models/course/clo.model';
import { FieldErrorDisplayComponent } from '@widget/field-error-display/field-error-display.component';
import { NzButtonModule } from 'ng-zorro-antd/button';
import { NzModalModule } from 'ng-zorro-antd/modal';
import { NzSelectModule } from 'ng-zorro-antd/select';
import {
  CLO_WEIGHT_EPSILON, formatNumber, formatWeightPercent, hasDuplicates, nextItemCode, roundWeight, sumOutcomeScores,
} from '../assessments.util';

const CODE_PATTERN = /^[A-Za-z0-9._ -]{1,40}$/;

/**
 * Modal thêm/sửa một câu hỏi của bài đánh giá (ADR 0014, Schema v0.7).
 * - Mỗi câu hỏi đo ≥ 1 CLO, điểm tối đa maxScore > 0 cho từng CLO.
 * - Mức Bloom 1-6 (bắt buộc).
 * - Rubric đã được loại bỏ hoàn toàn theo ADR 0014.
 */
@Component({
  selector: 'app-assessment-item-modal',
  templateUrl: './assessment-item-modal.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [FormsModule, ReactiveFormsModule, NzModalModule, NzButtonModule, NzSelectModule, FieldErrorDisplayComponent],
})
export class AssessmentItemModalComponent {
  private readonly fb = inject(NonNullableFormBuilder);

  readonly isVisible = input(false);
  /** null: thêm mới; có giá trị: sửa câu hỏi đó (giữ nguyên `id`). */
  readonly item = input<IAssessmentItem | null>(null);
  readonly clos = input<IClo[]>([]);
  /** Mã của các câu hỏi khác trong bài, để báo trùng mã. */
  readonly otherCodes = input<string[]>([]);
  readonly sectionCloTotals = input<ReadonlyMap<string, number>>(new Map());
  readonly disabled = input(false);

  readonly visibleChange = output<boolean>();
  readonly saved = output<IAssessmentItem>();

  protected readonly bloomOptions = BLOOM_LEVEL_OPTIONS;
  protected readonly formatNumber = formatNumber;

  readonly form = this.fb.group({
    code: ['', [Validators.required, Validators.pattern(CODE_PATTERN)]],
    bloomLevel: [null as number | null, [Validators.required, Validators.min(1), Validators.max(6)]],
    mappings: this.fb.array([this.newMapping()]),
  });

  readonly attempted = signal(false);

  private readonly values = toSignal(this.form.valueChanges, { initialValue: this.form.getRawValue() });

  get mappings() {
    return this.form.controls.mappings;
  }

  readonly duplicateCode = computed(() => {
    const raw = this.values().code?.trim().toLowerCase();
    if (!raw) {
      return false;
    }
    const target = this.item()?.code.trim().toLowerCase();
    return this.otherCodes().map(c => c.trim().toLowerCase()).some(c => c === raw && c !== target);
  });

  readonly totalItemScore = computed(() => {
    const m = (this.values().mappings ?? []).map(r => ({ maxScore: r.maxScore ?? null }));
    return sumOutcomeScores(m);
  });

  readonly duplicateClo = computed(() => {
    const ids = (this.values().mappings ?? []).map(r => r.cloId).filter((id): id is string => Boolean(id));
    return hasDuplicates(ids);
  });

  readonly hasMissingCloOrScore = computed(() => {
    const m = this.values().mappings ?? [];
    if (m.length === 0) return true;
    return m.some(row => !row.cloId || typeof row.maxScore !== 'number' || row.maxScore <= 0);
  });

  constructor() {
    effect(() => {
      const visible = this.isVisible();
      const current = this.item();
      const codes = this.otherCodes();
      const cloList = this.clos();
      if (!visible) {
        untracked(() => this.attempted.set(false));
        return;
      }
      untracked(() => {
        this.attempted.set(false);
        if (current) {
          this.form.reset({
            code: current.code,
            bloomLevel: current.bloomLevel,
          });
          this.mappings.clear();
          for (const m of current.outcomeMappings) {
            this.mappings.push(this.newMapping(m.cloId, m.maxScore));
          }
          if (this.mappings.length === 0) {
            this.mappings.push(this.newMapping());
          }
        } else {
          this.form.reset({
            code: nextItemCode(codes),
            bloomLevel: 3,
          });
          this.mappings.clear();
          const firstCloId = cloList[0]?.id ?? '';
          this.mappings.push(this.newMapping(firstCloId, 1.0));
        }
      });
    });
  }

  addMapping(): void {
    const existing = new Set(this.mappings.controls.map(c => c.controls.cloId.value));
    const nextClo = this.clos().find(c => !existing.has(c.id));
    this.mappings.push(this.newMapping(nextClo?.id ?? '', 1.0));
  }

  removeMapping(index: number): void {
    if (this.mappings.length <= 1) {
      return;
    }
    this.mappings.removeAt(index);
  }

  cloOptionLabel(clo: IClo): string {
    const base = clo.code + (clo.contentOriginal ? ' · ' + clo.contentOriginal.slice(0, 50) : '');
    const totals = this.sectionCloTotals();
    if (!totals.has(clo.id)) {
      return base;
    }
    const total = roundWeight(totals.get(clo.id) ?? 0);
    const suffix = total > 1 + CLO_WEIGHT_EPSILON ? ' - vượt 100%' : '';
    return `${base} · Toàn lớp: ${formatWeightPercent(total)}${suffix}`;
  }

  /**
   * Toàn văn CLO để trình duyệt hiển thị qua thuộc tính `title` (màu đen tự tạo)
   * khi lia chuột lên ô option bị cắt chữ của nz-select. Nội dung lấy nguyên từ API,
   * UI không thêm bớt hay tự tính; CLO chưa có nội dung thì trả null (không hiển thị tooltip).
   */
  cloOptionTitle(clo: IClo): string | null {
    const content = clo.contentOriginal?.trim();
    return content ? `${clo.code} · ${content}` : null;
  }

  cloTotalHint(cloId: string): { text: string; tone: 'over' | 'exact' | 'under'; } | null {
    const totals = this.sectionCloTotals();
    if (!cloId || !totals.has(cloId)) {
      return null;
    }
    const total = roundWeight(totals.get(cloId) ?? 0);
    if (total > 1 + CLO_WEIGHT_EPSILON) {
      const excess = roundWeight(total - 1);
      return {
        text: `Toàn lớp đã chiếm ${formatWeightPercent(total)} (vượt ${formatWeightPercent(excess)} so với 100%).`,
        tone: 'over',
      };
    }
    if (Math.abs(total - 1) <= CLO_WEIGHT_EPSILON) {
      return {
        text: `Toàn lớp đã chiếm đủ ${formatWeightPercent(total)}.`,
        tone: 'exact',
      };
    }
    const remaining = roundWeight(Math.max(0, 1 - total));
    return {
      text: `Toàn lớp đã chiếm ${formatWeightPercent(total)}, còn lại ${formatWeightPercent(remaining)}.`,
      tone: 'under',
    };
  }

  handleCancel(): void {
    this.visibleChange.emit(false);
  }

  handleSave(): void {
    this.attempted.set(true);
    if (this.disabled()) {
      return;
    }
    if (this.form.invalid || this.duplicateCode() || this.duplicateClo() || this.hasMissingCloOrScore()) {
      return;
    }
    const raw = this.form.getRawValue();
    const outcomeMappings = raw.mappings.map(m => ({
      cloId: m.cloId,
      maxScore: Number(m.maxScore),
    }));

    const result: IAssessmentItem = {
      ...(this.item()?.id ? { id: this.item()!.id } : {}),
      code: raw.code.trim(),
      bloomLevel: Number(raw.bloomLevel),
      outcomeMappings,
    };

    this.saved.emit(result);
    this.visibleChange.emit(false);
  }

  private newMapping(cloId = '', maxScore: number | null = null) {
    return this.fb.group({
      cloId: [cloId, [Validators.required]],
      maxScore: [maxScore, [Validators.required, Validators.min(0.01)]],
    });
  }
}
