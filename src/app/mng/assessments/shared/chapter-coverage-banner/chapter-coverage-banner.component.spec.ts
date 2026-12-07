import { ComponentFixture, TestBed } from '@angular/core/testing';
import { IChapterCoverage } from '@models/assessment/assessment.model';
import { beforeEach, describe, expect, it } from 'vitest';
import { ChapterCoverageBannerComponent } from './chapter-coverage-banner.component';

describe('ChapterCoverageBannerComponent', () => {
  let fixture: ComponentFixture<ChapterCoverageBannerComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ChapterCoverageBannerComponent],
    }).compileComponents();

    fixture = TestBed.createComponent(ChapterCoverageBannerComponent);
  });

  it('ẩn khi chưa chọn chương nào', () => {
    fixture.componentRef.setInput('coverage', null);
    fixture.detectChanges();
    const el = fixture.nativeElement as HTMLElement;
    expect(el.textContent?.trim()).toBe('');
  });

  it('hiển thị role="alert" với CLO đã phủ và còn thiếu khi chưa đạt', () => {
    const cov: IChapterCoverage = {
      covered: false,
      chapters: [{ id: 'ch1', code: 'CH1', title: 'Chương 1', cloIds: ['c1', 'c2'], cloCodes: ['CLO1', 'CLO2'] }],
      requiredCloIds: ['c1', 'c2'],
      requiredCloCodes: ['CLO1', 'CLO2'],
      coveredCloIds: ['c1'],
      coveredCloCodes: ['CLO1'],
      missingCloIds: ['c2'],
      missingCloCodes: ['CLO2'],
      warnings: ['Thiếu câu hỏi cho CLO2'],
    };
    fixture.componentRef.setInput('coverage', cov);
    fixture.componentRef.setInput('showWarnings', true);
    fixture.detectChanges();

    const el = fixture.nativeElement as HTMLElement;
    const alert = el.querySelector<HTMLElement>('[role="alert"]');
    expect(alert).not.toBeNull();
    expect(alert?.textContent).toContain('CLO1');
    expect(alert?.textContent).toContain('Thiếu CLO2');
    expect(alert?.textContent).toContain('Thiếu câu hỏi cho CLO2');
  });

  it('hiển thị role="status" khi đã bao phủ đủ CLO', () => {
    const cov: IChapterCoverage = {
      covered: true,
      chapters: [{ id: 'ch1', code: 'CH1', title: 'Chương 1', cloIds: ['c1'], cloCodes: ['CLO1'] }],
      requiredCloIds: ['c1'],
      requiredCloCodes: ['CLO1'],
      coveredCloIds: ['c1'],
      coveredCloCodes: ['CLO1'],
      missingCloIds: [],
      missingCloCodes: [],
      warnings: [],
    };
    fixture.componentRef.setInput('coverage', cov);
    fixture.componentRef.setInput('showChapters', true);
    fixture.detectChanges();

    const el = fixture.nativeElement as HTMLElement;
    const status = el.querySelector<HTMLElement>('[role="status"]');
    expect(status).not.toBeNull();
    expect(status?.textContent).toContain('CLO1');
    expect(status?.textContent).toContain('CH1');
  });
});
