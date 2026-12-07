import { ChangeDetectionStrategy, Component, OnInit, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { SYLLABUS_STATUS_DISPLAY } from '@constants/academic-display.constant';
import { SystemConstant } from '@constants/system.constant';
import { IClo, ICloPiLink } from '@models/course/clo.model';
import { ICourse } from '@models/course/course.model';
import { ISyllabus, ISyllabusChapter } from '@models/course/syllabus.model';
import { formatProgramVersionLabel } from '@models/program/program-version.model';
import { AuthService } from '@services/auth/auth.service';
import { toApiError } from '@services/common/api-error.util';
import { CloService } from '@services/course/clo.service';
import { CourseService } from '@services/course/course.service';
import { SyllabusService } from '@services/course/syllabus.service';
import { ProgramVersionService } from '@services/program/program-version.service';
import { BloomLevelLabelComponent } from '@widget/level-label/bloom-level-label.component';
import { DisplayChipComponent } from '@widget/display-chip/display-chip.component';
import { NzButtonModule } from 'ng-zorro-antd/button';
import { NzModalModule, NzModalService } from 'ng-zorro-antd/modal';
import { NzSelectModule } from 'ng-zorro-antd/select';
import { NzTableModule } from 'ng-zorro-antd/table';
import { ToastrService } from 'ngx-toastr';
import { catchError, forkJoin, of } from 'rxjs';
import { ChapterImportModalComponent } from '../chapter-import-modal/chapter-import-modal.component';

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
    DisplayChipComponent,
    BloomLevelLabelComponent,
    ChapterImportModalComponent,
  ],
})
export class DetailSyllabusComponent implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly syllabusSvc = inject(SyllabusService);
  private readonly cloSvc = inject(CloService);
  private readonly courseSvc = inject(CourseService, { optional: true });
  private readonly programVersionSvc = inject(ProgramVersionService, { optional: true });
  private readonly authSvc = inject(AuthService);
  private readonly alert = inject(ToastrService);
  private readonly modal = inject(NzModalService, { optional: true });

  readonly syllabusId = signal<string>('');
  readonly syllabus = signal<ISyllabus | null>(null);
  readonly course = signal<ICourse | null>(null);
  readonly clos = signal<IClo[]>([]);
  readonly cloPiLinks = signal<ICloPiLink[]>([]);
  readonly selectedProgramVersionId = signal<string | null>(null);
  readonly availableProgramVersions = signal<{ id: string; label: string; }[]>([]);
  readonly chapters = signal<ISyllabusChapter[]>([]);
  readonly isLoadingChapters = signal(false);

  readonly isChapterImportModalVisible = signal(false);

  readonly isLoading = signal(false);
  protected readonly syllabusStatusDisplay = SYLLABUS_STATUS_DISPLAY;
  readonly hasError = signal(false);
  readonly userRoles = signal<string[]>([]);
  readonly currentUserId = signal<string>('');

  readonly isAdmin = computed(() => this.userRoles().includes(SystemConstant.ROLE.ADMIN));

  readonly isFacultyManager = computed(() => (
    this.userRoles().includes(SystemConstant.ROLE.DEAN)
    || this.userRoles().includes(SystemConstant.ROLE.VICE_DEAN)
  ));

  readonly isActiveOrConfirmed = computed(() => {
    const st = this.syllabus()?.status as string | undefined;
    return st === 'ACTIVE' || st === 'CONFIRMED';
  });

  readonly isCourseInScope = computed(() => {
    const cid = this.syllabus()?.courseId;
    if (!cid || !this.isFacultyManager()) {
      return false;
    }
    const userFacultyId = this.authSvc.getFacultyId?.();
    const courseFacultyId = this.course()?.facultyId;
    if (userFacultyId && courseFacultyId) {
      return userFacultyId === courseFacultyId;
    }
    return Boolean(userFacultyId);
  });

  readonly isAssignedLecturer = computed(() => {
    if (!this.userRoles().includes(SystemConstant.ROLE.LECTURER)) {
      return false;
    }
    const uid = this.currentUserId();
    const assigned = this.course()?.assignedLecturerIds ?? [];
    return Boolean(uid && assigned.includes(uid));
  });

  /**
   * Quyền Khóa đề cương chuyển sang Lưu trữ (ARCHIVED):
   * Chỉ ADMIN hoặc DEAN/VICE_DEAN cùng Khoa khi đề cương đang ACTIVE / CONFIRMED (ẩn với LECTURER).
   */
  readonly canLockSyllabus = computed(() => {
    if (!this.isActiveOrConfirmed()) {
      return false;
    }
    return this.isAdmin() || this.isCourseInScope();
  });

  /** Phân quyền quản lý Chương (tải tệp mẫu & import CSV/XLSX): ADMIN, DEAN/VICE_DEAN cùng Khoa hoặc LECTURER được phân công. */
  readonly canManageChapters = computed(() => {
    if (!this.isActiveOrConfirmed()) {
      return false;
    }
    return this.isAdmin() || this.isCourseInScope() || this.isAssignedLecturer();
  });

  /** Sắp xếp chương tăng dần theo mã chương (`code ASC`). */
  readonly sortedChapters = computed(() => (
    [...this.chapters()].sort((a, b) => a.code.localeCompare(b.code, undefined, { numeric: true, sensitivity: 'base' }))
  ));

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
    this.currentUserId.set(this.authSvc.getUserId?.() ?? '');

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
    this.course.set(null);
    this.selectedProgramVersionId.set(null);
    this.availableProgramVersions.set([]);

    this.syllabusSvc.getSyllabusById(id).subscribe({
      next: syl => {
        this.syllabus.set(syl);
        if (!this.isAdmin() && syl.courseId && this.courseSvc && typeof this.courseSvc.getCourseById === 'function') {
          this.courseSvc.getCourseById(syl.courseId).pipe(catchError(() => of(null))).subscribe(c => {
            if (c) {
              this.course.set(c);
            }
          });
        }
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
            const safeLinks = links || [];
            this.cloPiLinks.set(safeLinks);
            this.resolveProgramVersionOptions(safeLinks);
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

  onProgramVersionFilterChange(pvId: string | null): void {
    this.selectedProgramVersionId.set(pvId);
    const id = this.syllabusId();
    if (!id || !this.cloSvc.getCloPiLinks) {
      return;
    }
    this.cloSvc.getCloPiLinks(id, pvId ?? undefined).subscribe({
      next: links => this.cloPiLinks.set(links || []),
      error: () => this.cloPiLinks.set([]),
    });
  }

  private resolveProgramVersionOptions(links: ICloPiLink[]): void {
    const pvIds = [...new Set(links.map(l => l.programVersionId).filter(Boolean))];
    if (pvIds.length === 0) {
      this.availableProgramVersions.set([]);
      return;
    }
    this.availableProgramVersions.set(pvIds.map(pvId => ({ id: pvId, label: pvId })));
    if (!this.programVersionSvc || typeof this.programVersionSvc.getProgramVersionById !== 'function') {
      return;
    }
    forkJoin(
      pvIds.map(pvId => this.programVersionSvc!.getProgramVersionById(pvId).pipe(catchError(() => of(null)))),
    ).subscribe(versions => {
      const options = pvIds.map((pvId, idx) => {
        const ver = versions[idx];
        return {
          id: pvId,
          label: ver ? formatProgramVersionLabel(ver) : pvId,
        };
      });
      this.availableProgramVersions.set(options);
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

  openChapterImportModal(): void {
    if (!this.canManageChapters()) {
      return;
    }
    this.isChapterImportModalVisible.set(true);
  }

  onChaptersImported(): void {
    this.loadChapters();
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
