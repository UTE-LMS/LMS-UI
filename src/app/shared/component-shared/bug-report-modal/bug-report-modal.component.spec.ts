import { ComponentFixture, TestBed } from '@angular/core/testing';
import { BugsReportService } from '@services/common/bugs-report.service';
import { NzModalService } from 'ng-zorro-antd/modal';
import { NgxSpinnerService } from 'ngx-spinner';
import { ToastrService } from 'ngx-toastr';
import { of } from 'rxjs';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { BugReportModalComponent } from './bug-report-modal.component';

describe('BugReportModalComponent', () => {
  let fixture: ComponentFixture<BugReportModalComponent>;
  let component: BugReportModalComponent;
  let modalSvc: { create: ReturnType<typeof vi.fn>; };
  let bugsSvc: { submitBugsReport: ReturnType<typeof vi.fn>; };

  beforeEach(async () => {
    modalSvc = { create: vi.fn() };
    bugsSvc = { submitBugsReport: vi.fn(() => of({ status: 'success' })) };

    await TestBed.configureTestingModule({
      imports: [BugReportModalComponent],
      providers: [
        { provide: NzModalService, useValue: modalSvc },
        { provide: BugsReportService, useValue: bugsSvc },
        { provide: ToastrService, useValue: { success: vi.fn(), error: vi.fn() } },
        { provide: NgxSpinnerService, useValue: { show: vi.fn(), hide: vi.fn() } },
      ],
    })
      .overrideProvider(NzModalService, { useValue: modalSvc })
      .compileComponents();

    fixture = TestBed.createComponent(BugReportModalComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('mở modal báo cáo sự cố qua NzModalService và gửi khi có nội dung', () => {
    component.open();
    expect(modalSvc.create).toHaveBeenCalledTimes(1);

    component.bugReportData.otherInfo = 'Lỗi hiển thị biểu đồ';
    component.submitReport();
    expect(bugsSvc.submitBugsReport).toHaveBeenCalled();
  });
});

describe('BugReportModalComponent (runtime DI)', () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [BugReportModalComponent],
      providers: [
        { provide: BugsReportService, useValue: { submitBugsReport: vi.fn(() => of({ status: 'success' })) } },
        { provide: ToastrService, useValue: { success: vi.fn(), error: vi.fn() } },
        { provide: NgxSpinnerService, useValue: { show: vi.fn(), hide: vi.fn() } },
      ],
    }).compileComponents();
  });

  it('khởi tạo được qua NzModalModule mà không cần override NzModalService ở root', () => {
    const fixture = TestBed.createComponent(BugReportModalComponent);
    fixture.detectChanges();
    expect(fixture.componentInstance).toBeTruthy();
  });
});
