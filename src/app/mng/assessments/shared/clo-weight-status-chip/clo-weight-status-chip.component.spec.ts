import { ComponentFixture, TestBed } from '@angular/core/testing';
import { beforeEach, describe, expect, it } from 'vitest';
import { CloWeightStatusChipComponent } from './clo-weight-status-chip.component';

describe('CloWeightStatusChipComponent', () => {
  let fixture: ComponentFixture<CloWeightStatusChipComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [CloWeightStatusChipComponent],
    }).compileComponents();

    fixture = TestBed.createComponent(CloWeightStatusChipComponent);
  });

  it('hiển thị nhãn Vượt / Đủ 100% / Còn đúng theo status + totalWeight backend trả', () => {
    fixture.componentRef.setInput('status', 'OVER');
    fixture.componentRef.setInput('totalWeight', 1.2);
    fixture.detectChanges();
    expect((fixture.nativeElement as HTMLElement).textContent).toContain('Vượt 20%');

    fixture.componentRef.setInput('status', 'EXACT');
    fixture.componentRef.setInput('totalWeight', 1);
    fixture.detectChanges();
    expect((fixture.nativeElement as HTMLElement).textContent).toContain('Đủ 100%');

    fixture.componentRef.setInput('status', 'UNDER');
    fixture.componentRef.setInput('totalWeight', 0.9);
    fixture.detectChanges();
    expect((fixture.nativeElement as HTMLElement).textContent).toContain('Còn 10%');
  });
});
