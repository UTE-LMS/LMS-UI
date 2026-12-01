import { ChangeDetectionStrategy, Component, OnInit, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { SystemConstant } from '@constants/system.constant';
import { IClo, ICloPiLink } from '@models/course/clo.model';
import { ISyllabus, ISyllabusChapter } from '@models/course/syllabus.model';
import { AuthService } from '@services/auth/auth.service';
import { toApiError } from '@services/common/api-error.util';
import { CloService } from '@services/course/clo.service';
import { SyllabusService } from '@services/course/syllabus.service';
import { BloomLevelLabelComponent } from '@widget/level-label/bloom-level-label.component';
import { StatusChipComponent } from '@widget/status-chip/status-chip.component';
import { NzButtonModule } from 'ng-zorro-antd/button';
import { NzModalModule, NzModalService } from 'ng-zorro-antd/modal';
import { NzSelectModule } from 'ng-zorro-antd/select';
import { NzTableModule } from 'ng-zorro-antd/table';
import { ToastrService } from 'ngx-toastr';

@Component({
  selector: 'app-detail-syllabus',
  templateUrl: './detail-syllabus.component.html',
  styleUrl: './detail-syllabus.component.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    FormsModule,
    RouterLink,
    NzTableModule,
    NzButtonModule,
    NzModalModule,
    NzSelectModule,
    StatusChipComponent,
    BloomLevelLabelComponent,
  ],
})
export class DetailSyllabusComponent implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly syllabusSvc = inject(SyllabusService);
  private readonly cloSvc = inject(CloService);
  private readonly authSvc = inject(AuthService);
  private readonly alert = inject(ToastrService);
  private readonly modal = inject(NzModalService, { optional: true });

  readonly syllabusId = signal<string>('');
  readonly syllabus = signal<ISyllabus | null>(null);
  readonly clos = signal<IClo[]>([]);
  readonly cloPiLinks = signal<ICloPiLink[]>([]);
  readonly chapters = signal<ISyllabusChapter[]>([]);
  readonly isLoadingChapters = signal(false);

  readonly isChapterModalVisible = signal(false);
  readonly editingChapterId = signal<string | null>(null);
  readonly chapterCode = signal('');
  readonly chapterTitle = signal('');
  readonly chapterDescription = signal('');
  readonly chapterOrderIndex = signal<number | null>(1);
  readonly chapterCloIds = signal<string[]>([]);
  readonly chapterFormError = signal<string | null>(null);
  readonly isSavingChapter = signal(false);

  readonly isLoading = signal(false);
  readonly hasError = signal(false);
  readonly userRoles = signal<string[]>([]);

  readonly isAdmin = computed(() => this.userRoles().includes(SystemConstant.ROLE.ADMIN));

  readonly isActiveOrConfirmed = computed(() => {
    const st = this.syllabus()?.status as string | undefined;
    return st === 'ACTIVE' || st === 'CONFIRMED';
  });

  readonly isCourseInScope = computed(() => {
    const cid = this.syllabus()?.courseId;
    if (!cid || !this.userRoles().includes(SystemConstant.ROLE.PROGRAM_MANAGER)) {
      return false;
    }
    return Boolean(this.authSvc.getFacultyId?.());
  });

  /**
   * Quyền Khóa đề cương chuyển sang Lưu trữ (ARCHIVED):
   * Chỉ duy nhất PROGRAM_MANAGER có môn học trong scope và đề cương đang ACTIVE / CONFIRMED.
   * QA, ADMIN và LECTURER hoàn toàn chỉ đọc (Read-only).
   */
  readonly canLockSyllabus = computed(() => {
    if (this.isAdmin() || !this.userRoles().includes(SystemConstant.ROLE.PROGRAM_MANAGER)) {
      return false;
    }
    if (!this.isCourseInScope()) {
      return false;
    }
    return this.isActiveOrConfirmed();
  });

  /** Phân quyền quản lý Chương & gán CLO giữ nguyên theo phân quyền đề cương hiện tại. */
  readonly canManageChapters = computed(() => this.canLockSyllabus());

  /** Sắp xếp CLO tăng dần theo số thứ tự trong mã CLO1, CLO2, ..., CLO10 */
  readonly sortedClos = computed(() => {
    const list = [...this.clos()];
    return list.sort((a, b) => {
      const numA = Number.parseInt(a.code.replace(/\D+/g, ''), 10) || 0;
      const numB = Number.parseInt(b.code.replace(/\D+/g, ''), 10) || 0;
      return numA - numB || a.code.localeCompare(b.code);
    });
  });

  ngOnInit(): void {
    this.userRoles.set(this.authSvc.getRoles());

    const id = this.route.snapshot.paramMap.get('syllabusId');
    if (id) {
      this.syllabusId.set(id);
      this.loadSyllabusData(id);
    }
  }

  loadSyllabusData(id = this.syllabusId()): void {
    if (!id) {
      return;
    }
    this.isLoading.set(true);
    this.hasError.set(false);

    this.syllabusSvc.getSyllabusById(id).subscribe({
      next: syl => {
        this.syllabus.set(syl);
        this.cloSvc.getClosBySyllabus(id).subscribe({
          next: list => {
            this.isLoading.set(false);
            this.clos.set(list || []);
          },
          error: () => {
            this.isLoading.set(false);
            this.hasError.set(true);
          },
        });
        this.cloSvc.getCloPiLinks?.(id).subscribe({
          next: links => {
            this.cloPiLinks.set(links || []);
          },
          error: () => this.cloPiLinks.set([]),
        });
        this.loadChapters(id);
      },
      error: () => {
        this.isLoading.set(false);
        this.hasError.set(true);
      },
    });
  }

  loadChapters(id = this.syllabusId()): void {
    if (!id || !this.syllabusSvc.getChapters) {
      return;
    }
    this.isLoadingChapters.set(true);
    this.syllabusSvc.getChapters(id).subscribe({
      next: list => {
        this.chapters.set(list || []);
        this.isLoadingChapters.set(false);
      },
      error: () => {
        this.chapters.set([]);
        this.isLoadingChapters.set(false);
      },
    });
  }

  openCreateChapterModal(): void {
    if (!this.canManageChapters()) {
      return;
    }
    const nextOrder = this.chapters().length + 1;
    this.editingChapterId.set(null);
    this.chapterCode.set(`CH${nextOrder}`);
    this.chapterTitle.set('');
    this.chapterDescription.set('');
    this.chapterOrderIndex.set(nextOrder);
    this.chapterCloIds.set([]);
    this.chapterFormError.set(null);
    this.isChapterModalVisible.set(true);
  }

  openEditChapterModal(chapter: ISyllabusChapter): void {
    if (!this.canManageChapters()) {
      return;
    }
    this.editingChapterId.set(chapter.id);
    this.chapterCode.set(chapter.code);
    this.chapterTitle.set(chapter.title);
    this.chapterDescription.set(chapter.description ?? '');
    this.chapterOrderIndex.set(chapter.orderIndex ?? 1);
    this.chapterCloIds.set([...(chapter.cloIds ?? [])]);
    this.chapterFormError.set(null);
    this.isChapterModalVisible.set(true);
  }

  closeChapterModal(): void {
    if (!this.isSavingChapter()) {
      this.isChapterModalVisible.set(false);
    }
  }

  saveChapter(): void {
    if (!this.canManageChapters() || this.isSavingChapter()) {
      return;
    }
    const code = this.chapterCode().trim();
    const title = this.chapterTitle().trim();
    if (!code) {
      this.chapterFormError.set('Mã chương không được để trống.');
      return;
    }
    if (!/^[A-Za-z0-9._-]{1,40}$/.test(code)) {
      this.chapterFormError.set('Mã chương chỉ gồm chữ cái, số, dấu chấm, gạch ngang, gạch dưới (1–40 ký tự).');
      return;
    }
    if (!title) {
      this.chapterFormError.set('Tên chương không được để trống.');
      return;
    }

    const payload = {
      code,
      title,
      description: this.chapterDescription().trim() || undefined,
      orderIndex: this.chapterOrderIndex() ?? undefined,
      cloIds: this.chapterCloIds(),
    };
    const editId = this.editingChapterId();
    const sylId = this.syllabusId();
    const req$ = editId
      ? this.syllabusSvc.updateChapter(sylId, editId, payload)
      : this.syllabusSvc.createChapter(sylId, payload);

    this.isSavingChapter.set(true);
    this.chapterFormError.set(null);
    req$.subscribe({
      next: () => {
        this.isSavingChapter.set(false);
        this.isChapterModalVisible.set(false);
        this.alert.success(editId ? `Đã cập nhật chương [${code}].` : `Đã thêm chương [${code}].`);
        this.loadChapters(sylId);
      },
      error: err => {
        this.isSavingChapter.set(false);
        const apiErr = toApiError(err);
        this.chapterFormError.set(apiErr?.message ?? 'Không thể lưu thông tin chương.');
      },
    });
  }

  confirmDeleteChapter(chapter: ISyllabusChapter): void {
    if (!this.canManageChapters()) {
      return;
    }
    this.modal?.confirm({
      nzTitle: 'Xóa chương khỏi đề cương',
      nzContent: `Bạn có chắc chắn muốn xóa chương [${chapter.code}] — ${chapter.title}?`,
      nzOkText: 'Xóa chương',
      nzOkDanger: true,
      nzOnOk: () => {
        this.syllabusSvc.deleteChapter(this.syllabusId(), chapter.id).subscribe({
          next: () => {
            this.alert.success(`Đã xóa chương [${chapter.code}].`);
            this.loadChapters();
          },
          error: err => {
            const apiErr = toApiError(err);
            this.alert.error(apiErr?.message ?? 'Không thể xóa chương.');
          },
        });
      },
    });
  }

  getLinksForClo(cloId: string): ICloPiLink[] {
    return this.cloPiLinks().filter(l => l.cloId === cloId);
  }

  getPiCode(link: Pick<ICloPiLink, 'piId' | 'piCode'>): string {
    const code = link.piCode?.trim();
    if (code) {
      return code;
    }
    return link.piId;
  }

  formatWeight(val?: number | null): string {
    if (val === null || val === undefined) {
      return '—';
    }
    return String(val);
  }

  formatRatio(val?: number | null): string {
    if (val === null || val === undefined) {
      return '—';
    }
    return `${Math.round(val * 10000) / 100}% (${val})`;
  }

  confirmLockSyllabus(): void {
    const syl = this.syllabus();
    if (!syl || !this.canLockSyllabus()) {
      return;
    }

    this.modal?.confirm({
      nzTitle: 'Khóa phiên bản đề cương học phần',
      nzContent: `Bạn có chắc chắn muốn khóa phiên bản đề cương [${syl.version}]? Sau khi khóa, đề cương sẽ chuyển sang trạng thái Lưu trữ, ngăn chặn hoàn toàn việc nhập điểm và không thể chỉnh sửa.`,
      nzOkText: 'Khóa đề cương',
      nzOkDanger: true,
      nzOnOk: () => {
        this.syllabusSvc.lockSyllabus(syl.id).subscribe({
          next: updated => {
            this.syllabus.set(updated);
            this.alert.success(`Phiên bản đề cương [${syl.version}] đã được khóa.`);
          },
          error: err => {
            const apiErr = toApiError(err);
            this.alert.error(apiErr?.message ?? 'Không thể khóa phiên bản đề cương');
          },
        });
      },
    });
  }
}
