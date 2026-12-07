import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { SyllabusService } from '@services/course/syllabus.service';
import { TermService } from '@services/course/term.service';
import { ToastrService } from 'ngx-toastr';
import { of } from 'rxjs';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { createSyllabusImportController } from './syllabus-import.controller';
import { SyllabusImportModalComponent } from './syllabus-import-modal.component';

describe('SyllabusImportModalComponent', () => {
  let fixture: ComponentFixture<SyllabusImportModalComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [SyllabusImportModalComponent],
      providers: [provideRouter([])],
    }).compileComponents();

    fixture = TestBed.createComponent(SyllabusImportModalComponent);
  });

  it('mở modal wizard bước 1 và tải danh sách học kỳ hiệu lực khi openImportModal()', () => {
    const syllabusSvc = {} as SyllabusService;
    const termSvc = {
      getTerms: vi.fn(() => of({ content: [], page: 0, size: 20, totalElements: 0, totalPages: 1, last: true })),
    } as unknown as TermService;
    const alert = { error: vi.fn(), warning: vi.fn(), success: vi.fn() } as unknown as ToastrService;

    const ctrl = TestBed.runInInjectionContext(() => createSyllabusImportController({
      syllabusSvc,
      termSvc,
      alert,
      getCourseId: () => 'course-1',
      getCourseCode: () => 'CS101',
      onImported: vi.fn(),
    }));
    expect(termSvc.getTerms).not.toHaveBeenCalled();

    ctrl.openImportModal();
    fixture.componentRef.setInput('ctrl', ctrl);
    fixture.detectChanges();

    expect(termSvc.getTerms).toHaveBeenCalledTimes(1);
    expect(document.body.textContent).toContain('Chọn tệp Đề cương');
  });
});
