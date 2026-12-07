import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';
import { FormGroup, ReactiveFormsModule } from '@angular/forms';
import { AlertBannerComponent } from '@widget/alert-banner/alert-banner.component';
import { FieldErrorDisplayComponent } from '@widget/field-error-display/field-error-display.component';
import { NzButtonModule } from 'ng-zorro-antd/button';
import { NzInputModule } from 'ng-zorro-antd/input';
import { NzModalModule } from 'ng-zorro-antd/modal';

/**
 * Modal Thêm mới hoặc Sửa thông tin Khoa (sử dụng `<nz-modal>` chuẩn thay thế overlay thủ công).
 */
@Component({
  selector: 'app-faculty-form-modal',
  imports: [
    ReactiveFormsModule,
    NzModalModule,
    NzButtonModule,
    NzInputModule,
    AlertBannerComponent,
    FieldErrorDisplayComponent,
  ],
  templateUrl: './faculty-form-modal.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class FacultyFormModalComponent {
  readonly visible = input<boolean>(false);
  readonly editingFacultyId = input<string | null>(null);
  readonly form = input.required<FormGroup>();
  readonly isSubmitting = input<boolean>(false);
  readonly errorMessage = input<string>('');

  readonly closed = output<void>();
  readonly submitted = output<void>();

  protected hasError(controlName: string, errorCode: string): boolean {
    const ctrl = this.form().get(controlName);
    return !!ctrl && (ctrl.dirty || ctrl.touched) && ctrl.hasError(errorCode);
  }

  protected hasNameError(): boolean {
    const ctrl = this.form().get('name');
    return !!ctrl && (ctrl.dirty || ctrl.touched) && (ctrl.hasError('required') || ctrl.hasError('blank'));
  }
}
