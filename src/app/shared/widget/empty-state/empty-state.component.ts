import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';

/**
 * Khối hiển thị trạng thái rỗng thống nhất (bảng, khung nét đứt, hoặc văn bản đơn giản)
 * kèm biểu tượng, gợi ý bước tiếp theo và slot nút hành động.
 */
@Component({
  selector: 'app-empty-state',
  templateUrl: './empty-state.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class EmptyStateComponent {
  readonly title = input<string>('Chưa có dữ liệu');
  readonly description = input<string | null>(null);
  readonly icon = input<string | null>(null);
  readonly variant = input<'table' | 'dashed' | 'plain'>('table');

  protected readonly containerClass = computed(() => {
    const v = this.variant();
    if (v === 'dashed') {
      return 'rounded-xl border border-dashed border-slate-300 bg-slate-50 px-5 py-8 text-center';
    }
    if (v === 'plain') {
      return 'py-6 text-center text-slate-500';
    }
    return 'py-10 text-center text-slate-500';
  });

  protected readonly titleClass = computed(() => {
    const v = this.variant();
    if (v === 'dashed') {
      return 'm-0 text-sm font-medium text-slate-700';
    }
    if (v === 'plain') {
      return 'm-0 text-sm';
    }
    return 'm-0 text-sm font-medium text-slate-600';
  });
}
