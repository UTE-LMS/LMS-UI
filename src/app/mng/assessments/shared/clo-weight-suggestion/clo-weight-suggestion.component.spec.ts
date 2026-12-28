import { ComponentFixture, TestBed } from '@angular/core/testing';
import { beforeEach, describe, expect, it } from 'vitest';
import { CloWeightSuggestionComponent } from './clo-weight-suggestion.component';

describe('CloWeightSuggestionComponent (ADR 0028)', () => {
  let fixture: ComponentFixture<CloWeightSuggestionComponent>;
  let applied: number[];

  const root = () => fixture.nativeElement as HTMLElement;

  beforeEach(() => {
    TestBed.configureTestingModule({ imports: [CloWeightSuggestionComponent] });
    fixture = TestBed.createComponent(CloWeightSuggestionComponent);
    applied = [];
    fixture.componentInstance.apply.subscribe(value => applied.push(value));
    fixture.componentRef.setInput('cloLabel', 'CLO1');
    fixture.componentRef.setInput('currentWeight', 0.1);
  });

  it('có gợi ý: chỉ phát giá trị khi bấm Áp dụng', () => {
    fixture.componentRef.setInput('suggestion', { cloId: 'c1', otherWeight: 0.6, suggestedWeight: 0.4 });
    fixture.detectChanges();
    expect(root().textContent).toContain('Gợi ý phần còn lại: 40%');
    expect(applied).toEqual([]);

    root().querySelector('button')?.click();
    expect(applied).toEqual([0.4]);
  });

  it('các bài khác đã dùng hết: không có gợi ý và không có nút', () => {
    fixture.componentRef.setInput('suggestion', { cloId: 'c1', otherWeight: 1, suggestedWeight: null });
    fixture.detectChanges();
    expect(root().textContent).toContain('Không có gợi ý: các bài khác đã dùng 100%');
    expect(root().querySelector('button')).toBeNull();
  });

  it('trọng số đang bằng gợi ý: không hiện nút', () => {
    fixture.componentRef.setInput('currentWeight', 0.4);
    fixture.componentRef.setInput('suggestion', { cloId: 'c1', otherWeight: 0.6, suggestedWeight: 0.4 });
    fixture.detectChanges();
    expect(root().textContent).toContain('Bằng phần còn lại của lớp (40%)');
    expect(root().querySelector('button')).toBeNull();
  });
});
