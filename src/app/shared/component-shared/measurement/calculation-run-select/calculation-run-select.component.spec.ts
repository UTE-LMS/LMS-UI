import { Component, signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { CalculationRunOptionView } from '@services/measurement/calculation-run-display.util';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { CalculationRunSelectComponent } from './calculation-run-select.component';

@Component({
  standalone: true,
  imports: [CalculationRunSelectComponent],
  template: `
    <app-calculation-run-select
      selectId="test-run-select"
      [options]="options()"
      [value]="value()"
      placeholder="Chọn lượt"
      (valueChange)="onChanged($event)"
    />
  `,
})
class TestHostComponent {
  readonly options = signal<CalculationRunOptionView[]>([
    {
      id: 'r1',
      run: { id: 'r1', scope: 'SECTION', official: true, stale: false, status: 'SUCCESS' } as CalculationRunOptionView['run'],
      primaryLabel: 'HK1-2526 · CS101',
      metaText: 'CS101-01',
      timeLabel: '01/12/2026',
      selectLabel: 'HK1-2526 · CS101',
      official: true,
      stale: false,
    },
  ]);
  readonly value = signal<string | null>(null);
  onChanged = vi.fn<(v: string | null) => void>();
}

describe('CalculationRunSelectComponent', () => {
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

  it('render nz-select với id và phát valueChange khi chọn giá trị', () => {
    const el = fixture.nativeElement as HTMLElement;
    expect(el.querySelector('nz-select')).not.toBeNull();

    const comp = fixture.debugElement.children[0].componentInstance as CalculationRunSelectComponent;
    comp.onModelChange('r1');
    expect(host.onChanged).toHaveBeenCalledWith('r1');
  });
});
