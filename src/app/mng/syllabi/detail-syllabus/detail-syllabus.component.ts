import { ChangeDetectionStrategy, Component, OnInit, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { SYLLABUS_STATUS_DISPLAY } from '@constants/academic-display.constant';
import { SystemConstant } from '@constants/system.constant';
import { IClo, ICloPiLink } from '@models/course/clo.model';
import { ICourse } from '@models/course/course.model';
import {
  IProgramVersionBlock, ISyllabus, ISyllabusChapter,
} from '@models/course/syllabus.model';
import { IPi, IPlo } from '@models/program/plo-pi.model';
import { formatProgramVersionLabel } from '@models/program/program-version.model';
import { AuthService } from '@services/auth/auth.service';
import { toApiError } from '@services/common/api-error.util';
import { CourseService } from '@services/course/course.service';
import { SyllabusService } from '@services/course/syllabus.service';
import { BloomLevelLabelComponent } from '@widget/level-label/bloom-level-label.component';
import { DisplayChipComponent } from '@widget/display-chip/display-chip.component';
import { NzButtonModule } from 'ng-zorro-antd/button';
import { NzModalModule, NzModalService } from 'ng-zorro-antd/modal';
import { NzSelectModule } from 'ng-zorro-antd/select';
import { NzTableModule } from 'ng-zorro-antd/table';
import { ToastrService } from 'ngx-toastr';
import { catchError, of } from 'rxjs';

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
  ],
})
export class DetailSyllabusComponent implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly syllabusSvc = inject(SyllabusService);
  private readonly courseSvc = inject(CourseService, { optional: true });
  private readonly authSvc = inject(AuthService);
  private readonly alert = inject(ToastrService);
  private readonly modal = inject(NzModalService, { optional: true });

  readonly syllabusId = signal<string>('');
  readonly syllabus = signal<ISyllabus | null>(null);
  readonly course = signal<ICourse | null>(null);
  readonly clos = signal<IClo[]>([]);
  /** Khối theo từng PV từ GET /syllabi/{id}/detail; lọc PV chỉ chọn block trong bộ nhớ. */
  readonly programVersionBlocks = signal<IProgramVersionBlock[]>([]);
  readonly selectedProgramVersionId = signal<string | null>(null);
  readonly availableProgramVersions = signal<{ id: string; label: string; }[]>([]);
  readonly chapters = signal<ISyllabusChapter[]>([]);
  readonly isLoadingChapters = signal(false);

  /** Block PV đang chọn (null = mọi PV); mỗi block tự chứa pis/plos/links của nó. */
  readonly activeBlocks = computed<IProgramVersionBlock[]>(() => {
    const selected = this.selectedProgramVersionId();
    if (!selected) {
      return this.programVersionBlocks();
    }
    return this.programVersionBlocks().filter(block => this.blockProgramVersionId(block) === selected);
  });

  readonly cloPiLinks = computed<ICloPiLink[]>(() => this.activeBlocks().flatMap(block => block.cloPiLinks ?? []));

  /** PI tra theo id trong các block đang hiển thị. */
  readonly piById = computed<ReadonlyMap<string, IPi>>(() => {
    const map = new Map<string, IPi>();
    for (const block of this.activeBlocks()) {
      for (const pi of block.pis ?? []) {
        if (pi?.id) {
          map.set(pi.id, pi);
        }
      }
    }
    return map;
  });

  /** PLO tra theo id trong đúng block đang hiển thị (không lẫn giữa các PV). */
  readonly ploById = computed<ReadonlyMap<string, IPlo>>(() => {
    const map = new Map<string, IPlo>();
    for (const block of this.activeBlocks()) {
      for (const plo of block.plos ?? []) {
        if (plo?.id) {
          map.set(plo.id, plo);
        }
      }
    }
    return map;
  });

  readonly isLoading = signal(false);
  protected readonly syllabusStatusDisplay = SYLLABUS_STATUS_DISPLAY;
  readonly hasError = signal(false);
  readonly userRoles = signal<string[]>([]);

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
    this.isLoadingChapters.set(true);
    this.hasError.set(false);
    this.course.set(null);
    this.programVersionBlocks.set([]);
    this.selectedProgramVersionId.set(null);
    this.availableProgramVersions.set([]);

    // Đúng 1 request tổng hợp; không truyền programVersionIds (backend tự suy từ links).
    this.syllabusSvc.getSyllabusDetail(id).subscribe({
      next: detail => {
        this.isLoading.set(false);
        this.isLoadingChapters.set(false);
        const syl = detail?.syllabus ?? null;
        this.syllabus.set(syl);
        this.clos.set(detail?.clos ?? []);
        this.chapters.set(detail?.chapters ?? []);
        const blocks = detail?.programVersions ?? [];
        this.programVersionBlocks.set(blocks);
        this.availableProgramVersions.set(
          blocks
            .map(block => {
              const pvId = this.blockProgramVersionId(block);
              return pvId ? { id: pvId, label: this.blockProgramVersionLabel(block) } : null;
            })
            .filter((opt): opt is { id: string; label: string; } => opt !== null),
        );
        // course chỉ còn cần cho kiểm tra phạm vi Khoa khi khóa đề cương (syllabus không có facultyId);
        // courseCode/courseName đã có trong syllabus nên không gọi lại vì phần hiển thị.
        if (!this.isAdmin() && syl?.courseId && this.courseSvc && typeof this.courseSvc.getCourseById === 'function') {
          this.courseSvc.getCourseById(syl.courseId).pipe(catchError(() => of(null))).subscribe(c => {
            if (c) {
              this.course.set(c);
            }
          });
        }
      },
      error: () => {
        this.isLoading.set(false);
        this.isLoadingChapters.set(false);
        this.hasError.set(true);
      },
    });
  }

  /** Đổi bộ lọc PV chỉ chuyển block trong bộ nhớ, không gọi API mới. */
  onProgramVersionFilterChange(pvId: string | null): void {
    this.selectedProgramVersionId.set(pvId);
  }

  /** programVersionId của một khối; khi block.programVersion = null thì suy từ link/PI đầu tiên. */
  blockProgramVersionId(block: IProgramVersionBlock): string | null {
    const direct = block.programVersion?.id?.trim();
    if (direct) {
      return direct;
    }
    const fromLink = block.cloPiLinks?.[0]?.programVersionId?.trim();
    if (fromLink) {
      return fromLink;
    }
    return block.pis?.[0]?.programVersionId?.trim() ?? null;
  }

  /** Nhãn tùy chọn PV: programCode + version; không có programVersion thì fallback raw pvId. */
  blockProgramVersionLabel(block: IProgramVersionBlock): string {
    const pv = block.programVersion;
    if (pv) {
      return formatProgramVersionLabel(pv);
    }
    return this.blockProgramVersionId(block) ?? '-';
  }

  /**
   * @deprecated Chapters đã nằm trong payload getSyllabusDetail; giữ lại để tương thích
   * với lời gọi ngoài component (retry khi template gọi trực tiếp), không còn dùng trong luồng tải chính.
   */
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

  /** Nội dung PI (ưu tiên nguyên văn, rơi xuống bản tóm tắt ngắn); thiếu thì null. */
  getPiContent(link: Pick<ICloPiLink, 'piId'>): string | null {
    const pi = this.piById().get(link.piId);
    if (!pi) {
      return null;
    }
    const original = pi.contentOriginal?.trim();
    if (original) {
      return original;
    }
    return pi.contentShort?.trim() ?? null;
  }

  /** PLO cha của PI trong liên kết: ưu tiên ploCode/plos cùng block, rồi mới tra theo ploId. */
  getPloForLink(link: Pick<ICloPiLink, 'piId'>): IPlo | null {
    const pi = this.piById().get(link.piId);
    if (!pi?.ploId) {
      return null;
    }
    return this.ploById().get(pi.ploId) ?? null;
  }

  /** Mã PLO hiển thị trực tiếp từ ploCode backend enrich trên PI; fallback theo plos cùng block. */
  getPloCodeForLink(link: Pick<ICloPiLink, 'piId'>): string | null {
    const pi = this.piById().get(link.piId);
    const direct = pi?.ploCode?.trim();
    if (direct) {
      return direct;
    }
    return this.getPloForLink(link)?.code?.trim() ?? null;
  }

  cloPiLinksForClo(cloId: string): ICloPiLink[] {
    return this.cloPiLinks().filter(l => l.cloId === cloId);
  }

  /** Alias tương thích với template cũ. */
  getLinksForClo(cloId: string): ICloPiLink[] {
    return this.cloPiLinksForClo(cloId);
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
      return '-';
    }
    return String(val);
  }

  formatRatio(val?: number | null): string {
    if (val === null || val === undefined) {
      return '-';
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
      nzContent: `Bạn có chắc chắn muốn khóa phiên bản đề cương [${syl.version}]? Sau khi khóa, đề cương sẽ chuyển sang trạng thái Lưu trữ và không thể chỉnh sửa nội dung đề cương hoặc liên kết CLO-PI (các lớp học phần vẫn có thể nhập/sửa điểm theo trạng thái lớp và học kỳ).`,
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
