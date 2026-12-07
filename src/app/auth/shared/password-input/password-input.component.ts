import { ChangeDetectionStrategy, Component, forwardRef, input, output, signal } from '@angular/core';
import { ControlValueAccessor, FormsModule, NG_VALUE_ACCESSOR } from '@angular/forms';
import { NzInputModule } from 'ng-zorro-antd/input';
import { NzTooltipModule } from 'ng-zorro-antd/tooltip';

/**
 * Ô nhập mật khẩu dùng chung cho luồng xác thực: tích hợp nút ẩn/hiện mật khẩu và `ControlValueAccessor`.
 */
@Component({
  selector: 'app-password-input',
  imports: [FormsModule, NzInputModule, NzTooltipModule],
  templateUrl: './password-input.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
  providers: [
    {
      provide: NG_VALUE_ACCESSOR,
      useExisting: forwardRef(() => PasswordInputComponent),
      multi: true,
    },
  ],
})
export class PasswordInputComponent implements ControlValueAccessor {
  readonly inputId = input<string | null>(null);
  readonly placeholder = input<string>('Mật khẩu');
  readonly tooltipTitle = input<string>('Mật khẩu');
  readonly autocomplete = input<string>('current-password');

  readonly enterPressed = output<void>();

  protected readonly value = signal<string>('');
  protected readonly disabled = signal<boolean>(false);
  protected readonly showPassword = signal<boolean>(false);

  private onChange: (val: string) => void = () => undefined;
  private onTouched: () => void = () => undefined;

  writeValue(val: string | null): void {
    this.value.set(val ?? '');
  }

  registerOnChange(fn: (val: string) => void): void {
    this.onChange = fn;
  }

  registerOnTouched(fn: () => void): void {
    this.onTouched = fn;
  }

  setDisabledState(isDisabled: boolean): void {
    this.disabled.set(isDisabled);
  }

  protected onModelChange(nextValue: string): void {
    this.value.set(nextValue);
    this.onChange(nextValue);
  }

  protected markTouched(): void {
    this.onTouched();
  }

  protected toggleShow(): void {
    this.showPassword.update(prev => !prev);
  }
}
