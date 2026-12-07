import { ComponentFixture, TestBed } from '@angular/core/testing';
import { SearchInputComponent } from './search-input.component';

describe('SearchInputComponent', () => {
  let fixture: ComponentFixture<SearchInputComponent>;
  let component: SearchInputComponent;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [SearchInputComponent],
    }).compileComponents();

    fixture = TestBed.createComponent(SearchInputComponent);
    component = fixture.componentInstance;
  });

  it('phát sự kiện ngay lập tức khi debounceMs = 0 và xóa giá trị khi bấm nút xóa', () => {
    fixture.detectChanges();
    const emitted: string[] = [];
    let clearedCount = 0;
    component.searchChange.subscribe(v => emitted.push(v));
    component.cleared.subscribe(() => { clearedCount += 1; });

    component.onValueChange('CNTT');
    fixture.detectChanges();
    expect(component.value()).toBe('CNTT');
    expect(emitted).toEqual(['CNTT']);

    const clearBtn = (fixture.nativeElement as HTMLElement).querySelector<HTMLButtonElement>('.search-clear-btn');
    expect(clearBtn).not.toBeNull();
    clearBtn?.click();
    fixture.detectChanges();

    expect(component.value()).toBe('');
    expect(clearedCount).toBe(1);
    expect(emitted).toEqual(['CNTT', '']);
  });

  it('trì hoãn phát sự kiện theo debounceMs khi debounceMs > 0', async () => {
    vi.useFakeTimers();
    try {
      fixture.componentRef.setInput('debounceMs', 300);
      fixture.detectChanges();

      const emitted: string[] = [];
      component.searchChange.subscribe(v => emitted.push(v));

      component.onValueChange('  OOP ');
      await vi.advanceTimersByTimeAsync(200);
      expect(emitted).toEqual([]);

      await vi.advanceTimersByTimeAsync(150);
      expect(emitted).toEqual(['OOP']);
    } finally {
      vi.useRealTimers();
    }
  });
});
