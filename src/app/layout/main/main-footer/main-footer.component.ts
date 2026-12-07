import { ChangeDetectionStrategy, Component } from '@angular/core';
import { BugReportModalComponent } from '@component-shared/bug-report-modal/bug-report-modal.component';
import { SystemConstant } from '@constants/system.constant';
import langDataEn from '@languages/en.json';
import langDataVi from '@languages/vi.json';
import { NzGridModule } from 'ng-zorro-antd/grid';

@Component({
  selector: 'app-main-footer',
  templateUrl: './main-footer.component.html',
  styleUrl: './main-footer.component.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    NzGridModule,
    BugReportModalComponent,
  ],
})
export class MainFooterComponent {
  nowYear = new Date().getFullYear();
  revison = SystemConstant.REVISON;

  langData: Record<string, string> = (localStorage.getItem('language') === 'en' ? langDataEn : langDataVi).LAYOUT.MAIN.FOOTER;
}
