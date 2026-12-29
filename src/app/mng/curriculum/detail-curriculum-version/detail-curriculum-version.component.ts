import { ChangeDetectionStrategy, Component, OnInit, computed, inject, signal } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { PLO_CATEGORY_LABELS, PROGRAM_VERSION_STATUS_DISPLAY } from '@constants/academic-display.constant';
import { SystemConstant } from '@constants/system.constant';
import { IPi, IPiCourseSummary, IPlo, IProgramCourse } from '@models/program/plo-pi.model';
import { IProgramVersion } from '@models/program/program-version.model';
import { AuthService } from '@services/auth/auth.service';
import { toUserError } from '@services/common/api-error.util';
import { PloPiService } from '@services/program/plo-pi.service';
import { ProgramVersionService } from '@services/program/program-version.service';
import { DisplayChipComponent } from '@widget/display-chip/display-chip.component';
import { NzButtonModule } from 'ng-zorro-antd/button';
import { NzModalService } from 'ng-zorro-antd/modal';
import { NzTableModule } from 'ng-zorro-antd/table';
import { ToastrService } from 'ngx-toastr';
import { forkJoin } from 'rxjs';
import { CloPiMatrixTableComponent } from './clo-pi-matrix-table/clo-pi-matrix-table.component';
import { ProgramCoursesTableComponent } from './program-courses-table/program-courses-table.component';

export interface ITreeRow {
  id: string;
  isPlo: boolean;
  code: string;
  categoryLabel?: string;
  piCount?: number;
  content: string;
  original?: string;
  capabilityLevel?: number;
  weight?: number;
  passThreshold?: number;
  courses?: readonly IPiCourseSummary[];
}

@Component({
  selector: 'app-detail-curriculum-version',
  templateUrl: './detail-curriculum-version.component.html',
  styleUrl: './detail-curriculum-version.component.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    RouterLink,
    NzTableModule,
    NzButtonModule,
    DisplayChipComponent,
    ProgramCoursesTableComponent,
    CloPiMatrixTableComponent,
  ],
})
export class DetailCurriculumVersionComponent implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly versionSvc = inject(ProgramVersionService);
  private readonly ploPiSvc = inject(PloPiService);
  private readonly authSvc = inject(AuthService, { optional: true });
  private readonly alert = inject(ToastrService);
  private readonly modal = inject(NzModalService, { optional: true });

  readonly versionId = signal<string>('');
  protected readonly versionStatusDisplay = PROGRAM_VERSION_STATUS_DISPLAY;
  readonly version = signal<IProgramVersion | null>(null);

  readonly plos = signal<IPlo[]>([]);
  readonly pis = signal<IPi[]>([]);
  readonly courses = signal<IProgramCourse[]>([]);
  readonly coursesTotal = signal(0);

  readonly isLoading = signal(false);
  readonly userRoles = signal<string[]>([]);
  readonly activeTab = signal<'PLO_PI' | 'PROGRAM_COURSES' | 'CLO_PI_MATRIX'>('PLO_PI');
  readonly selectedMatrixCourseId = signal<string | null>(null);

  readonly canManage = computed(() => {
    const roles = this.userRoles();
    if (roles.includes(SystemConstant.ROLE.ADMIN)) {
      return true;
    }
    const isFacultyMgr = roles.includes(SystemConstant.ROLE.DEAN) || roles.includes(SystemConstant.ROLE.VICE_DEAN);
    if (!isFacultyMgr) {
      return false;
    }
    const userFacultyId = this.authSvc?.getFacultyId?.();
    const progFacultyId = this.version()?.facultyId;
    if (userFacultyId && progFacultyId) {
      return userFacultyId === progFacultyId;
    }
    return Boolean(userFacultyId);
  });

  readonly isPloPiLocked = computed(() => {
    const st = this.version()?.status;
    return st === 'ACTIVE' || st === 'ARCHIVED';
  });

  readonly canImportProgramCourses = computed(() => (
    this.version()?.status === 'ACTIVE' && this.canManage()
  ));

  readonly canManageCloPiLinks = computed(() => (
    this.version()?.status === 'ACTIVE' && this.canManage()
  ));

  readonly programVersionDisplayLabel = computed(() => {
    const ver = this.version();
    if (!ver) {
      return '';
    }
    return ver.programCode ? `${ver.programCode} - ${ver.version}` : ver.version;
  });

  private readonly ploCategoryLabels: Record<string, string> = PLO_CATEGORY_LABELS;

  /**
   * Sắp xếp danh sách PLO tăng dần theo mã (`code ASC`) đồng bộ với backend.
   */
  readonly sortedPlos = computed(() => {
    const list = [...this.plos()];
    return list.sort((a, b) => a.code.localeCompare(b.code, undefined, { numeric: true, sensitivity: 'base' }));
  });

  /** Cấu trúc cây PLO & PI phục vụ bảng hiển thị */
  readonly treeRows = computed<ITreeRow[]>(() => {
    const rows: ITreeRow[] = [];
    const plosList = this.sortedPlos();
    const allPis = this.pis();

    plosList.forEach(plo => {
      // Các PI con trực thuộc PLO sắp theo mã (`code ASC`)
      const subPis = allPis
        .filter(pi => pi.ploId === plo.id)
        .sort((a, b) => a.code.localeCompare(b.code, undefined, { numeric: true, sensitivity: 'base' }));

      // Dòng PLO cha
      rows.push({
        id: plo.id,
        isPlo: true,
        code: plo.code,
        categoryLabel: plo.category ? this.ploCategoryLabels[plo.category] : undefined,
        piCount: subPis.length,
        content: plo.contentSummary ?? plo.contentOriginal ?? '',
        original: plo.contentOriginal,
        capabilityLevel: plo.capabilityLevelRaw,
        passThreshold: plo.passThreshold,
      });

      subPis.forEach(pi => {
        rows.push({
          id: pi.id,
          isPlo: false,
          code: pi.code,
          content: pi.contentShort ?? pi.contentOriginal ?? '',
          capabilityLevel: pi.capabilityLevelRaw,
          weight: pi.weight,
          passThreshold: pi.passThreshold,
          courses: pi.courses ?? [],
        });
      });
    });

    return rows;
  });

  ngOnInit(): void {
    this.userRoles.set(this.authSvc?.getRoles?.() ?? []);
    const id = this.route.snapshot.paramMap.get('versionId');
    if (id) {
      this.versionId.set(id);
      this.loadData();
    }
  }

  confirmLockVersion(): void {
    const ver = this.version();
    if (!ver || !this.canManage() || ver.status !== 'ACTIVE') {
      return;
    }

    this.modal?.confirm({
      nzTitle: 'Khóa phiên bản chương trình đào tạo',
      nzContent: `Bạn có chắc chắn muốn khóa phiên bản CTĐT [${ver.version}]? Sau khi khóa, phiên bản sẽ chuyển sang trạng thái Đã lưu trữ, khóa toàn bộ thay đổi cấu trúc CTĐT và liên kết CLO-PI (việc nhập/sửa điểm của các lớp học phần vẫn tuân theo trạng thái lớp và học kỳ).`,
      nzOkText: 'Khóa phiên bản',
      nzOkType: 'primary',
      nzOkDanger: true,
      nzOnOk: () => {
        this.versionSvc.lockProgramVersion(ver.id).subscribe({
          next: updated => {
            this.version.set(updated);
            this.alert.success(`Đã khóa phiên bản ${ver.version} thành công.`);
          },
          error: err => {
            this.alert.error(toUserError(err).message);
          },
        });
      },
    });
  }

  formatCohorts(cohort?: string): string {
    const trimmed = cohort?.trim();
    if (!trimmed) {
      return '-';
    }
    return trimmed;
  }

  loadData(): void {
    const vId = this.versionId();
    if (!vId) {
      return;
    }

    this.isLoading.set(true);
    this.versionSvc.getProgramVersionById(vId).subscribe({
      next: ver => {
        this.version.set(ver);

        // Tải đồng thời PLO, PI, Courses
        forkJoin({
          plos: this.ploPiSvc.getPlos(vId),
          pis: this.ploPiSvc.getPis(vId),
          courses: this.ploPiSvc.getProgramCourses(vId, 0, 20),
        }).subscribe({
          next: res => {
            this.isLoading.set(false);
            this.plos.set(res.plos || []);
            this.pis.set(res.pis || []);
            const courseList = res.courses?.content ?? [];
            this.courses.set(courseList);
            this.coursesTotal.set(res.courses?.totalElements ?? courseList.length);
          },
          error: err => {
            this.isLoading.set(false);
            this.alert.error(toUserError(err).message);
          },
        });
      },
      error: err => {
        this.isLoading.set(false);
        this.alert.error(toUserError(err).message);
      },
    });
  }

  getPisOfPlo(ploId: string): IPi[] {
    return this.pis()
      .filter(pi => pi.ploId === ploId)
      .sort((a, b) => a.code.localeCompare(b.code, undefined, { numeric: true, sensitivity: 'base' }));
  }

  switchTab(tab: 'PLO_PI' | 'PROGRAM_COURSES' | 'CLO_PI_MATRIX'): void {
    this.activeTab.set(tab);
  }

  openCloPiMatrixForCourse(courseId: string): void {
    this.selectedMatrixCourseId.set(courseId);
    this.activeTab.set('CLO_PI_MATRIX');
  }

  /** Tải lại danh sách PI sau khi import liên kết CLO–PI để phản ánh học phần mới gắn (ADR 0030). */
  reloadPis(): void {
    const vId = this.versionId();
    if (!vId) {
      return;
    }
    this.ploPiSvc.getPis(vId).subscribe({
      next: pis => this.pis.set(pis || []),
      error: err => this.alert.error(toUserError(err).message),
    });
  }

  formatPercent(val?: number | null): string {
    if (val === null || val === undefined) {
      return '-';
    }
    return `${Math.round(val * 10000) / 100}%`;
  }
}
