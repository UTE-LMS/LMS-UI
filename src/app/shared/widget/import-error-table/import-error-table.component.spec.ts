import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ImportErrorTableComponent } from './import-error-table.component';

describe('ImportErrorTableComponent', () => {
  let fixture: ComponentFixture<ImportErrorTableComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ImportErrorTableComponent],
    }).compileComponents();

    fixture = TestBed.createComponent(ImportErrorTableComponent);
    fixture.componentRef.setInput('keyColumnLabel', 'MSSV');
    fixture.componentRef.setInput('failureCount', 2);
    fixture.componentRef.setInput('errors', [
      { row: 2, key: 'SV01', message: 'Thiếu họ tên' },
      { row: 4, key: '', message: 'Trống MSSV' },
    ]);
    fixture.detectChanges();
  });

  it('hiển thị tiêu đề đếm số lỗi, nhãn cột khóa và từng dòng lỗi', () => {
    const text = (fixture.nativeElement as HTMLElement).textContent ?? '';
    expect(text).toContain('Chi tiết các dòng lỗi (2)');
    expect(text).toContain('MSSV');
    expect(text).toContain('SV01');
    expect(text).toContain('Thiếu họ tên');
    expect(text).toContain('Trống MSSV');
  });
});
