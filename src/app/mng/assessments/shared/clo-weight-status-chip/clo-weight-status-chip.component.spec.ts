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

  it('hiển thị nhãn Vượt / Đủ 100% / Còn đúng theo trạng thái trọng số', () => {
    fixture.componentRef.setInput('summary', {
      cloId: 'c1',
      currentWeight: 0.6,
      otherWeight: 0.6,
      totalWeight: 1.2,
      status: 'OVER',
      remainingWeight: 0,
      excessWeight: 0.2,
    });
    fixture.detectChanges();
    expect((fixture.nativeElement as HTMLElement).textContent).toContain('Vượt 20%');

    fixture.componentRef.setInput('summary', {
      cloId: 'c1',
      currentWeight: 0.5,
      otherWeight: 0.5,
      totalWeight: 1,
      status: 'EXACT',
      remainingWeight: 0,
      excessWeight: 0,
    });
    fixture.detectChanges();
    expect((fixture.nativeElement as HTMLElement).textContent).toContain('Đủ 100%');

    fixture.componentRef.setInput('summary', {
      cloId: 'c1',
      currentWeight: 0.4,
      otherWeight: 0.5,
      totalWeight: 0.9,
      status: 'UNDER',
      remainingWeight: 0.1,
      excessWeight: 0,
    });
    fixture.detectChanges();
    expect((fixture.nativeElement as HTMLElement).textContent).toContain('Còn 10%');
  });
});
