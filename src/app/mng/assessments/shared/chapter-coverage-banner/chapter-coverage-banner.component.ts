import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { IChapterCoverage } from '@models/assessment/assessment.model';

/**
 * Khối cảnh báo / xác nhận bao phủ CLO theo chương dùng chung cho màn soạn, xem duyệt và import bài đánh giá.
 * Chỉ hiển thị khi đã gắn chương; `role="alert"` cho trạng thái thiếu CLO, `role="status"` cho trạng thái đủ.
 */
@Component({
  selector: 'app-chapter-coverage-banner',
  templateUrl: './chapter-coverage-banner.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ChapterCoverageBannerComponent {
  readonly coverage = input<IChapterCoverage | null | undefined>(null);
  /** Tiêu đề khi thiếu CLO; ký hiệu `{missing}` được thay bằng danh sách mã CLO còn thiếu. */
  readonly warningTitle = input<string>('Cảnh báo: Bài kiểm tra chưa bao phủ đủ CLO của chương đã chọn!');
  readonly warningDescription = input<string | null>(null);
  readonly successTitle = input<string>('Đủ CLO theo chương:');
  readonly successPrefix = input<string>('Đã bao phủ đầy đủ');
  readonly showChapters = input<boolean>(false);
  readonly showWarnings = input<boolean>(false);
  readonly wrapperClass = input<string>('mt-4');

  protected readonly visible = computed(() => {
    const cc = this.coverage();
    return !!cc && cc.chapters.length > 0;
  });

  protected readonly isMissing = computed(() => {
    const cc = this.coverage();
    return !!cc && !cc.covered && cc.missingCloCodes.length > 0;
  });

  protected readonly resolvedWarningTitle = computed(() => {
    const cc = this.coverage();
    return this.warningTitle().replace('{missing}', cc ? cc.missingCloCodes.join(', ') : '');
  });
}
