import { DecimalPipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, effect, inject, input, OnInit, signal, untracked } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { createPaginatedSelect } from '@builder/paginated-select.builder';
import { ASSESSMENT_STATUS_DISPLAY, ASSESSMENT_TYPE_LABEL } from '@constants/assessment-display.constant';
import { UrlConstant } from '@constants/url.constant';
import { IStatusDisplay } from '@models/common/status-display.model';
import {
  AlignmentWarning, AssessmentType, IAssessmentAlignmentResponse, IChapterBrief, ICloAlignment,
} from '@models/assessment/assessment.model';
import { IUserError } from '@models/common/user-error.model';
import { ISection } from '@models/course/section.model';
import { toUserError } from '@services/common/api-error.util';
import { SectionService } from '@services/course/section.service';
import { AlertBannerComponent } from '@widget/alert-banner/alert-banner.component';
import { DisplayChipComponent } from '@widget/display-chip/display-chip.component';
import { EmptyStateComponent } from '@widget/empty-state/empty-state.component';
import { ErrorStateComponent } from '@widget/error-state/error-state.component';
import { BloomLevelLabelComponent } from '@widget/level-label/bloom-level-label.component';
import { PaginatedSelectComponent } from '@widget/paginated-select/paginated-select.component';
import { StatCardComponent } from '@widget/stat-card/stat-card.component';
import { TestDataFlagComponent } from '@widget/test-data-flag/test-data-flag.component';
import { NzButtonModule } from 'ng-zorro-antd/button';
import { NzCheckboxModule } from 'ng-zorro-antd/checkbox';
import { NzSelectModule } from 'ng-zorro-antd/select';
import { NzTableModule } from 'ng-zorro-antd/table';
import { NzTagModule } from 'ng-zorro-antd/tag';

export interface IAlignmentWarningMeta {
  label: string;
  description: string;
  color: string;
}

export const ALIGNMENT_WARNING_META: Record<AlignmentWarning, IAlignmentWarningMeta> = {
  NOT_ASSESSED: {
    label: 'Chưa có câu hỏi',
    description: 'CLO chưa có câu hỏi nào trong các bài của lớp.',
    color: 'orange',
  },
  WEIGHT_NOT_FULL: {
    label: 'Chưa đủ 100% tỷ lệ',
    description: 'Tổng tỷ lệ đóng góp các bài chưa bằng 100%. (Giữa học kỳ khi chưa đủ bài thì cảnh báo này là bình thường.)',
    color: 'gold',
  },
  BLOOM_BELOW_CLO: {
    label: 'Gợi ý: Bloom thấp hơn CLO',
    description: 'Gợi ý: mức Bloom cao nhất của câu hỏi thấp hơn mức Bloom của CLO (quy tắc đề xuất chưa được GVHD xác nhận).',
    color: 'blue',
  },
  BLOOM_UNDECLARED: {
    label: 'Chưa khai báo Bloom',
    description: 'Câu hỏi hoặc CLO chưa khai báo mức Bloom.',
    color: 'default',
  },
  CHAPTER_NOT_COVERED: {
    label: 'Chương chưa được bao phủ',
    description: 'CLO này thuộc chương chưa có bài kiểm tra nào trong lớp gắn vào.',
    color: 'orange',
  },
};

export const ALIGNMENT_WARNING_DISPLAY: Record<AlignmentWarning, IStatusDisplay> = {
  NOT_ASSESSED: {
    label: ALIGNMENT_WARNING_META.NOT_ASSESSED.label,
    description: ALIGNMENT_WARNING_META.NOT_ASSESSED.description,
    icon: 'fa-circle-exclamation',
    tone: 'warning',
    lineStyle: 'dashed',
  },
  WEIGHT_NOT_FULL: {
    label: ALIGNMENT_WARNING_META.WEIGHT_NOT_FULL.label,
    description: ALIGNMENT_WARNING_META.WEIGHT_NOT_FULL.description,
    icon: 'fa-scale-unbalanced',
    tone: 'warning',
    lineStyle: 'dashed',
  },
  BLOOM_BELOW_CLO: {
    label: ALIGNMENT_WARNING_META.BLOOM_BELOW_CLO.label,
    description: ALIGNMENT_WARNING_META.BLOOM_BELOW_CLO.description,
    icon: 'fa-lightbulb',
    tone: 'info',
    lineStyle: 'dotted',
  },
  BLOOM_UNDECLARED: {
    label: ALIGNMENT_WARNING_META.BLOOM_UNDECLARED.label,
    description: ALIGNMENT_WARNING_META.BLOOM_UNDECLARED.description,
    icon: 'fa-circle-question',
    tone: 'neutral',
    lineStyle: 'dashed',
  },
  CHAPTER_NOT_COVERED: {
    label: ALIGNMENT_WARNING_META.CHAPTER_NOT_COVERED.label,
    description: ALIGNMENT_WARNING_META.CHAPTER_NOT_COVERED.description,
    icon: 'fa-triangle-exclamation',
    tone: 'warning',
    lineStyle: 'dashed',
  },
};

const FULL_ALIGNMENT_DISPLAY: IStatusDisplay = {
  label: 'Đầy đủ',
  description: 'CLO đã có câu hỏi với tỷ lệ và mức Bloom phù hợp.',
  icon: 'fa-circle-check',
  tone: 'success',
  lineStyle: 'solid',
};

@Component({
  selector: 'app-assessment-alignment',
  templateUrl: './assessment-alignment.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    DecimalPipe, FormsModule, RouterLink,
    NzButtonModule, NzCheckboxModule, NzSelectModule, NzTableModule, NzTagModule,
    AlertBannerComponent, BloomLevelLabelComponent, DisplayChipComponent, EmptyStateComponent, ErrorStateComponent,
    PaginatedSelectComponent, StatCardComponent, TestDataFlagComponent,
  ],
})
export class AssessmentAlignmentComponent implements OnInit {
  private readonly sectionSvc = inject(SectionService);
  private readonly router = inject(Router);

  readonly sectionId = input.required<string>();

  protected readonly urlConst = UrlConstant.ROUTE.MANAGEMENT;
  protected readonly statusDisplay = ASSESSMENT_STATUS_DISPLAY;
  protected readonly warningMeta = ALIGNMENT_WARNING_META;
  protected readonly warningDisplay = ALIGNMENT_WARNING_DISPLAY;
  protected readonly fullAlignmentDisplay = FULL_ALIGNMENT_DISPLAY;
  protected readonly formatSectionLabel = (s: ISection): string => s.code;

  readonly sectionSelect = createPaginatedSelect<ISection>({
    fetchPage: ({ page, size, search }) => this.sectionSvc.getSections(undefined, undefined, search, page, size),
    getId: s => s.id,
    fetchById: id => this.sectionSvc.getSection(id),
  });
  readonly alignment = signal<IAssessmentAlignmentResponse | null>(null);
  readonly isLoading = signal(true);
  readonly loadError = signal<IUserError | null>(null);
  readonly onlyWarnings = signal(false);

  readonly visibleClos = computed<ICloAlignment[]>(() => {
    const clos = this.alignment()?.clos ?? [];
    return this.onlyWarnings() ? clos.filter(c => c.warnings.length > 0) : clos;
  });

  /** Danh sách chương chưa bao phủ do backend trả về; backend cũ (undefined/null) coi như rỗng. */
  readonly uncoveredChapters = computed<IChapterBrief[]>(() => {
    const chapters = this.alignment()?.uncoveredChapters;
    return Array.isArray(chapters) ? chapters : [];
  });

  /** Chỉ hiện khối cảnh báo cấp lớp khi có chương chưa bao phủ thật; count=0/danh sách rỗng thì ẩn. */
  readonly showUncoveredChaptersBanner = computed<boolean>(() => {
    const count = this.alignment()?.uncoveredChapterCount ?? 0;
    return count > 0 && this.uncoveredChapters().length > 0;
  });

  constructor() {
    effect(() => {
      const id = this.sectionId();
      if (id) {
        untracked(() => {
          this.sectionSelect.syncSelected(id);
          this.loadAlignment(id);
        });
      }
    });
  }

  ngOnInit(): void {
    this.sectionSelect.loadInitial();
  }

  load(): void {
    this.loadAlignment(this.sectionId());
  }

  private loadAlignment(sectionId: string): void {
    this.isLoading.set(true);
    this.loadError.set(null);
    this.sectionSvc.getAssessmentAlignment(sectionId).subscribe({
      next: res => {
        this.alignment.set(res);
        this.isLoading.set(false);
      },
      error: err => {
        this.isLoading.set(false);
        this.loadError.set(toUserError(err));
      },
    });
  }

  onSectionChange(newSectionId: string): void {
    if (newSectionId && newSectionId !== this.sectionId()) {
      void this.router.navigateByUrl(this.urlConst.SECTION_ASSESSMENT_ALIGNMENT(newSectionId));
    }
  }

  typeLabel(type: string): string {
    return ASSESSMENT_TYPE_LABEL[type as AssessmentType] ?? type;
  }

  barWidth(percentage: number | null | undefined): number {
    if (percentage === null || percentage === undefined) {
      return 0;
    }
    return Math.max(0, Math.min(100, percentage));
  }
}
