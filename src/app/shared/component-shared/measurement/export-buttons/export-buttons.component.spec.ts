import { Component, signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ExportButtonsComponent, ExportFileFormat } from './export-buttons.component';

@Component({
  standalone: true,
  imports: [ExportButtonsComponent],
  template: `
    <app-export-buttons
      [disabled]="disabled()"
      [loadingFormat]="loading()"
      (exportFormat)="onExport($event)"
    />
  `,
})
class TestHostComponent {
  readonly disabled = signal(false);
  readonly loading = signal<ExportFileFormat | null>(null);
  onExport = vi.fn<(fmt: ExportFileFormat) => void>();
}

describe('ExportButtonsComponent', () => {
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

  it('phát exportFormat khi nhấn Xuất Excel hoặc Xuất CSV', () => {
    const el = fixture.nativeElement as HTMLElement;
    const buttons = Array.from(el.querySelectorAll('button'));
    expect(buttons.length).toBe(2);
    buttons[0].click();
    buttons[1].click();

    expect(host.onExport).toHaveBeenNthCalledWith(1, 'xlsx');
    expect(host.onExport).toHaveBeenNthCalledWith(2, 'csv');
  });
});
