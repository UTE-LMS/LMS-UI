import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  inject,
  input,
  model,
  OnInit,
  output,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';
import { NzInputModule } from 'ng-zorro-antd/input';
import { debounceTime, distinctUntilChanged, map, Subject } from 'rxjs';

/**
 * Ô tìm kiếm chuẩn dùng chung: có kính lúp, nút xóa nhanh và hỗ trợ debounce tùy chọn.
 */
@Component({
  selector: 'app-search-input',
  imports: [FormsModule, NzInputModule],
  templateUrl: './search-input.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SearchInputComponent implements OnInit {
  private readonly destroyRef = inject(DestroyRef);
  private readonly searchInput$ = new Subject<string>();

  readonly value = model<string>('');
  readonly placeholder = input<string>('Tìm kiếm...');
  readonly inputId = input<string | null>(null);
  readonly inputType = input<'text' | 'search'>('text');
  readonly ariaLabel = input<string>('Tìm kiếm');
  readonly debounceMs = input<number>(0);
  readonly widthClass = input<string>('w-[260px]');
  readonly disabled = input<boolean>(false);

  readonly searchChange = output<string>();
  readonly cleared = output<void>();
  readonly submitted = output<string>();

  ngOnInit(): void {
    const ms = this.debounceMs();
    if (ms > 0) {
      this.searchInput$
        .pipe(
          map(keyword => keyword.trim()),
          debounceTime(ms),
          distinctUntilChanged(),
          takeUntilDestroyed(this.destroyRef),
        )
        .subscribe(keyword => this.searchChange.emit(keyword));
    }
  }

  onValueChange(nextValue: string): void {
    this.value.set(nextValue);
    if (this.debounceMs() > 0) {
      this.searchInput$.next(nextValue);
    } else {
      this.searchChange.emit(nextValue);
    }
  }

  clear(): void {
    this.value.set('');
    this.cleared.emit();
    if (this.debounceMs() > 0) {
      this.searchInput$.next('');
    } else {
      this.searchChange.emit('');
    }
  }

  onEnter(): void {
    this.submitted.emit(this.value().trim());
  }
}
