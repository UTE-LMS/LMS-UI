import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';

export type AlertBannerTone = 'info' | 'warning' | 'error' | 'success';

const CONTAINER_CLASSES: Record<AlertBannerTone, string> = {
  info: 'border-blue-200 bg-blue-50/70 text-blue-900',
  warning: 'border-amber-300 bg-amber-50 text-amber-900',
  error: 'border-red-200 bg-red-50 text-red-700',
  success: 'border-emerald-200 bg-emerald-50 text-emerald-800',
};

const ICON_CLASSES: Record<AlertBannerTone, string> = {
  info: 'fa-circle-info text-blue-600',
  warning: 'fa-triangle-exclamation text-amber-600',
  error: 'fa-circle-exclamation text-red-600',
  success: 'fa-circle-check text-emerald-600',
};

/**
 * Khung thông báo / cảnh báo / lỗi nội tuyến dùng chung cho form, modal và đầu trang.
 */
@Component({
  selector: 'app-alert-banner',
  templateUrl: './alert-banner.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AlertBannerComponent {
  readonly tone = input<AlertBannerTone>('info');
  readonly title = input<string | null>(null);
  readonly message = input<string | null>(null);
  readonly icon = input<string | null>(null);
  readonly role = input<'alert' | 'status' | 'note' | null>(null);

  protected readonly resolvedRole = computed(() => {
    const custom = this.role();
    if (custom) {
      return custom;
    }
    const t = this.tone();
    if (t === 'error') {
      return 'alert';
    }
    if (t === 'info') {
      return 'note';
    }
    return 'status';
  });

  protected readonly containerClass = computed(
    () => `flex items-start gap-2.5 rounded-lg border p-3 text-xs leading-relaxed ${CONTAINER_CLASSES[this.tone()]}`,
  );

  protected readonly resolvedIconClass = computed(() => {
    const custom = this.icon();
    const base = custom ?? ICON_CLASSES[this.tone()];
    return `fa-solid mt-0.5 shrink-0 ${base}`;
  });
}
