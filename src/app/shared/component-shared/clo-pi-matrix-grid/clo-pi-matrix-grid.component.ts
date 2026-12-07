import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { IClo, ICloPiLinkCell } from '@models/course/clo.model';
import { IPi } from '@models/program/plo-pi.model';
import { BloomLevelLabelComponent } from '@widget/level-label/bloom-level-label.component';

/**
 * Bảng ma trận liên kết CLO × PI dùng chung giữa trang công bố công khai và chi tiết phiên bản CTĐT.
 * Ô chưa liên kết hiển thị `—` (không hiển thị số 0 theo bất biến Q22).
 */
@Component({
  selector: 'app-clo-pi-matrix-grid',
  imports: [BloomLevelLabelComponent],
  templateUrl: './clo-pi-matrix-grid.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class CloPiMatrixGridComponent {
  readonly clos = input.required<readonly IClo[]>();
  readonly pis = input.required<readonly IPi[]>();
  readonly cellLookup = input.required<(cloId: string, piId: string) => Pick<ICloPiLinkCell, 'weight'> | null | undefined>();
  readonly emptyText = input<string>('Đề cương đang chọn chưa có chuẩn đầu ra học phần (CLO) nào.');
  readonly showLegendFootnote = input<boolean>(false);
}
