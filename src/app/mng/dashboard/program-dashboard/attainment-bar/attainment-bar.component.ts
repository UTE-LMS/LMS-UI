import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';

/** Dùng chung cho thanh và chú giải để màu luôn khớp nhau. */
export const ATTAINMENT_PART_CLASS = {
  passed: 'bg-blue-600',
  failed: 'bg-amber-500',
  missing: 'bg-[repeating-linear-gradient(135deg,#cbd5e1_0_3px,#f1f5f9_3px_7px)]',
} as const;

/**
 * Thanh phân bố sinh viên: đạt, chưa đạt, thiếu dữ liệu. Độ dài lấy thẳng từ số đếm do API trả;
 * phần thiếu dữ liệu có hoa văn riêng để không bị đọc nhầm thành "chưa đạt". Số liệu bằng chữ do nơi dùng hiển thị.
 */
@Component({
  selector: 'app-attainment-bar',
  templateUrl: './attainment-bar.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AttainmentBarComponent {
  readonly passed = input.required<number>();
  readonly failed = input.required<number>();
  readonly missing = input.required<number>();

  protected readonly parts = computed(() => [
    { key: 'passed', count: this.passed(), css: ATTAINMENT_PART_CLASS.passed },
    { key: 'failed', count: this.failed(), css: ATTAINMENT_PART_CLASS.failed },
    { key: 'missing', count: this.missing(), css: ATTAINMENT_PART_CLASS.missing },
  ].filter(part => part.count > 0));
}
