import { ChangeDetectionStrategy, Component, input, model, output } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { SystemConstant } from '@constants/system.constant';
import { IFaculty } from '@models/faculty/faculty.model';
import { IUser } from '@models/user/user.model';
import { NzButtonModule } from 'ng-zorro-antd/button';
import { NzModalModule } from 'ng-zorro-antd/modal';

/**
 * Modal quản lý nhân sự quản lý Khoa (Trưởng khoa / Phó trưởng khoa), gồm danh sách hiện tại,
 * gán nhân sự mới và điều chuyển nhân sự sang Khoa khác (dùng `<nz-modal>` chuẩn).
 */
@Component({
  selector: 'app-faculty-pm-modal',
  imports: [FormsModule, NzModalModule, NzButtonModule],
  templateUrl: './faculty-pm-modal.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class FacultyPmModalComponent {
  readonly visible = input<boolean>(false);
  readonly isAdmin = input<boolean>(false);
  readonly faculty = input<IFaculty | null>(null);
  readonly assignedPms = input<readonly IUser[]>([]);
  readonly isPmsLoading = input<boolean>(false);
  readonly pmCandidates = input<readonly IUser[]>([]);
  readonly allFaculties = input<readonly IFaculty[]>([]);
  readonly availableTargetFaculties = input<readonly IFaculty[]>([]);
  readonly conflictError = input<string | null>(null);
  readonly isAssigningPm = input<boolean>(false);
  readonly transferringPm = input<IUser | null>(null);
  readonly canConfirmTransfer = input<boolean>(false);
  readonly isSubmittingTransfer = input<boolean>(false);

  readonly selectedPmUserId = model<string>('');
  readonly transferTargetFacultyId = model<string>('');
  readonly transferReason = model<string>('');

  readonly closed = output<void>();
  readonly assignRequested = output<void>();
  readonly removeRequested = output<IUser>();
  readonly transferOpened = output<IUser>();
  readonly transferCancelled = output<void>();
  readonly transferConfirmed = output<void>();

  protected formatManagerRoles(user: Pick<IUser, 'roles'>): string {
    const titles: string[] = [];
    for (const role of user.roles ?? []) {
      if (role === SystemConstant.ROLE.DEAN) {
        titles.push('Trưởng khoa');
      } else if (role === SystemConstant.ROLE.VICE_DEAN) {
        titles.push('Phó trưởng khoa');
      }
    }
    return titles.join(', ');
  }

  protected getCandidateFacultyCode(candidate: IUser): string | null {
    if (candidate.facultyCode) {
      return candidate.facultyCode;
    }
    if (!candidate.facultyId) {
      return null;
    }
    return this.allFaculties().find(f => f.id === candidate.facultyId)?.code ?? null;
  }
}
