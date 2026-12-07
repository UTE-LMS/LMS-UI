import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { FormGroup, ReactiveFormsModule } from '@angular/forms';
import {
  ASSESSMENT_PHASE_LABEL,
  ASSESSMENT_TYPE_LABEL,
  toOptions,
} from '@constants/assessment-display.constant';
import { AssessmentPhase, AssessmentType } from '@models/assessment/assessment.model';
import { ISyllabusChapter } from '@models/course/syllabus.model';
import { FieldErrorDisplayComponent } from '@widget/field-error-display/field-error-display.component';
import { NzSelectModule } from 'ng-zorro-antd/select';
import { chapterOptionLabel } from '../../assessments.util';

/**
 * Các trường thông tin chung và chương đề cương của bài đánh giá (Mã, Tên, Loại, Giai đoạn, Ngày, Chương),
 * dùng chung cho tạo mới, import ma trận và chi tiết bài đánh giá. FormGroup vẫn do component cha sở hữu.
 */
@Component({
  selector: 'app-assessment-metadata-fields',
  imports: [ReactiveFormsModule, NzSelectModule, FieldErrorDisplayComponent],
  templateUrl: './assessment-metadata-fields.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AssessmentMetadataFieldsComponent {
  readonly form = input.required<FormGroup>();
  readonly chapters = input<readonly ISyllabusChapter[]>([]);
  readonly idPrefix = input<string>('meta');
  readonly showIdentityFields = input<boolean>(true);
  readonly showCode = input<boolean>(true);
  readonly layout = input<'modal' | 'inline'>('modal');
  readonly nameLabel = input<string>('Tên bài');
  readonly nameRequired = input<boolean>(true);
  readonly typePhasePlaceholder = input<string>('Chọn');
  readonly chaptersLabel = input<string>('Chương của đề cương (1 – nhiều chương)');
  readonly chaptersPlaceholder = input<string>('Chọn chương bài kiểm tra bao phủ (tùy chọn)');
  readonly showUnassignedLabel = input<boolean>(false);
  readonly showEmptyChaptersHint = input<boolean>(false);

  protected readonly typeOptions = toOptions<AssessmentType>(ASSESSMENT_TYPE_LABEL);
  protected readonly phaseOptions = toOptions<AssessmentPhase>(ASSESSMENT_PHASE_LABEL);

  protected readonly gridClass = computed(() => (
    this.layout() === 'inline'
      ? 'grid grid-cols-1 gap-x-4 gap-y-3 md:grid-cols-4'
      : 'grid grid-cols-1 gap-x-4 gap-y-3 md:grid-cols-2'
  ));

  protected chapterLabel(ch: ISyllabusChapter): string {
    return chapterOptionLabel(ch, this.showUnassignedLabel());
  }

  protected hasFieldError(controlName: string): boolean {
    const ctrl = this.form().get(controlName);
    return !!ctrl && ctrl.touched && ctrl.invalid;
  }
}
