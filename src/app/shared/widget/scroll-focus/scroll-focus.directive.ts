import { afterNextRender, Directive, ElementRef, inject, input } from '@angular/core';

/**
 * Cho phép cuộn ngang bảng nz-table bằng bàn phím: ng-zorro không đặt tabindex cho vùng cuộn, nên người chỉ
 * dùng bàn phím không xem được các cột bị khuất khi trong bảng không có nút hay liên kết nào.
 */
@Directive({ selector: 'nz-table[appScrollFocus]' })
export class ScrollFocusDirective {
  /** Tên vùng cuộn cho trình đọc màn hình. */
  readonly appScrollFocus = input.required<string>();

  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);

  constructor() {
    afterNextRender(() => {
      const region = this.host.nativeElement.querySelector('.ant-table-content');
      region?.setAttribute('tabindex', '0');
      region?.setAttribute('role', 'region');
      region?.setAttribute('aria-label', this.appScrollFocus());
    });
  }
}
