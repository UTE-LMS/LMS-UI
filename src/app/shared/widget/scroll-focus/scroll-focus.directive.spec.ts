import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { NzTableModule } from 'ng-zorro-antd/table';
import { describe, expect, it } from 'vitest';
import { ScrollFocusDirective } from './scroll-focus.directive';

@Component({
  imports: [NzTableModule, ScrollFocusDirective],
  templateUrl: './scroll-focus.spec.html',
})
class HostComponent {}

describe('ScrollFocusDirective', () => {
  it('US-DASH-02/AC-7: vùng cuộn của bảng nhận được tiêu điểm bàn phím và có tên', async () => {
    const fixture = TestBed.createComponent(HostComponent);
    fixture.detectChanges();
    await fixture.whenStable();
    const region = (fixture.nativeElement as HTMLElement).querySelector('.ant-table-content');
    expect(region?.getAttribute('tabindex')).toBe('0');
    expect(region?.getAttribute('role')).toBe('region');
    expect(region?.getAttribute('aria-label')).toBe('Bảng thử');
  });
});
