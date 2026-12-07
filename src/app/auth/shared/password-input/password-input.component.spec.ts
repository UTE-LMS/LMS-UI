import { Component } from '@angular/core';
import { FormBuilder, ReactiveFormsModule } from '@angular/forms';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { beforeEach, describe, expect, it } from 'vitest';
import { PasswordInputComponent } from './password-input.component';

@Component({
  standalone: true,
  imports: [ReactiveFormsModule, PasswordInputComponent],
  template: `
    <form [formGroup]="form">
      <app-password-input inputId="pw" formControlName="password" placeholder="Nhập mật khẩu" />
    </form>
  `,
})
class TestHostComponent {
  readonly form = new FormBuilder().group({ password: [''] });
}

describe('PasswordInputComponent', () => {
  let fixture: ComponentFixture<TestHostComponent>;
  let host: TestHostComponent;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [TestHostComponent],
    }).compileComponents();

    fixture = TestBed.createComponent(TestHostComponent);
    host = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('render đúng 1 input mật khẩu và đồng bộ ControlValueAccessor', () => {
    const el = fixture.nativeElement as HTMLElement;
    const inputs = el.querySelectorAll('input');
    expect(inputs.length).toBe(1);
    expect(inputs[0].type).toBe('password');

    inputs[0].value = 'Secret123!';
    inputs[0].dispatchEvent(new Event('input'));
    expect(host.form.controls.password.value).toBe('Secret123!');

    const toggle = el.querySelector<HTMLElement>('[aria-label="Hiện mật khẩu"]');
    toggle?.click();
    fixture.detectChanges();
    expect(inputs[0].type).toBe('text');
  });
});
