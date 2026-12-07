import { ChangeDetectionStrategy, Component, inject, TemplateRef, ViewChild } from '@angular/core';
import { FormsModule } from '@angular/forms';
import langDataEn from '@languages/en.json';
import langDataVi from '@languages/vi.json';
import { IBugsReportDTO } from '@models/common/bugs-report.model';
import { BugsReportService } from '@services/common/bugs-report.service';
import { NzGridModule } from 'ng-zorro-antd/grid';
import { NzInputModule } from 'ng-zorro-antd/input';
import { NzModalModule, NzModalService } from 'ng-zorro-antd/modal';
import { NgxSpinnerService } from 'ngx-spinner';
import { ToastrService } from 'ngx-toastr';
import { finalize } from 'rxjs';

/**
 * Modal báo cáo sự cố dùng chung cho footer cổng công khai và khu vực quản lý.
 */
@Component({
  selector: 'app-bug-report-modal',
  imports: [FormsModule, NzGridModule, NzInputModule, NzModalModule],
  templateUrl: './bug-report-modal.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class BugReportModalComponent {
  private readonly bugsReportSvc = inject(BugsReportService);
  private readonly nzModalSvc = inject(NzModalService);
  private readonly alert = inject(ToastrService);
  private readonly spinner = inject(NgxSpinnerService);

  @ViewChild('bugReportTpl', { static: true }) bugReportTpl?: TemplateRef<unknown>;

  bugReportData: IBugsReportDTO = {
    errorDomain: '',
    errorUrl: '',
    ua: '',
    errorInfo: '',
    otherInfo: '',
    email: '',
  };

  protected readonly langDataSentry: Record<string, string> =
    (localStorage.getItem('language') === 'en' ? langDataEn : langDataVi).SENTRY;

  open(): void {
    if (!this.bugReportTpl) {
      return;
    }
    this.nzModalSvc.create({
      nzTitle: this.langDataSentry['SENTRY_ERR_TITLE_MANUAL'],
      nzContent: this.bugReportTpl,
      nzWidth: 600,
      nzOkText: this.langDataSentry['SENTRY_LABEL_SUBMIT'],
      nzCancelText: this.langDataSentry['SENTRY_LABEL_CLOSE'],
      nzOnOk: () => this.submitReport(),
    });
  }

  submitReport(): void {
    if (!this.bugReportData.otherInfo) {
      return;
    }
    this.bugReportData.errorDomain = window.location.hostname;
    this.bugReportData.errorUrl = window.location.href;
    this.bugReportData.errorInfo = 'USER_SUBMIT';
    this.bugReportData.ua = window.navigator.userAgent;
    this.spinner.show();
    this.bugsReportSvc
      .submitBugsReport(this.bugReportData)
      .pipe(finalize(() => { void this.spinner.hide(); }))
      .subscribe({
        next: res => {
          if (res.status === 'success') {
            this.alert.success(this.langDataSentry['SENTRY_SUBMIT_OK']);
            this.bugReportData.otherInfo = '';
          } else {
            this.alert.error(this.langDataSentry['SENTRY_SUBMIT_ERR']);
          }
        },
        error: () => {
          this.alert.error(this.langDataSentry['SENTRY_SUBMIT_ERR']);
        },
      });
  }
}
