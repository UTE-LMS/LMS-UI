import {
  ChangeDetectionStrategy,
  Component,
  computed,
  effect,
  inject,
  input,
  output,
  signal,
  untracked,
} from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import {
  AbstractControl,
  FormsModule,
  NonNullableFormBuilder,
  ReactiveFormsModule,
  ValidationErrors,
  Validators,
} from '@angular/forms';
import { IAcademicYearGroup } from '@models/course/term.model';
import { toApiError, toUserError } from '@services/common/api-error.util';
import { TermService } from '@services/course/term.service';
import { AlertBannerComponent } from '@widget/alert-banner/alert-banner.component';
import { FieldErrorDisplayComponent } from '@widget/field-error-display/field-error-display.component';
import { NzButtonModule } from 'ng-zorro-antd/button';
import { NzFormModule } from 'ng-zorro-antd/form';
import { NzInputModule } from 'ng-zorro-antd/input';
import { NzModalModule } from 'ng-zorro-antd/modal';
import { ToastrService } from 'ngx-toastr';

const ACADEMIC_YEAR_REGEX = /^(\d{4})-(\d{4})$/;

function academicYearValidator(control: AbstractControl): ValidationErrors | null {
  const value = String(control.value ?? '').trim();
  if (!value) {
    return null;
  }
  const match = ACADEMIC_YEAR_REGEX.exec(value);
  if (!match) {
    return { academicYearFormat: true };
  }
  const startYear = Number(match[1]);
  const endYear = Number(match[2]);
  if (endYear !== startYear + 1) {
    return { academicYearNotConsecutive: true };
  }
  return null;
}

/**
 * Modal Tạo năm học mới (F05a US-18, ADR 0018):
 * Nhập `YYYY-YYYY`, backend tự sinh 3 học kỳ HK1, HK2, HK3 ở trạng thái OPEN.
 */
@Component({
  selector: 'app-term-modal',
  templateUrl: './term-modal.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    FormsModule,
    ReactiveFormsModule,
    NzModalModule,
    NzButtonModule,
    NzFormModule,
    NzInputModule,
    AlertBannerComponent,
    FieldErrorDisplayComponent,
  ],
})
export class TermModalComponent {
  private readonly termSvc = inject(TermService);
  private readonly fb = inject(NonNullableFormBuilder);
  private readonly alert = inject(ToastrService);

  readonly isVisible = input<boolean>(false);

  readonly visibleChange = output<boolean>();
  readonly savedSuccess = output<IAcademicYearGroup>();

  readonly isSubmitting = signal(false);
  readonly submitError = signal<string | null>(null);

  readonly termForm = this.fb.group({
    academicYear: ['', [Validators.required, academicYearValidator]],
  });

  private readonly academicYearInput = toSignal(this.termForm.controls.academicYear.valueChanges, {
    initialValue: '',
  });

  readonly academicYearErrorMsg = computed<string>(() => {
    const ctrl = this.termForm.controls.academicYear;
    void this.academicYearInput();
    if (!(ctrl.dirty || ctrl.touched) || !ctrl.errors) {
      return '';
    }
    if (ctrl.hasError('required')) {
      return 'Vui lòng nhập năm học.';
    }
    if (ctrl.hasError('academicYearFormat')) {
      return 'Năm học phải theo định dạng YYYY-YYYY (ví dụ: 2025-2026).';
    }
    if (ctrl.hasError('academicYearNotConsecutive')) {
      return 'Năm kết thúc phải bằng năm bắt đầu + 1 (ví dụ: 2025-2026).';
    }
    return '';
  });

  readonly previewTerms = computed<{ code: string; label: string; }[]>(() => {
    const trimmed = this.academicYearInput().trim();
    const match = ACADEMIC_YEAR_REGEX.exec(trimmed);
    if (!match) {
      return [];
    }
    const startYear = Number(match[1]);
    const endYear = Number(match[2]);
    if (endYear !== startYear + 1) {
      return [];
    }
    return [1, 2, 3].map(sem => ({
      code: `${trimmed}-HK${sem}`,
      label: `Học kỳ ${sem} · Đang mở`,
    }));
  });

  constructor() {
    effect(() => {
      if (this.isVisible()) {
        untracked(() => {
          this.submitError.set(null);
          this.termForm.reset({ academicYear: '' });
        });
      }
    });
  }

  onVisibleChange(visible: boolean): void {
    if (!visible && this.isVisible()) {
      this.visibleChange.emit(false);
    }
  }

  handleCancel(): void {
    if (!this.isSubmitting()) {
      this.visibleChange.emit(false);
    }
  }

  submitTerm(): void {
    if (this.isSubmitting()) {
      return;
    }
    this.submitError.set(null);
    const ctrl = this.termForm.controls.academicYear;
    const trimmed = ctrl.value.trim();
    if (trimmed !== ctrl.value) {
      ctrl.setValue(trimmed);
    }
    ctrl.markAsDirty();
    ctrl.markAsTouched();
    ctrl.updateValueAndValidity({ onlySelf: true });

    if (this.termForm.invalid) {
      return;
    }

    this.isSubmitting.set(true);
    this.termSvc.createAcademicYear({ academicYear: trimmed }).subscribe({
      next: saved => {
        this.isSubmitting.set(false);
        const count = saved.terms?.length ?? 3;
        this.alert.success(`Đã tạo năm học ${saved.academicYear} gồm ${count} học kỳ`);
        this.visibleChange.emit(false);
        this.savedSuccess.emit(saved);
      },
      error: err => {
        this.isSubmitting.set(false);
        const message = toApiError(err)?.message ?? toUserError(err).message ?? 'Không thể tạo năm học';
        this.submitError.set(message);
        this.alert.error(message);
      },
    });
  }
}
