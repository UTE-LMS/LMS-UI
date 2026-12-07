import { Component } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { PageHeaderComponent } from './page-header.component';

@Component({
  imports: [PageHeaderComponent],
  template: `
    <app-page-header
      title="Quản lý Khoa"
      eyebrow="Hệ thống"
      subtitle="Danh sách các khoa"
      backLink="/mng/dashboard"
      backLabel="Về tổng quan"
      [showUnderline]="true"
    >
      <span headerBadges class="badge-slot">Thử nghiệm</span>
      <button headerActions type="button" id="btnTestAction">Thêm mới</button>
    </app-page-header>
  `,
})
class TestHostComponent {}

describe('PageHeaderComponent', () => {
  let fixture: ComponentFixture<TestHostComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [TestHostComponent],
      providers: [provideRouter([])],
    }).compileComponents();

    fixture = TestBed.createComponent(TestHostComponent);
    fixture.detectChanges();
  });

  it('hiển thị đầy đủ eyebrow, h1 title, gạch chân, phụ đề, liên kết quay lại và các slot', () => {
    const el = fixture.nativeElement as HTMLElement;
    expect(el.querySelector('h1')?.textContent).toContain('Quản lý Khoa');
    expect(el.textContent).toContain('Hệ thống');
    expect(el.textContent).toContain('Danh sách các khoa');
    expect(el.textContent).toContain('Về tổng quan');
    expect(el.querySelector('.title-underline')).not.toBeNull();
    expect(el.querySelector('.badge-slot')?.textContent).toContain('Thử nghiệm');
    expect(el.querySelector('#btnTestAction')?.textContent).toContain('Thêm mới');
  });
});
