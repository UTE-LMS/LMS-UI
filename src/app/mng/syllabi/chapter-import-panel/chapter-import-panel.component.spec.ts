import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ISyllabusChapterImportResponse } from '@models/course/syllabus.model';
import { ChapterImportPanelComponent } from './chapter-import-panel.component';

describe('ChapterImportPanelComponent', () => {
  let fixture: ComponentFixture<ChapterImportPanelComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ChapterImportPanelComponent],
    }).compileComponents();

    fixture = TestBed.createComponent(ChapterImportPanelComponent);
  });

  it('hiển thị lỗi fieldErrors và kết quả Thêm mới / Cập nhật / cảnh báo khi có dữ liệu', () => {
    fixture.componentRef.setInput('errorMessage', 'Tệp không hợp lệ');
    fixture.componentRef.setInput('fieldErrors', [{ field: 'Dòng 2', message: 'Trùng mã CH1' }]);
    fixture.detectChanges();

    let text = (fixture.nativeElement as HTMLElement).textContent ?? '';
    expect(text).toContain('Tệp không hợp lệ');
    expect(text).toContain('Trùng mã CH1');

    const result: ISyllabusChapterImportResponse = {
      syllabusId: 's1',
      totalRows: 3,
      importedCount: 2,
      updatedCount: 1,
      warnings: ['Chương CH3 chưa có CLO'],
      chapters: [],
    };
    fixture.componentRef.setInput('errorMessage', null);
    fixture.componentRef.setInput('fieldErrors', []);
    fixture.componentRef.setInput('importResult', result);
    fixture.detectChanges();

    text = (fixture.nativeElement as HTMLElement).textContent ?? '';
    expect(text).toContain('Thêm mới');
    expect(text).toContain('Cập nhật');
    expect(text).toContain('Chương CH3 chưa có CLO');
  });
});
