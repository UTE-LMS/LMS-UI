import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { DotStoryComponent } from './dot-story.component';

describe('DotStoryComponent', () => {
  // jsdom không vẽ được canvas; trả về null như trình duyệt không hỗ trợ để component bỏ qua phần vẽ.
  beforeEach(() => vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(null));
  afterEach(() => vi.restoreAllMocks());

  const setup = async (): Promise<{ el: HTMLElement; goTo: (stage: number) => void; }> => {
    await TestBed.configureTestingModule({
      imports: [DotStoryComponent],
      providers: [provideRouter([])],
    }).compileComponents();
    const fixture = TestBed.createComponent(DotStoryComponent);
    fixture.componentRef.setInput('ctaLabel', 'Đăng nhập');
    fixture.componentRef.setInput('ctaLink', '/auth/login');
    fixture.detectChanges();
    return {
      el: fixture.nativeElement as HTMLElement,
      goTo: stage => {
        fixture.componentInstance.stage.set(stage);
        fixture.detectChanges();
      },
    };
  };

  it('màn 1 hiện lời mở đầu và nút chính; sang màn 2 thì đổi sang phần truy vết', async () => {
    const { el, goTo } = await setup();
    expect(el.querySelector('.is-on h1')).not.toBeNull();
    expect(el.querySelector('.is-on [data-testid="landing-cta"]')?.getAttribute('href')).toBe('/auth/login');
    goTo(1);
    expect(el.querySelectorAll('.is-on')).toHaveLength(1);
    expect(el.querySelector('.is-on')?.textContent).toContain('truy được về điểm gốc');
  });
});
