import { ComponentFixture, TestBed } from '@angular/core/testing';
import { NonNullableFormBuilder, Validators } from '@angular/forms';
import { beforeEach, describe, expect, it } from 'vitest';
import { AssessmentMetadataFieldsComponent } from './assessment-metadata-fields.component';

describe('AssessmentMetadataFieldsComponent', () => {
  let fixture: ComponentFixture<AssessmentMetadataFieldsComponent>;
  let fb: NonNullableFormBuilder;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [AssessmentMetadataFieldsComponent],
    }).compileComponents();

    fb = TestBed.inject(NonNullableFormBuilder);
    fixture = TestBed.createComponent(AssessmentMetadataFieldsComponent);
  });

  it('hiển thị đủ các trường với prefix id và báo lỗi validation khi touched & invalid', () => {
    const form = fb.group({
      code: ['', [Validators.required]],
      name: ['', [Validators.required]],
      type: [null],
      phase: [null],
      scheduledDate: [''],
      chapterIds: [[] as string[]],
    });
    fixture.componentRef.setInput('form', form);
    fixture.componentRef.setInput('idPrefix', 'imp');
    fixture.componentRef.setInput('chapters', []);
    fixture.componentRef.setInput('showEmptyChaptersHint', true);
    fixture.detectChanges();

    const el = fixture.nativeElement as HTMLElement;
    expect(el.querySelector('#impCode')).not.toBeNull();
    expect(el.querySelector('#impName')).not.toBeNull();
    expect(el.querySelector('#impDate')).not.toBeNull();
    expect(el.textContent).toContain('Đề cương chưa khai báo danh mục chương');

    form.controls.code.markAsTouched();
    fixture.detectChanges();
    expect(el.textContent).toContain('Mã bài gồm chữ, số, dấu chấm, gạch ngang');
  });

  it('hỗ trợ ẩn trường mã và dùng bố cục inline 4 cột', () => {
    const form = fb.group({
      name: ['Giữa kỳ', [Validators.required]],
      type: [null],
      phase: [null],
      scheduledDate: [''],
      chapterIds: [[] as string[]],
    });
    fixture.componentRef.setInput('form', form);
    fixture.componentRef.setInput('showCode', false);
    fixture.componentRef.setInput('layout', 'inline');
    fixture.detectChanges();

    const el = fixture.nativeElement as HTMLElement;
    expect(el.querySelector('input#metaCode')).toBeNull();
    expect(el.querySelector('.md\\:grid-cols-4')).not.toBeNull();
  });
});
