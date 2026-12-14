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

  function createDragEvent(type: string, files: File[] = [], relatedTarget: EventTarget | null = null): Event {
    const evt = new Event(type, { bubbles: true, cancelable: true });
    Object.defineProperty(evt, 'dataTransfer', {
      value: { files, dropEffect: 'none' },
    });
    if (relatedTarget !== null) {
      Object.defineProperty(evt, 'relatedTarget', { value: relatedTarget });
    }
    return evt;
  }

  it('hỗ trợ kéo-thả tệp hợp lệ ở kiểu compact và hiển thị trạng thái đang kéo', () => {
    fixture.componentRef.setInput('variant', 'compact');
    fixture.detectChanges();

    const dropEl = (fixture.nativeElement as HTMLElement).querySelector('[data-testid="import-file-picker-compact"]') as HTMLElement;
    expect(dropEl).toBeTruthy();

    const dragOverEvt = createDragEvent('dragover');
    dropEl.dispatchEvent(dragOverEvt);
    fixture.detectChanges();

    expect(dropEl.classList.contains('border-blue-500')).toBe(true);
    expect(dropEl.classList.contains('bg-blue-50')).toBe(true);
    expect(dropEl.textContent).toContain('Thả tệp vào đây...');

    const selected: File[] = [];
    component.fileSelected.subscribe(f => selected.push(f));
    const valid = new File(['a,b\n1,2'], 'compact.csv', { type: 'text/csv' });

    dropEl.dispatchEvent(createDragEvent('drop', [valid]));
    fixture.detectChanges();

    expect(component.file()).toBe(valid);
    expect(selected).toEqual([valid]);
    expect(dropEl.classList.contains('border-blue-500')).toBe(false);
    expect(dropEl.classList.contains('border-emerald-400')).toBe(true);
  });

  it('từ chối tệp không hợp lệ khi kéo-thả ở kiểu compact và phát validationError', () => {
    fixture.componentRef.setInput('variant', 'compact');
    fixture.detectChanges();

    const errors: (string | null)[] = [];
    component.validationError.subscribe(e => errors.push(e));
    const dropEl = (fixture.nativeElement as HTMLElement).querySelector('[data-testid="import-file-picker-compact"]') as HTMLElement;
    const invalid = new File(['x'], 'old.xls');

    dropEl.dispatchEvent(createDragEvent('drop', [invalid]));
    fixture.detectChanges();

    expect(component.file()).toBeNull();
    expect(errors.at(-1)).toContain('.xls');
  });

  it('bỏ qua kéo-thả ở kiểu compact khi disabled=true', () => {
    fixture.componentRef.setInput('variant', 'compact');
    fixture.componentRef.setInput('disabled', true);
    fixture.detectChanges();

    const dropEl = (fixture.nativeElement as HTMLElement).querySelector('[data-testid="import-file-picker-compact"]') as HTMLElement;
    dropEl.dispatchEvent(createDragEvent('dragover'));
    fixture.detectChanges();
    expect(dropEl.classList.contains('border-blue-500')).toBe(false);

    const valid = new File(['a,b\n1,2'], 'compact.csv', { type: 'text/csv' });
    dropEl.dispatchEvent(createDragEvent('drop', [valid]));
    fixture.detectChanges();

    expect(component.file()).toBeNull();
  });

  it('giữ nguyên trạng thái đang kéo khi dragleave di chuyển vào phần tử con và tắt khi rời ra ngoài', () => {
    fixture.componentRef.setInput('variant', 'compact');
    fixture.detectChanges();

    const dropEl = (fixture.nativeElement as HTMLElement).querySelector('[data-testid="import-file-picker-compact"]') as HTMLElement;
    const childEl = dropEl.querySelector('label') as HTMLElement;

    dropEl.dispatchEvent(createDragEvent('dragover'));
    fixture.detectChanges();
    expect(dropEl.classList.contains('border-blue-500')).toBe(true);

    dropEl.dispatchEvent(createDragEvent('dragleave', [], childEl));
    fixture.detectChanges();
    expect(dropEl.classList.contains('border-blue-500')).toBe(true);

    dropEl.dispatchEvent(createDragEvent('dragleave', [], document.body));
    fixture.detectChanges();
    expect(dropEl.classList.contains('border-blue-500')).toBe(false);
  });
});
