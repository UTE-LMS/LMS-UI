import { ChangeDetectionStrategy, Component, input, model, output } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { NzButtonModule } from 'ng-zorro-antd/button';
import { NzInputModule } from 'ng-zorro-antd/input';
import { NzModalModule } from 'ng-zorro-antd/modal';

/**
 * Modal xác nhận kèm lý do giải trình phục vụ nhật ký kiểm toán (mở lại lớp học phần đã khóa sổ điểm).
 */
@Component({
  selector: 'app-audit-reason-modal',
  imports: [FormsModule, NzButtonModule, NzInputModule, NzModalModule],
  templateUrl: './audit-reason-modal.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AuditReasonModalComponent {
  readonly visible = model<boolean>(false);
  readonly reason = model<string>('');

  readonly title = input.required<string>();
  readonly description = input<string | null>(null);
  readonly showReason = input<boolean>(true);
  readonly reasonRequired = input<boolean>(true);
  readonly reasonLabel = input<string>('Lý do giải trình');
  readonly reasonHint = input<string | null>(null);
  readonly reasonPlaceholder = input<string>('Nhập lý do...');
  readonly reasonInputId = input<string>('auditReasonInput');
  readonly errorMessage = input<string | null>(null);
  readonly isSubmitting = input<boolean>(false);
  readonly okText = input<string>('Xác nhận');
  readonly cancelText = input<string>('Hủy');

  readonly submitted = output<void>();
  readonly cancelled = output<void>();

  protected handleCancel(): void {
    if (this.isSubmitting()) {
      return;
    }
    this.visible.set(false);
    this.cancelled.emit();
  }
}
