import { ChangeDetectionStrategy, Component } from '@angular/core';
import { BugReportModalComponent } from '@component-shared/bug-report-modal/bug-report-modal.component';
import { SystemConstant } from '@constants/system.constant';
import langDataEn from '@languages/en.json';
import langDataVi from '@languages/vi.json';

@Component({
  selector: 'app-management-footer',
  templateUrl: './management-footer.component.html',
  styleUrl: './management-footer.component.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [BugReportModalComponent],
})
export class ManagementFooterComponent {
  currYear = new Date().getFullYear();
  revison = SystemConstant.REVISON;

  langData: Record<string, string> = (localStorage.getItem('language') === 'en' ? langDataEn : langDataVi).LAYOUT.MNG.FOOTER;
}
