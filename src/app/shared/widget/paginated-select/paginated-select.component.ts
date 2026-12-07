import {
  ChangeDetectionStrategy,
  Component,
  computed,
  forwardRef,
  input,
  output,
  signal,
} from '@angular/core';
import { ControlValueAccessor, FormsModule, NG_VALUE_ACCESSOR } from '@angular/forms';
import { PaginatedSelect } from '@builder/paginated-select.builder';
import { NzSelectModule } from 'ng-zorro-antd/select';
import { NzSpinModule } from 'ng-zorro-antd/spin';

export type PaginatedSelectValue = string | string[] | null;

/**
 * Thành phần bọc `nz-select` dùng chung cho dữ liệu phân trang / tìm kiếm từ server (`PaginatedSelect<T>`).
 * Hỗ trợ `ControlValueAccessor` cho cả `ngModel` và `formControlName`, đồng thời tích hợp chân dropdown "Đang tải thêm...".
 */
@Component({
  selector: 'app-paginated-select',
  imports: [FormsModule, NzSelectModule, NzSpinModule],
  templateUrl: './paginated-select.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
  providers: [
    {
      provide: NG_VALUE_ACCESSOR,
      useExisting: forwardRef(() => PaginatedSelectComponent),
      multi: true,
    },
  ],
})
export class PaginatedSelectComponent<T = unknown> implements ControlValueAccessor {
  readonly select = input.required<PaginatedSelect<T>>();
  readonly labelFn = input.required<(item: T) => string>();
  readonly valueFn = input<(item: T) => string>(item => (item as { id: string; }).id);
  readonly disabledFn = input<((item: T) => boolean) | null>(null);

  readonly mode = input<'default' | 'multiple'>('default');
  readonly allowClear = input<boolean>(true);
  readonly showSearch = input<boolean>(true);
  readonly placeholder = input<string>('Chọn...');
  readonly selectId = input<string | null>(null);
  readonly disabled = input<boolean>(false);
  readonly notFoundContent = input<string | null>(null);
  readonly loadingMoreText = input<string>('Đang tải thêm...');
  readonly enableRemote = input<boolean>(true);
  readonly staticOptions = input<readonly T[] | null>(null);
  readonly selectClass = input<string>('w-full');

  readonly valueChange = output<PaginatedSelectValue>();

  protected readonly value = signal<PaginatedSelectValue>(null);
  private readonly cvaDisabled = signal(false);

  protected readonly isDisabled = computed(() => this.disabled() || this.cvaDisabled());
  protected readonly displayedOptions = computed(() => this.staticOptions() ?? this.select().options());

  private onChange: (value: PaginatedSelectValue) => void = () => undefined;
  private onTouched: () => void = () => undefined;

  writeValue(val: PaginatedSelectValue): void {
    this.value.set(val ?? (this.mode() === 'multiple' ? [] : null));
  }

  registerOnChange(fn: (value: PaginatedSelectValue) => void): void {
    this.onChange = fn;
  }

  registerOnTouched(fn: () => void): void {
    this.onTouched = fn;
  }

  setDisabledState(isDisabled: boolean): void {
    this.cvaDisabled.set(isDisabled);
  }

  protected handleModelChange(nextValue: PaginatedSelectValue): void {
    this.value.set(nextValue);
    this.onChange(nextValue);
    this.valueChange.emit(nextValue);
  }

  protected handleOpenChange(open: boolean): void {
    if (!open) {
      this.onTouched();
    }
    if (this.enableRemote()) {
      this.select().onOpenChange(open);
    }
  }

  protected handleSearch(keyword: string): void {
    if (this.enableRemote()) {
      this.select().onSearch(keyword);
    }
  }

  protected handleScrollToBottom(): void {
    if (this.enableRemote()) {
      this.select().loadMore();
    }
  }

  protected isOptionDisabled(item: T): boolean {
    const fn = this.disabledFn();
    return fn ? fn(item) : false;
  }
}
