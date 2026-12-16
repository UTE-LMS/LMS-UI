import { ComponentFixture, TestBed } from '@angular/core/testing';
import { IClo } from '@models/course/clo.model';
import { IPi } from '@models/program/plo-pi.model';
import { beforeEach, describe, expect, it } from 'vitest';
import { CloPiMatrixGridComponent } from './clo-pi-matrix-grid.component';

describe('CloPiMatrixGridComponent', () => {
  let fixture: ComponentFixture<CloPiMatrixGridComponent>;

  const clos = [
    { id: 'c1', code: 'CLO1', contentOriginal: 'Hiểu kiến thức', bloomLevel: 2 },
  ] as IClo[];
  const pis = [
    { id: 'p1', code: 'PI1.1', contentShort: 'Phân tích' },
    { id: 'p2', code: 'PI1.2', contentShort: 'Thiết kế' },
  ] as IPi[];

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [CloPiMatrixGridComponent],
    }).compileComponents();

    fixture = TestBed.createComponent(CloPiMatrixGridComponent);
    fixture.componentRef.setInput('clos', clos);
    fixture.componentRef.setInput('pis', pis);
  });

  it('hiển thị đúng dấu "-" khi chưa liên kết và "W: trọng số" / "W: -" khi đã liên kết', () => {
    fixture.componentRef.setInput('cellLookup', (cloId: string, piId: string) => {
      if (cloId === 'c1' && piId === 'p1') {
        return { weight: 0.5 };
      }
      return undefined;
    });
    fixture.componentRef.setInput('showLegendFootnote', true);
    fixture.detectChanges();

    const el = fixture.nativeElement as HTMLElement;
    const linked = el.querySelector<HTMLElement>('.matrix-cell-linked');
    const unlinked = el.querySelector<HTMLElement>('.matrix-cell-unlinked');
    expect(linked?.textContent).toContain('W: 0.5');
    expect(unlinked?.textContent?.trim()).toBe('-');
    expect(el.textContent).toContain('tuyệt đối không hiển thị số 0');
  });

  it('hiển thị emptyText khi không có CLO nào', () => {
    fixture.componentRef.setInput('clos', []);
    fixture.componentRef.setInput('cellLookup', () => undefined);
    fixture.componentRef.setInput('emptyText', 'Chưa cấu hình CLO.');
    fixture.detectChanges();

    expect((fixture.nativeElement as HTMLElement).textContent).toContain('Chưa cấu hình CLO.');
  });

  it('cố định cột chuẩn đầu ra (CLO) khi cuộn ngang bảng ma trận', () => {
    fixture.componentRef.setInput('cellLookup', () => undefined);
    fixture.detectChanges();

    const el = fixture.nativeElement as HTMLElement;
    const table = el.querySelector('table.clo-pi-matrix-table');
    const firstHeader = el.querySelector('thead th');
    const firstCell = el.querySelector('tbody tr.clo-row td');

    expect(table?.classList.contains('border-separate')).toBe(true);
    expect(table?.classList.contains('border-spacing-0')).toBe(true);
    expect(firstHeader?.classList.contains('sticky')).toBe(true);
    expect(firstHeader?.classList.contains('left-0')).toBe(true);
    expect(firstHeader?.classList.contains('bg-slate-100')).toBe(true);
    expect(firstCell?.classList.contains('sticky')).toBe(true);
    expect(firstCell?.classList.contains('left-0')).toBe(true);
    expect(firstCell?.classList.contains('bg-white')).toBe(true);
  });
});
