import { Component, signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { FormControl, FormsModule, ReactiveFormsModule } from '@angular/forms';
import { PaginatedSelect } from '@builder/paginated-select.builder';
import { PaginatedSelectComponent } from './paginated-select.component';

interface IMockOption {
  id: string;
  name: string;
  closed?: boolean;
}

function createMockSelect(initial: IMockOption[]): PaginatedSelect<IMockOption> {
  const items = signal<IMockOption[]>(initial);
  const loading = signal(false);
  const loadingMore = signal(false);
  const last = signal(false);
  const totalElements = signal(initial.length);
  const page = signal(0);
  const search = signal('');
  const error = signal(false);
  const initialized = signal(true);

  return {
    items: items.asReadonly(),
    options: items.asReadonly(),
    loading: loading.asReadonly(),
    loadingMore: loadingMore.asReadonly(),
    last: last.asReadonly(),
    totalElements: totalElements.asReadonly(),
    page: page.asReadonly(),
    search: search.asReadonly(),
    error: error.asReadonly(),
    initialized: initialized.asReadonly(),
    loadInitial: vi.fn(),
    onOpenChange: vi.fn(),
    onSearch: vi.fn(),
    loadMore: vi.fn(),
    reload: vi.fn(),
    syncSelected: vi.fn(),
    pinItems: vi.fn(),
    reset: vi.fn(),
  };
}

@Component({
  imports: [FormsModule, ReactiveFormsModule, PaginatedSelectComponent],
  template: `
    <app-paginated-select
      selectId="test-ngmodel-select"
      [select]="select"
      [labelFn]="labelOf"
      [disabledFn]="isOptionDisabled"
      [(ngModel)]="picked"
    />
    <app-paginated-select
      selectId="test-fc-select"
      mode="multiple"
      [select]="select"
      [labelFn]="labelOf"
      [enableRemote]="enableRemote()"
      [staticOptions]="staticList()"
      [formControl]="fc"
    />
  `,
})
class TestHostComponent {
  readonly select = createMockSelect([
    { id: '1', name: 'Mục 1' },
    { id: '2', name: 'Mục 2', closed: true },
  ]);
  readonly picked = signal<string | null>('1');
  readonly fc = new FormControl<string[]>(['1'], { nonNullable: true });
  readonly enableRemote = signal(true);
  readonly staticList = signal<IMockOption[] | null>(null);
  readonly labelOf = (o: IMockOption): string => o.name;
  readonly isOptionDisabled = (o: IMockOption): boolean => Boolean(o.closed);
}

describe('PaginatedSelectComponent', () => {
  let fixture: ComponentFixture<TestHostComponent>;
  let host: TestHostComponent;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [TestHostComponent],
    }).compileComponents();

    fixture = TestBed.createComponent(TestHostComponent);
    host = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('gắn selectId xuống nz-select và đồng bộ giá trị qua ngModel lẫn FormControl', async () => {
    await fixture.whenStable();
    fixture.detectChanges();
    const el = fixture.nativeElement as HTMLElement;
    expect(el.querySelector('#test-ngmodel-select')).not.toBeNull();
    expect(el.querySelector('#test-fc-select')).not.toBeNull();

    host.fc.disable();
    fixture.detectChanges();
    const selects = fixture.debugElement.queryAll(de => de.componentInstance instanceof PaginatedSelectComponent);
    const second = selects[1].componentInstance as PaginatedSelectComponent<IMockOption>;
    expect(second['isDisabled']()).toBe(true);
  });

  it('chuyển tiếp onOpenChange, onSearch, loadMore khi enableRemote = true và bỏ qua khi false', () => {
    const selects = fixture.debugElement.queryAll(de => de.componentInstance instanceof PaginatedSelectComponent);
    const first = selects[0].componentInstance as PaginatedSelectComponent<IMockOption>;
    const second = selects[1].componentInstance as PaginatedSelectComponent<IMockOption>;

    first['handleOpenChange'](true);
    first['handleSearch']('CNTT');
    first['handleScrollToBottom']();
    expect(host.select.onOpenChange).toHaveBeenCalledWith(true);
    expect(host.select.onSearch).toHaveBeenCalledWith('CNTT');
    expect(host.select.loadMore).toHaveBeenCalledTimes(1);

    vi.clearAllMocks();
    host.enableRemote.set(false);
    host.staticList.set([{ id: 's1', name: 'Static' }]);
    fixture.detectChanges();

    second['handleOpenChange'](true);
    second['handleSearch']('abc');
    second['handleScrollToBottom']();
    expect(host.select.onOpenChange).not.toHaveBeenCalled();
    expect(host.select.onSearch).not.toHaveBeenCalled();
    expect(host.select.loadMore).not.toHaveBeenCalled();
    expect(second['displayedOptions']()).toEqual([{ id: 's1', name: 'Static' }]);
  });
});
