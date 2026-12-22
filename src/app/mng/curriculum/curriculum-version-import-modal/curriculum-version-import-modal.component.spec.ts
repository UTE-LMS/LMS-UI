import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { CourseService } from '@services/course/course.service';
import { ProgramVersionService } from '@services/program/program-version.service';
import { ToastrService } from 'ngx-toastr';
import { of } from 'rxjs';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { createCurriculumImportController } from './curriculum-import.controller';
import { CurriculumVersionImportModalComponent } from './curriculum-version-import-modal.component';

describe('CurriculumVersionImportModalComponent', () => {
  let fixture: ComponentFixture<CurriculumVersionImportModalComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [CurriculumVersionImportModalComponent],
      providers: [provideRouter([])],
    }).compileComponents();

    fixture = TestBed.createComponent(CurriculumVersionImportModalComponent);
  });

  it('mở modal wizard bước 0 và gọi downloadImportTemplate khi nhấn nút tải mẫu', () => {
    const versionSvc = {
      downloadImportTemplate: vi.fn(() => of(new Blob(['ploCode'], { type: 'text/csv' }))),
    } as unknown as ProgramVersionService;
    const courseSvc = {} as CourseService;
    const alert = { error: vi.fn(), warning: vi.fn(), success: vi.fn() } as unknown as ToastrService;

    const ctrl = createCurriculumImportController({
      versionSvc,
      courseSvc,
      alert,
      getProgramId: () => 'prog-1',
      onImported: vi.fn(),
    });
    ctrl.openImportModal();

    fixture.componentRef.setInput('ctrl', ctrl);
    fixture.detectChanges();

    const xlsxBtn = document.querySelector<HTMLButtonElement>('#btnDownloadPvXlsxTemplate');
    expect(xlsxBtn).not.toBeNull();
    xlsxBtn?.click();
    expect(versionSvc.downloadImportTemplate).toHaveBeenCalledWith('xlsx');
  });
  it('chuyển định dạng, xóa tệp cũ và tải đúng mẫu', () => {
    const versionSvc = {
      downloadImportTemplate: vi.fn(() => of(new Blob(['ploCode'], { type: 'text/csv' }))),
    } as unknown as ProgramVersionService;
    const ctrl = createCurriculumImportController({
      versionSvc,
      courseSvc: {} as CourseService,
      alert: { error: vi.fn(), warning: vi.fn(), success: vi.fn() } as unknown as ToastrService,
      getProgramId: () => 'prog-1',
      onImported: vi.fn(),
    });
    ctrl.openImportModal();
    ctrl.onProgramFilePicked(new File(['data'], 'version.xlsx'));
    fixture.componentRef.setInput('ctrl', ctrl);
    fixture.detectChanges();

    document.querySelector<HTMLButtonElement>('#btn-mode-pv-csv')?.click();
    fixture.detectChanges();
    expect(ctrl.selectedFile()).toBeNull();
    expect(document.querySelector<HTMLInputElement>('#programCsvFile')?.accept).toBe('.csv');
    expect(document.querySelector('#programXlsxFile')).toBeNull();
    document.querySelector<HTMLButtonElement>('#btnDownloadPvCsvTemplate')?.click();
    expect(versionSvc.downloadImportTemplate).toHaveBeenCalledWith('csv');

    ctrl.openImportModal();
    expect(ctrl.importMode()).toBe('xlsx');
  });
});
