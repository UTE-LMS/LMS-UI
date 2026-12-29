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

  it('bỏ cột courseCodes trong hướng dẫn, hiển thị luồng nhập liệu 3 bước và không hiển thị courseCount = 0 ở bước xem trước (ADR 0030)', () => {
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
    fixture.componentRef.setInput('ctrl', ctrl);
    fixture.detectChanges();

    const step0Text = document.body.textContent ?? '';
    expect(step0Text).not.toContain('courseCodes');
    expect(step0Text).toContain('(1) Import PLO/PI');
    expect(step0Text).toContain('(2) Import khung học phần vào phiên bản CTĐT');
    expect(step0Text).toContain('(3) Import đề cương & ánh xạ CLO–PI');

    // Chuyển sang CSV cũng không còn 11 cột hay courseCodes
    ctrl.setImportMode('csv');
    fixture.detectChanges();
    expect(document.body.textContent ?? '').toContain('10 cột');
    expect(document.body.textContent ?? '').not.toContain('courseCodes');

    // Bước 1 (preview): không hiển thị dòng Số Học phần gắn vào CTĐT: 0
    ctrl.importResult.set({
      programVersionId: null,
      programId: 'prog-1',
      version: '2026.1',
      status: 'ACTIVE',
      ploCount: 2,
      piCount: 4,
      courseCount: 0,
      warnings: [],
      plos: [],
      pis: [],
    });
    ctrl.importStep.set(1);
    fixture.detectChanges();

    const step1Text = document.body.textContent ?? '';
    expect(step1Text).not.toContain('Số Học phần gắn vào CTĐT');
    expect(document.querySelector('[data-testid="preview-courses-separate-note"]')?.textContent).toContain('Khung học phần');
  });
});
