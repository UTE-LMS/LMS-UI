import { ComponentFixture, TestBed } from '@angular/core/testing';
import { beforeEach, describe, expect, it } from 'vitest';
import { AuthPageShellComponent } from './auth-page-shell.component';

describe('AuthPageShellComponent', () => {
  let fixture: ComponentFixture<AuthPageShellComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [AuthPageShellComponent],
    }).compileComponents();

    fixture = TestBed.createComponent(AuthPageShellComponent);
  });

  it('hiển thị tiêu đề h1/h2 và phụ đề tùy chọn', () => {
    fixture.componentRef.setInput('title', 'Đăng nhập');
    fixture.componentRef.setInput('headingTag', 'h1');
    fixture.componentRef.setInput('subtitle', 'Nhập thông tin tài khoản');
    fixture.detectChanges();

    const el = fixture.nativeElement as HTMLElement;
    expect(el.querySelector('h1')?.textContent).toContain('Đăng nhập');
    expect(el.textContent).toContain('Nhập thông tin tài khoản');

    fixture.componentRef.setInput('headingTag', 'h2');
    fixture.detectChanges();
    expect(el.querySelector('h2')?.textContent).toContain('Đăng nhập');
  });
});
