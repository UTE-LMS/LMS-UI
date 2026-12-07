import { ComponentFixture, TestBed } from '@angular/core/testing';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { AuditReasonModalComponent } from './audit-reason-modal.component';

describe('AuditReasonModalComponent', () => {
  let fixture: ComponentFixture<AuditReasonModalComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [AuditReasonModalComponent],
    }).compileComponents();

    fixture = TestBed.createComponent(AuditReasonModalComponent);
  });

  it('hiển thị tiêu đề, ô nhập lý do, thông báo lỗi và phát submitted khi xác nhận', () => {
    const submitSpy = vi.fn();
    fixture.componentInstance.submitted.subscribe(submitSpy);
    fixture.componentRef.setInput('visible', true);
    fixture.componentRef.setInput('title', 'Mở lại sổ điểm');
    fixture.componentRef.setInput('reasonInputId', 'testReasonInput');
    fixture.componentRef.setInput('errorMessage', 'Cần nhập lý do.');
    fixture.componentRef.setInput('okText', 'Xác nhận mở lại');
    fixture.detectChanges();

    expect(document.querySelector('#testReasonInput')).not.toBeNull();
    expect(document.body.textContent).toContain('Cần nhập lý do.');

    const btns = Array.from(document.querySelectorAll('button'));
    const okBtn = btns.find(b => b.textContent?.includes('Xác nhận mở lại'));
    okBtn?.click();
    expect(submitSpy).toHaveBeenCalled();
  });
});
