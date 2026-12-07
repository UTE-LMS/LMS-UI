import { Component, signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { IProgramCourseCsvImportResponse } from '@models/course/course.model';
import { ImportTemplateFormat } from '@services/common/import-file.util';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ProgramCoursesImportPanelComponent } from './program-courses-import-panel.component';

@Component({
  standalone: true,
  imports: [ProgramCoursesImportPanelComponent],
  template: `
    <app-program-courses-import-panel
      [selectedFile]="file()"
      [importResult]="result()"
      [errorMessage]="error()"
      csvButtonTestId="csv-btn"
      xlsxButtonTestId="xlsx-btn"
      resultTestId="result-box"
      (downloadTemplate)="onDownload($event)"
      (fileSelected)="onFile($event)"
      (fileCleared)="onCleared()"
    />
  `,
})
class TestHostComponent {
  readonly file = signal<File | null>(null);
  readonly result = signal<IProgramCourseCsvImportResponse | null>(null);
  readonly error = signal<string | null>(null);
  onDownload = vi.fn<(fmt: ImportTemplateFormat) => void>();
  onFile = vi.fn<(file: File) => void>();
  onCleared = vi.fn<() => void>();
}

describe('ProgramCoursesImportPanelComponent', () => {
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

  it('phát downloadTemplate khi bấm nút tải CSV hoặc Excel theo testid', () => {
    const el = fixture.nativeElement as HTMLElement;
    const csvBtn = el.querySelector<HTMLButtonElement>('[data-testid="csv-btn"]');
    const xlsxBtn = el.querySelector<HTMLButtonElement>('[data-testid="xlsx-btn"]');
    csvBtn?.click();
    xlsxBtn?.click();

    expect(host.onDownload).toHaveBeenCalledWith('csv');
    expect(host.onDownload).toHaveBeenCalledWith('xlsx');
  });

  it('hiển thị banner lỗi khi có errorMessage', () => {
    host.error.set('Tệp khung học phần sai cấu trúc');
    fixture.detectChanges();

    expect((fixture.nativeElement as HTMLElement).textContent).toContain('Tệp khung học phần sai cấu trúc');
  });

  it('hiển thị tóm tắt kết quả và cảnh báo với resultTestId khi có importResult', () => {
    host.result.set({
      programVersionId: 'pv-1',
      importedCount: 4,
      updatedCount: 2,
      warnings: ['CS101 trùng học kỳ'],
      courses: [],
    });
    fixture.detectChanges();

    const el = fixture.nativeElement as HTMLElement;
    const resultBox = el.querySelector<HTMLElement>('[data-testid="result-box"]');
    expect(resultBox).toBeTruthy();
    expect(resultBox?.textContent).toContain('4');
    expect(resultBox?.textContent).toContain('2');
    expect(resultBox?.textContent).toContain('CS101 trùng học kỳ');
  });

  it('gọi fileCleared khi bấm nút gỡ tệp', async () => {
    host.file.set(new File(['courseCode\nCS101'], 'courses.csv', { type: 'text/csv' }));
    fixture.detectChanges();
    await fixture.whenStable();

    const el = fixture.nativeElement as HTMLElement;
    const clearBtn = el.querySelector<HTMLButtonElement>('button[aria-label="Gỡ bỏ tệp"]');
    clearBtn?.click();

    expect(host.onCleared).toHaveBeenCalled();
  });
});
