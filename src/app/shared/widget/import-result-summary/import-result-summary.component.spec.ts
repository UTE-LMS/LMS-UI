import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ImportResultSummaryComponent } from './import-result-summary.component';

describe('ImportResultSummaryComponent', () => {
  let fixture: ComponentFixture<ImportResultSummaryComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ImportResultSummaryComponent],
    }).compileComponents();

    fixture = TestBed.createComponent(ImportResultSummaryComponent);
    fixture.componentRef.setInput('items', [
      { label: 'Tổng số dòng', value: 10, tone: 'neutral' },
      { label: 'Thành công', value: 8, tone: 'success' },
      { label: 'Dòng bị lỗi', value: 2, tone: 'danger' },
    ]);
    fixture.detectChanges();
  });

  it('hiển thị đầy đủ các thẻ thống kê với nhãn và số lượng', () => {
    const text = (fixture.nativeElement as HTMLElement).textContent ?? '';
    expect(text).toContain('Tổng số dòng');
    expect(text).toContain('10');
    expect(text).toContain('Thành công');
    expect(text).toContain('8');
    expect(text).toContain('Dòng bị lỗi');
    expect(text).toContain('2');
  });
});
