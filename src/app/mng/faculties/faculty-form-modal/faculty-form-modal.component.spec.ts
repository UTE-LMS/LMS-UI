import { ComponentFixture, TestBed } from '@angular/core/testing';
import { FormBuilder, Validators } from '@angular/forms';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { FacultyFormModalComponent } from './faculty-form-modal.component';

describe('FacultyFormModalComponent', () => {
  let fixture: ComponentFixture<FacultyFormModalComponent>;
  let fb: FormBuilder;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [FacultyFormModalComponent],
    }).compileComponents();

    fb = TestBed.inject(FormBuilder);
    fixture = TestBed.createComponent(FacultyFormModalComponent);
  });

  it('hiển thị form Khoa, báo lỗi validation và phát closed khi nhấn Hủy', () => {
    const form = fb.group({
      code: ['', [Validators.required]],
      name: ['', [Validators.required]],
      description: [''],
    });
    const closedSpy = vi.fn();
    fixture.componentInstance.closed.subscribe(closedSpy);
    fixture.componentRef.setInput('visible', true);
    fixture.componentRef.setInput('form', form);
    fixture.componentRef.setInput('errorMessage', 'Mã khoa đã tồn tại');
    fixture.detectChanges();

    expect(document.querySelector('#facultyFormModal')).not.toBeNull();
    expect(document.body.textContent).toContain('Mã khoa đã tồn tại');

    form.controls.code.markAsTouched();
    fixture.detectChanges();
    expect(document.body.textContent).toContain('Mã khoa không được để trống');

    const cancelBtn = document.querySelector<HTMLButtonElement>('#facultyFormModal .modal-cancel-btn');
    cancelBtn?.click();
    expect(closedSpy).toHaveBeenCalled();
  });
});
