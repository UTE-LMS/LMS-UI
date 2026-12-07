import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ImportTemplateFormat } from '@services/common/import-file.util';
import { ImportGuideBannerComponent } from './import-guide-banner.component';

describe('ImportGuideBannerComponent', () => {
  let fixture: ComponentFixture<ImportGuideBannerComponent>;
  let component: ImportGuideBannerComponent;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ImportGuideBannerComponent],
    }).compileComponents();

    fixture = TestBed.createComponent(ImportGuideBannerComponent);
    component = fixture.componentInstance;
    fixture.componentRef.setInput('title', 'Hướng dẫn mẫu');
    fixture.componentRef.setInput('text', 'Cột bắt buộc: code, name.');
    fixture.detectChanges();
  });

  it('hiển thị hướng dẫn và phát định dạng csv/xlsx khi bấm nút tải mẫu', () => {
    const emitted: ImportTemplateFormat[] = [];
    component.downloadTemplate.subscribe(fmt => emitted.push(fmt));

    const el = fixture.nativeElement as HTMLElement;
    expect(el.textContent).toContain('Hướng dẫn mẫu');
    expect(el.textContent).toContain('Cột bắt buộc: code, name.');

    el.querySelector<HTMLButtonElement>('#btn-template-csv')?.click();
    el.querySelector<HTMLButtonElement>('#btn-template-xlsx')?.click();
    expect(emitted).toEqual(['csv', 'xlsx']);
  });
});
