import {
  afterNextRender, ChangeDetectionStrategy, Component, DestroyRef, ElementRef, inject, input, NgZone, signal, viewChild,
} from '@angular/core';
import { RouterLink } from '@angular/router';
import { cloudLayout, createDots, dotProgress, IArea, IDot, IPlacement, questionLabels, sheetLayout, tracePath } from './dot-story.layout';

/** Màu của 6 CLO: ba sắc xanh dương cho PLO1, ba sắc xanh lục cho PLO2. */
const CLO_COLORS = ['#003b64', '#0072bc', '#5aa9dd', '#00695c', '#26a69a', '#80cbc4'];
const INK = '#003b64';
const ACCENT = '#ffc107';
const INTRO_MS = 700;
const MOVE_MS = 1100;
/** Chấm được chọn sẵn ở màn truy vết: câu 3, sinh viên 9. */
const DEFAULT_FOCUS = (8 * 12) + 2;

const clamp01 = (value: number): number => Math.min(1, Math.max(0, value));

/**
 * Hai màn cuộn đầu của trang giới thiệu. Màn 1: các ô điểm trộn lẫn. Cuộn xuống: chúng trượt vào bảng điểm và
 * hiện đường truy vết PLO → PI → CLO → ô điểm. Vị trí chấm do dot-story.layout.ts tính; component lo cuộn và vẽ canvas.
 */
@Component({
  selector: 'app-dot-story',
  templateUrl: './dot-story.component.html',
  styleUrl: './dot-story.component.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink],
})
export class DotStoryComponent {
  readonly ctaLabel = input.required<string>();
  readonly ctaLink = input.required<string>();

  private readonly zone = inject(NgZone);
  private readonly destroyRef = inject(DestroyRef);
  private readonly storyRef = viewChild.required<ElementRef<HTMLElement>>('story');
  private readonly areaRef = viewChild.required<ElementRef<HTMLElement>>('area');
  private readonly canvasRef = viewChild.required<ElementRef<HTMLCanvasElement>>('canvas');

  /** 0: màn mở đầu, 1: màn truy vết. */
  readonly stage = signal(0);

  private readonly dots = createDots();
  private area: IArea = { x: 0, y: 0, w: 0, h: 0 };
  private cloud: IPlacement[] = [];
  private sheet: IPlacement[] = [];
  private focusIndex = DEFAULT_FOCUS;
  /** Đám chấm đang ở đâu giữa màn 1 (0) và màn 2 (1). Đổi hướng cuộn giữa chừng thì đi lùi lại, không giật. */
  private progress = 0;
  private intro = 0;
  private frameId = 0;
  private lastTime = 0;

  constructor() {
    afterNextRender(() => {
      const ctx = this.canvasRef().nativeElement.getContext('2d');
      if (ctx) {
        // Vẽ ngoài zone để Angular không kiểm tra lại cả trang ở mỗi khung hình.
        this.zone.runOutsideAngular(() => this.start(ctx));
      }
    });
  }

  private start(ctx: CanvasRenderingContext2D): void {
    const canvas = ctx.canvas;
    const onScroll = (): void => {
      const scrolled = -this.storyRef().nativeElement.getBoundingClientRect().top;
      this.stage.set(scrolled > window.innerHeight * 0.25 ? 1 : 0);
      this.animate(ctx);
    };
    const onPointer = (event: PointerEvent): void => {
      this.pickDot(event.offsetX, event.offsetY);
      this.animate(ctx);
    };
    const resize = new ResizeObserver(() => {
      this.measure(ctx);
      this.animate(ctx);
    });
    resize.observe(canvas);
    resize.observe(this.areaRef().nativeElement);
    window.addEventListener('scroll', onScroll, { passive: true });
    canvas.addEventListener('pointermove', onPointer);
    canvas.addEventListener('pointerdown', onPointer);
    // Đo trước khi vẽ: khung hình đầu có thể chạy trước lần báo đầu tiên của ResizeObserver.
    this.measure(ctx);
    onScroll();

    this.destroyRef.onDestroy(() => {
      cancelAnimationFrame(this.frameId);
      resize.disconnect();
      window.removeEventListener('scroll', onScroll);
    });
  }

  /** Vẽ tới khi mọi thứ đứng yên rồi dừng hẳn, không chạy ngầm. */
  private animate(ctx: CanvasRenderingContext2D): void {
    if (this.frameId) {
      return;
    }
    this.lastTime = performance.now();
    const step = (now: number): void => {
      const elapsed = Math.max(0, now - this.lastTime);
      this.lastTime = now;
      const direction = Math.sign(this.stage() - this.progress);
      this.progress = clamp01(this.progress + (direction * elapsed / MOVE_MS));
      this.intro = clamp01(this.intro + (elapsed / INTRO_MS));
      this.draw(ctx);
      const isMoving = this.progress !== this.stage() || this.intro < 1;
      this.frameId = isMoving ? requestAnimationFrame(step) : 0;
    };
    this.frameId = requestAnimationFrame(step);
  }

  /** CSS quyết định vùng vẽ nằm đâu (`.area`); ở đây chỉ đo lại nên không lặp breakpoint trong mã. */
  private measure(ctx: CanvasRenderingContext2D): void {
    const canvasRect = ctx.canvas.getBoundingClientRect();
    const areaRect = this.areaRef().nativeElement.getBoundingClientRect();
    const ratio = Math.min(window.devicePixelRatio || 1, 2);
    ctx.canvas.width = Math.round(canvasRect.width * ratio);
    ctx.canvas.height = Math.round(canvasRect.height * ratio);
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    this.area = {
      x: areaRect.left - canvasRect.left, y: areaRect.top - canvasRect.top, w: areaRect.width, h: areaRect.height,
    };
    this.cloud = cloudLayout(this.dots, this.area);
    this.sheet = sheetLayout(this.dots, this.area);
  }

  /** Chọn ô điểm gần con trỏ nhất trong bán kính 28px; ô thiếu điểm không có gì để truy vết. */
  private pickDot(x: number, y: number): void {
    if (this.stage() === 0) {
      return;
    }
    let best = 28;
    this.sheet.forEach((place, index) => {
      const distance = Math.hypot(place.x - x, place.y - y);
      if (distance < best && !this.dots[index].missing) {
        best = distance;
        this.focusIndex = index;
      }
    });
  }

  private draw(ctx: CanvasRenderingContext2D): void {
    ctx.clearRect(0, 0, ctx.canvas.clientWidth, ctx.canvas.clientHeight);
    // Đường truy vết chỉ hiện khi các chấm gần vào chỗ.
    const trace = clamp01((this.progress - 0.75) * 4);
    const focus = this.dots[this.focusIndex];
    if (trace > 0) {
      this.drawTrace(ctx, focus, trace);
    }
    this.dots.forEach((dot, index) => {
      const k = dotProgress(this.progress, dot.seed);
      const from = this.cloud[index];
      const to = this.sheet[index];
      const isDimmed = dot.missing || dot.plo !== focus.plo;
      ctx.globalAlpha = dotProgress(this.intro, dot.seed) * (isDimmed ? 1 - (trace * 0.65) : 1);
      ctx.beginPath();
      ctx.arc(from.x + ((to.x - from.x) * k), from.y + ((to.y - from.y) * k), from.r + ((to.r - from.r) * k), 0, Math.PI * 2);
      if (dot.missing) {
        ctx.strokeStyle = INK;
        ctx.lineWidth = 1.25;
        ctx.stroke();
      } else {
        ctx.fillStyle = CLO_COLORS[dot.clo];
        ctx.fill();
      }
    });
    if (trace > 0) {
      this.drawFocus(ctx, trace);
    }
    ctx.globalAlpha = 1;
  }

  /** Bốn thẻ PLO → PI → CLO → ô điểm nối liền, một đường thả xuống chấm đang chọn, và số câu trên đầu cột. */
  private drawTrace(ctx: CanvasRenderingContext2D, focus: IDot, alpha: number): void {
    const { x: left, y, w: areaWidth } = this.area;
    const place = this.sheet[this.focusIndex];
    const texts = tracePath(focus);
    // Chữ lớn dần theo vùng vẽ để còn đọc được trên màn hình 2K, 4K.
    const fontSize = Math.min(20, Math.max(13, areaWidth / 62));
    ctx.font = `600 ${fontSize}px WorkSans, Arial, sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.globalAlpha = alpha;

    const height = fontSize + 15;
    const top = y + (height / 2);
    const widths = texts.map(text => ctx.measureText(text).width + 18);
    const total = widths.reduce((sum, w) => sum + w, 0);
    const gap = Math.max(6, Math.min(44, (areaWidth - total) / (texts.length - 1)));
    const lastX = left + total + (gap * 3) - (widths[3] / 2);
    ctx.strokeStyle = ACCENT;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(left + (widths[0] / 2), top);
    ctx.lineTo(lastX, top);
    ctx.bezierCurveTo(lastX, top + ((place.y - top) * 0.6), place.x, top + ((place.y - top) * 0.3), place.x, place.y);
    ctx.stroke();

    let x = left;
    texts.forEach((text, index) => {
      const isLast = index === texts.length - 1;
      ctx.fillStyle = isLast ? ACCENT : INK;
      ctx.beginPath();
      ctx.roundRect(x, top - (height / 2), widths[index], height, height / 2);
      ctx.fill();
      ctx.fillStyle = isLast ? INK : '#ffffff';
      ctx.fillText(text, x + (widths[index] / 2), top + 1);
      x += widths[index] + gap;
    });

    ctx.fillStyle = INK;
    // Viền trắng quanh số câu để đường nối chạy qua phía sau không làm khó đọc.
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 6;
    ctx.lineJoin = 'round';
    for (const label of questionLabels(this.area)) {
      ctx.strokeText(label.text, label.x, label.y);
      ctx.fillText(label.text, label.x, label.y);
    }
  }

  private drawFocus(ctx: CanvasRenderingContext2D, alpha: number): void {
    const place = this.sheet[this.focusIndex];
    ctx.globalAlpha = alpha;
    ctx.fillStyle = ACCENT;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(place.x, place.y, place.r * 1.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }
}
