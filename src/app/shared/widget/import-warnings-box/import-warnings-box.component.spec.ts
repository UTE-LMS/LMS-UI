import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ImportWarningsBoxComponent } from './import-warnings-box.component';

describe('ImportWarningsBoxComponent', () => {
  let fixture: ComponentFixture<ImportWarningsBoxComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ImportWarningsBoxComponent],
    }).compileComponents();

    fixture = TestBed.createComponent(ImportWarningsBoxComponent);
  });

  it('ẩn hoàn toàn khi mảng warnings rỗng và hiển thị danh sách khi có cảnh báo', () => {
    fixture.componentRef.setInput('warnings', []);
    fixture.detectChanges();
    expect((fixture.nativeElement as HTMLElement).textContent?.trim()).toBe('');

    fixture.componentRef.setInput('warnings', ['Cảnh báo 1', 'Cảnh báo 2']);
    fixture.componentRef.setInput('title', 'Cảnh báo kiểm tra');
    fixture.detectChanges();

    const text = (fixture.nativeElement as HTMLElement).textContent ?? '';
    expect(text).toContain('Cảnh báo kiểm tra (2)');
    expect(text).toContain('Cảnh báo 1');
    expect(text).toContain('Cảnh báo 2');
  });

  it('hiển thị thông báo cắt ngắn khi warningsTruncated = true kèm totalWarningCount', () => {
    fixture.componentRef.setInput('warnings', ['Cảnh báo 1', 'Cảnh báo 2']);
    fixture.componentRef.setInput('totalWarningCount', 180);
    fixture.componentRef.setInput('warningsTruncated', true);
    fixture.detectChanges();

    const text = (fixture.nativeElement as HTMLElement).textContent ?? '';
    expect(text).toContain('Cảnh báo (180)');
    expect(text).toContain('Đang hiển thị 2 cảnh báo đầu tiên trên tổng số 180 cảnh báo.');
  });
});
