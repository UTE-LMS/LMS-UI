import { HttpErrorResponse } from '@angular/common/http';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { IAssessmentAttainmentByClo } from '@models/assessment/assessment.model';
import { IImportAttainmentPreview } from '@models/assessment/score-import.model';
import { ScoreImportService } from '@services/assessment/score-import.service';
import { of, Subject, throwError } from 'rxjs';
import { describe, expect, it, vi } from 'vitest';
import { ImportAttainmentPreviewComponent } from './import-attainment-preview.component';

// DỮ LIỆU THỬ NGHIỆM
const clo = (extra: Partial<IAssessmentAttainmentByClo> = {}): IAssessmentAttainmentByClo => ({
  cloId: 'c1', cloCode: 'CLO1', passed: 2, failed: 1, insufficientData: 1,
  mean: 0.5, passRate: 2 / 3, passThreshold: 0.5, dataCompleteness: 0.75, ...extra,
});

const preview = (extra: Partial<IImportAttainmentPreview> = {}): IImportAttainmentPreview => ({
  batchId: 'b1', assessmentId: 'a1', reimportPolicy: 'REJECT_ON_CONFLICT',
  newScoreCount: 6, overwrittenScoreCount: 0, changedScoreCount: 0, current: null,
  expected: { calculatedAt: '2026-12-26T00:00:00Z', enrolledCount: 4, byClo: [clo()] },
  ...extra,
});

describe('ImportAttainmentPreviewComponent (ADR 0028)', () => {
  let fixture: ComponentFixture<ImportAttainmentPreviewComponent>;
  const svc = { getAttainmentPreview: vi.fn() };

  const root = () => fixture.nativeElement as HTMLElement;
  const text = () => (root().textContent ?? '').replace(/\s+/g, ' ');
  const cell = (id: string) => (root().querySelector(`[data-testid="${id}"]`)?.textContent ?? '').replace(/\s+/g, ' ').trim();

  function setup(): void {
    TestBed.configureTestingModule({
      imports: [ImportAttainmentPreviewComponent],
      providers: [provideRouter([]), { provide: ScoreImportService, useValue: svc }],
    });
    fixture = TestBed.createComponent(ImportAttainmentPreviewComponent);
    fixture.componentRef.setInput('batchId', 'b1');
    fixture.detectChanges();
  }

  it('hiển thị trạng thái đang tính', () => {
    svc.getAttainmentPreview.mockReturnValue(new Subject());
    setup();
    expect(text()).toContain('Đang tính mức đạt dự kiến');
  });

  it('hiển thị số đạt kèm mẫu số, số thiếu dữ liệu trên sĩ số và nhãn "Dự kiến, chưa lưu"', () => {
    svc.getAttainmentPreview.mockReturnValue(of(preview()));
    setup();
    expect(svc.getAttainmentPreview).toHaveBeenCalledWith('b1');
    expect(text()).toContain('Dự kiến, chưa lưu');
    expect(cell('expected-c1')).toBe('2/3 SV (66.7%)');
    expect(text()).toContain('1/4 SV');
    expect(text()).toContain('Thêm mới 6 ô điểm');
    expect(text()).not.toContain('Đạt (đang lưu)');
    expect(text()).not.toContain('Ghi đè');
  });

  it('ghi đè: hiển thị số ô bị đổi và kết quả đang lưu để so sánh', () => {
    svc.getAttainmentPreview.mockReturnValue(of(preview({
      reimportPolicy: 'OVERWRITE', newScoreCount: 2, overwrittenScoreCount: 4, changedScoreCount: 1,
      current: {
        calculatedAt: '2026-12-25T00:00:00Z', enrolledCount: 4,
        byClo: [clo({ passed: 1, failed: 1, insufficientData: 2, passRate: 0.5 })],
      },
    })));
    setup();
    expect(text()).toContain('Ghi đè 4 ô (1 ô đổi giá trị)');
    expect(cell('current-c1')).toBe('1/2 SV (50.0%)');
  });

  it('thiếu dữ liệu: ghi "Chưa đủ dữ liệu", không hiển thị 0%', () => {
    svc.getAttainmentPreview.mockReturnValue(of(preview({
      expected: {
        calculatedAt: '2026-12-26T00:00:00Z', enrolledCount: 4,
        byClo: [clo({ passed: 0, failed: 0, insufficientData: 4, mean: null, passRate: null, dataCompleteness: 0 })],
      },
    })));
    setup();
    expect(cell('expected-c1')).toBe('Chưa đủ dữ liệu');
    expect(text()).toContain('4/4 SV');
  });

  it('CLO thiếu ngưỡng đạt (422): nêu đúng lý do backend trả, không hiển thị bảng số', () => {
    const message = 'CLO CLO1 chưa có ngưỡng đạt (passThreshold) hợp lệ trong khoảng (0, 1]';
    svc.getAttainmentPreview.mockReturnValue(throwError(() => new HttpErrorResponse({
      status: 422, error: { status: 422, code: 'BUSINESS_RULE_VIOLATION', message },
    })));
    setup();
    expect(text()).toContain(message);
    expect(root().querySelector('table')).toBeNull();
  });

  it('lỗi máy chủ: thử lại thì hiển thị được kết quả', () => {
    svc.getAttainmentPreview.mockReturnValueOnce(throwError(() => new HttpErrorResponse({ status: 503 })));
    setup();
    expect(root().querySelector('table')).toBeNull();

    svc.getAttainmentPreview.mockReturnValue(of(preview()));
    const retry = Array.from(root().querySelectorAll('button')).find(b => b.textContent?.includes('Thử lại'));
    retry?.click();
    fixture.detectChanges();
    expect(cell('expected-c1')).toBe('2/3 SV (66.7%)');
  });
});
