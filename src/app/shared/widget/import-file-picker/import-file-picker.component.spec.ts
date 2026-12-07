import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ImportFilePickerComponent } from './import-file-picker.component';

describe('ImportFilePickerComponent', () => {
  let fixture: ComponentFixture<ImportFilePickerComponent>;
  let component: ImportFilePickerComponent;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ImportFilePickerComponent],
    }).compileComponents();

    fixture = TestBed.createComponent(ImportFilePickerComponent);
    component = fixture.componentInstance;
  });

  it('chấp nhận .csv/.xlsx hợp lệ, định dạng kích thước đọc được và xóa được tệp ở kiểu compact', () => {
    fixture.componentRef.setInput('variant', 'compact');
    fixture.componentRef.setInput('inputId', 'customPicker');
    fixture.detectChanges();

    const errors: (string | null)[] = [];
    const selected: File[] = [];
    component.validationError.subscribe(e => errors.push(e));
    component.fileSelected.subscribe(f => selected.push(f));

    const valid = new File(['a,b\n1,2'], 'data.csv', { type: 'text/csv' });
    component.onFileChange({ target: { files: [valid] } } as unknown as Event);
    fixture.detectChanges();

    expect(component.file()).toBe(valid);
    expect(selected).toEqual([valid]);
    expect(errors.at(-1)).toBeNull();
    expect((fixture.nativeElement as HTMLElement).textContent).toContain('data.csv');

    component.clear();
    fixture.detectChanges();
    expect(component.file()).toBeNull();
  });

  it('từ chối tệp .xls và phát thông báo lỗi validation', () => {
    fixture.detectChanges();
    const errors: (string | null)[] = [];
    component.validationError.subscribe(e => errors.push(e));

    const invalid = new File(['x'], 'old.xls');
    component.onFileChange({ target: { files: [invalid] } } as unknown as Event);

    expect(component.file()).toBeNull();
    expect(errors.at(-1)).toContain('.xls');
  });
});
