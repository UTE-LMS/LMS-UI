import { ComponentFixture, TestBed } from '@angular/core/testing';
import { IAssessmentItem } from '@models/assessment/assessment.model';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { AssessmentItemsTableComponent } from './assessment-items-table.component';

describe('AssessmentItemsTableComponent', () => {
  let fixture: ComponentFixture<AssessmentItemsTableComponent>;

  const mockItems: IAssessmentItem[] = [
    {
      code: 'Q1',
      bloomLevel: 2,
      outcomeMappings: [{ cloId: 'c1', maxScore: 4 }, { cloId: 'c2', maxScore: 6 }],
    },
  ];
  const cloMap = new Map([['c1', 'CLO1'], ['c2', 'CLO2']]);

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [AssessmentItemsTableComponent],
    }).compileComponents();

    fixture = TestBed.createComponent(AssessmentItemsTableComponent);
    fixture.componentRef.setInput('cloCodes', cloMap);
  });

  it('hiển thị thông báo rỗng khi chưa có câu hỏi', () => {
    fixture.componentRef.setInput('items', []);
    fixture.componentRef.setInput('emptyMessage', 'Chưa có câu hỏi.');
    fixture.detectChanges();
    expect((fixture.nativeElement as HTMLElement).textContent).toContain('Chưa có câu hỏi.');
  });

  it('hiển thị bảng câu hỏi đầy đủ và phát editItem / removeItem khi editable', () => {
    fixture.componentRef.setInput('items', mockItems);
    fixture.componentRef.setInput('editable', true);
    const editSpy = vi.fn();
    const removeSpy = vi.fn();
    fixture.componentInstance.editItem.subscribe(editSpy);
    fixture.componentInstance.removeItem.subscribe(removeSpy);
    fixture.detectChanges();

    const el = fixture.nativeElement as HTMLElement;
    expect(el.textContent).toContain('Q1');
    expect(el.textContent).toContain('Bloom: mức 2/6');
    expect(el.textContent).toContain('10 đ');

    const buttons = Array.from(el.querySelectorAll<HTMLButtonElement>('tbody button'));
    buttons[0].click();
    buttons[1].click();
    expect(editSpy).toHaveBeenCalledWith(0);
    expect(removeSpy).toHaveBeenCalledWith(0);
  });
});
