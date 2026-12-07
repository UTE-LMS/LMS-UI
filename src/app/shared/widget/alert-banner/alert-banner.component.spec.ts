import { Component } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { AlertBannerComponent } from './alert-banner.component';

@Component({
  imports: [AlertBannerComponent],
  template: `
    <app-alert-banner tone="error" title="Lỗi xác thực" message="Không thể lưu dữ liệu.">
      <ul class="m-0 pl-4"><li>Chi tiết dòng 1</li></ul>
    </app-alert-banner>
  `,
})
class TestHostComponent {}

describe('AlertBannerComponent', () => {
  let fixture: ComponentFixture<TestHostComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [TestHostComponent],
    }).compileComponents();

    fixture = TestBed.createComponent(TestHostComponent);
    fixture.detectChanges();
  });

  it('gán role="alert" cho tone error và hiển thị đủ tiêu đề, nội dung, slot mở rộng', () => {
    const el = fixture.nativeElement as HTMLElement;
    const banner = el.querySelector('[role="alert"]');
    expect(banner).not.toBeNull();
    expect(banner?.textContent).toContain('Lỗi xác thực');
    expect(banner?.textContent).toContain('Không thể lưu dữ liệu.');
    expect(banner?.textContent).toContain('Chi tiết dòng 1');
  });
});
