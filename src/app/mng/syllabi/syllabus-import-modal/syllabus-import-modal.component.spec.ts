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

  it('mở modal wizard bước 1 và tải danh sách nhóm học kỳ theo năm học khi openImportModal()', () => {
    const syllabusSvc = {} as SyllabusService;
    const termSvc = {
      getGroupedTerms: vi.fn(() => of([
        {
          academicYear: '2025-2026',
          terms: [{ id: 't1', code: '2025-2026-HK1', academicYear: '2025-2026', semester: 1, sortOrder: 20251, status: 'OPEN' }],
        },
      ])),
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
    expect(termSvc.getGroupedTerms).not.toHaveBeenCalled();

    ctrl.openImportModal();
    fixture.componentRef.setInput('ctrl', ctrl);
    fixture.detectChanges();

    expect(termSvc.getGroupedTerms).toHaveBeenCalledTimes(1);
    expect(ctrl.termGroups().length).toBe(1);
    expect(document.body.textContent).toContain('Chọn tệp Đề cương');
  });
});
