import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { RouterLink } from '@angular/router';

export type StatCardTone = 'neutral' | 'primary' | 'success' | 'danger' | 'warning';

const CARD_TONE_CLASSES: Record<StatCardTone, string> = {
  neutral: 'border-slate-200 bg-white',
  primary: 'border-blue-200 bg-blue-50/70',
  success: 'border-emerald-200 bg-emerald-50/70',
  danger: 'border-red-200 bg-red-50/70',
  warning: 'border-amber-200 bg-amber-50/70',
};

const VALUE_TONE_CLASSES: Record<StatCardTone, string> = {
  neutral: 'text-slate-900',
  primary: 'text-blue-700',
  success: 'text-emerald-700',
  danger: 'text-red-700',
  warning: 'text-amber-700',
};

/**
 * Thẻ hiển thị chỉ số thống kê / KPI gọn, thống nhất giữa trang tổng quan, điểm số và kết quả import.
 */
@Component({
  selector: 'app-stat-card',
  imports: [RouterLink],
  templateUrl: './stat-card.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class StatCardComponent {
  readonly label = input.required<string>();
  readonly value = input.required<string | number>();
  readonly subtext = input<string | null>(null);
  readonly tone = input<StatCardTone>('neutral');
  readonly align = input<'left' | 'center'>('left');
  readonly routerLink = input<string | readonly string[] | null>(null);

  protected readonly cardClass = computed(() => {
    const base = 'block rounded-lg border p-4 shadow-xs transition';
    const alignCls = this.align() === 'center' ? 'text-center' : '';
    const linkCls = this.routerLink() ? 'hover:border-blue-400 no-underline' : '';
    return `${base} ${CARD_TONE_CLASSES[this.tone()]} ${alignCls} ${linkCls}`.trim();
  });

  protected readonly valueClass = computed(
    () => `m-0 mt-1 text-2xl font-bold tabular-nums ${VALUE_TONE_CLASSES[this.tone()]}`,
  );
}
