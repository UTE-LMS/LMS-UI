import { ChangeDetectionStrategy, Component, OnInit, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { PROGRAM_VERSION_STATUS_DISPLAY } from '@constants/academic-display.constant';
import { SystemConstant } from '@constants/system.constant';
import { UrlConstant } from '@constants/url.constant';
import { IProgram } from '@models/program/program.model';
import { IProgramVersion } from '@models/program/program-version.model';
import { AuthService } from '@services/auth/auth.service';
import { toApiError } from '@services/common/api-error.util';
import { CourseService } from '@services/course/course.service';
import { ProgramVersionService } from '@services/program/program-version.service';
import { ProgramService } from '@services/program/program.service';
import { DisplayChipComponent } from '@widget/display-chip/display-chip.component';
import { Paginate } from '@widget/paginate/paginate.model';
import { TablePaginateComponent } from '@widget/paginate/paginate.component';
import { NzButtonModule } from 'ng-zorro-antd/button';
import { NzModalModule, NzModalService } from 'ng-zorro-antd/modal';
import { NzSelectModule } from 'ng-zorro-antd/select';
import { NzTableModule } from 'ng-zorro-antd/table';
import { ToastrService } from 'ngx-toastr';
import { ImportTemplateFormat } from '@services/common/import-file.util';
import { createCurriculumImportController } from '../curriculum-version-import-modal/curriculum-import.controller';
import { CurriculumVersionImportModalComponent } from '../curriculum-version-import-modal/curriculum-version-import-modal.component';

@Component({
  selector: 'app-list-curriculum-versions',
  templateUrl: './list-curriculum-versions.component.html',
  styleUrl: './list-curriculum-versions.component.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    FormsModule,
    RouterLink,
    NzTableModule,
    NzButtonModule,
    NzModalModule,
    NzSelectModule,
    DisplayChipComponent,
    TablePaginateComponent,
    CurriculumVersionImportModalComponent,
  ],
})
export class ListCurriculumVersionsComponent implements OnInit {
  private readonly programSvc = inject(ProgramService);
  private readonly versionSvc = inject(ProgramVersionService);
  private readonly courseSvc = inject(CourseService);
  private readonly authSvc = inject(AuthService);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly alert = inject(ToastrService);
  private readonly modal = inject(NzModalService);

  readonly urlConst = UrlConstant;
  protected readonly versionStatusDisplay = PROGRAM_VERSION_STATUS_DISPLAY;

  readonly programs = signal<IProgram[]>([]);
  readonly selectedProgramId = signal<string>('');
  readonly versions = signal<IProgramVersion[]>([]);
  readonly isLoading = signal(false);

  readonly page = signal(1);
  readonly size = signal(20);
  readonly total = signal(0);

  readonly pageData = computed(() => new Paginate<IProgramVersion>(
    this.page(),
    Math.ceil(this.total() / this.size()) || 1,
    this.total(),
    this.size(),
    this.versions(),
  ));

  readonly userRoles = signal<string[]>([]);

  readonly selectedProgram = computed(() => {
    const id = this.selectedProgramId();
    return this.programs().find(p => p.id === id) ?? null;
  });

  /** Kiểm tra quyền ghi: ADMIN toàn quyền, DEAN / VICE_DEAN trong phạm vi Khoa */
  readonly canManage = computed(() => {
    const roles = this.userRoles();
    if (roles.includes(SystemConstant.ROLE.ADMIN)) {
      return true;
    }
    const isFacultyMgr = roles.includes(SystemConstant.ROLE.DEAN) || roles.includes(SystemConstant.ROLE.VICE_DEAN);
    if (!isFacultyMgr) {
      return false;
    }
    const userFacultyId = this.authSvc.getFacultyId?.();
    const progFacultyId = this.selectedProgram()?.facultyId;
    if (userFacultyId && progFacultyId) {
      return userFacultyId === progFacultyId;
    }
    return Boolean(userFacultyId);
  });

  // Modal Import CSV CTĐT 3 bước (ủy quyền cho controller dùng chung với modal tách riêng)
  readonly importCtrl = createCurriculumImportController({
    versionSvc: this.versionSvc,
    courseSvc: this.courseSvc,
    alert: this.alert,
    getProgramId: () => this.selectedProgramId(),
    onImported: () => this.loadVersions(),
  });
  readonly isImportModalVisible = this.importCtrl.isImportModalVisible;
  readonly importStep = this.importCtrl.importStep;
  readonly importVersion = this.importCtrl.importVersion;
  readonly importApplicableCohort = this.importCtrl.importApplicableCohort;
  readonly importDurationYears = this.importCtrl.importDurationYears;
  readonly importTotalCredits = this.importCtrl.importTotalCredits;
  readonly selectedFile = this.importCtrl.selectedFile;
  readonly isImporting = this.importCtrl.isImporting;
  readonly importResult = this.importCtrl.importResult;
  readonly createdProgramVersionId = this.importCtrl.createdProgramVersionId;
  readonly selectedCoursesFile = this.importCtrl.selectedCoursesFile;
  readonly isImportingCourses = this.importCtrl.isImportingCourses;
  readonly coursesImportResult = this.importCtrl.coursesImportResult;
  readonly previewRows = this.importCtrl.previewRows;

  ngOnInit(): void {
    this.userRoles.set(this.authSvc.getRoles());
    this.loadPrograms();
  }

  loadPrograms(): void {
    const roles = this.userRoles();
    const isFacultyMgrOnly = (
      roles.includes(SystemConstant.ROLE.DEAN) || roles.includes(SystemConstant.ROLE.VICE_DEAN)
    ) && !roles.includes(SystemConstant.ROLE.ADMIN);
    const facultyId = isFacultyMgrOnly ? this.authSvc.getFacultyId?.() : undefined;
    const req$ = facultyId
      ? this.programSvc.getPrograms(0, 100, facultyId)
      : this.programSvc.getPrograms(0, 100);

    req$.subscribe({
      next: res => {
        const list = res.content || [];
        this.programs.set(list);

        // Lấy param từ query params nếu có
        const queryProgId = this.route.snapshot.queryParamMap.get('programId');
        if (queryProgId && list.some(p => p.id === queryProgId)) {
          this.selectedProgramId.set(queryProgId);
        } else if (list.length > 0) {
          this.selectedProgramId.set(list[0].id);
        }

        if (this.selectedProgramId()) {
          this.loadVersions();
        }
      },
      error: () => {
        this.alert.error('Không thể tải danh sách chương trình đào tạo');
      },
    });
  }

  onSelectProgram(programId: string): void {
    this.selectedProgramId.set(programId);
    this.page.set(1);
    this.router.navigate([], {
      relativeTo: this.route,
      queryParams: { programId },
      queryParamsHandling: 'merge',
    });
    this.loadVersions();
  }

  loadVersions(): void {
    const progId = this.selectedProgramId();
    if (!progId) {
      this.versions.set([]);
      this.total.set(0);
      return;
    }

    this.isLoading.set(true);
    this.versionSvc
      .getProgramVersions(this.page() - 1, this.size(), progId)
      .subscribe({
        next: res => {
          this.isLoading.set(false);
          const vList = res.content || [];
          this.versions.set(vList);
          this.total.set(res.totalElements ?? vList.length);
        },
        error: err => {
          this.isLoading.set(false);
          const apiErr = toApiError(err);
          this.alert.error(apiErr?.message ?? 'Không thể tải danh sách phiên bản');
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

  onPageChange(config: Paginate<IProgramVersion>): void {
    this.page.set(config.currentPage);
    this.size.set(config.limit);
    this.loadVersions();
  }

  openImportModal(): void {
    this.importCtrl.openImportModal();
  }

  closeImportModal(): void {
    this.importCtrl.closeImportModal();
  }

  downloadImportTemplate(format: ImportTemplateFormat = 'csv'): void {
    this.importCtrl.downloadImportTemplate(format);
  }

  onFileSelected(event: Event): void {
    this.importCtrl.onFileSelected(event);
  }

  onProgramFilePicked(file: File): void {
    this.importCtrl.onProgramFilePicked(file);
  }

  submitPreview(): void {
    this.importCtrl.submitPreview();
  }

  submitImportCheck(): void {
    this.importCtrl.submitPreview();
  }

  confirmImport(): void {
    this.importCtrl.confirmImport();
  }

  confirmImportSave(): void {
    this.importCtrl.confirmImport();
  }

  downloadCoursesImportTemplate(format: ImportTemplateFormat = 'csv'): void {
    this.importCtrl.downloadCoursesImportTemplate(format);
  }

  onCoursesFileSelected(event: Event): void {
    this.importCtrl.onCoursesFileSelected(event);
  }

  onCoursesFilePicked(file: File): void {
    this.importCtrl.onCoursesFilePicked(file);
  }

  onCoursesFileCleared(): void {
    this.importCtrl.onCoursesFileCleared();
  }

  submitCoursesImport(): void {
    this.importCtrl.submitCoursesImport();
  }

  finishImportModal(): void {
    this.importCtrl.finishImportModal();
  }

  confirmLockVersion(version: IProgramVersion): void {
    if (!this.canManage()) {
      this.alert.error('Bạn không có quyền khóa phiên bản chương trình đào tạo này.');
      return;
    }

    this.modal.confirm({
      nzTitle: 'Khóa phiên bản chương trình đào tạo',
      nzContent: `Bạn có chắc chắn muốn khóa phiên bản CTĐT [${version.version}]? Sau khi khóa, phiên bản sẽ chuyển sang trạng thái Đã lưu trữ, ngăn chặn hoàn toàn việc nhập điểm, sửa đổi đề cương và các cấu hình liên quan.`,
      nzOkText: 'Khóa phiên bản',
      nzOkType: 'primary',
      nzOkDanger: true,
      nzOnOk: () => {
        this.versionSvc.lockProgramVersion(version.id).subscribe({
          next: () => {
            this.alert.success(`Phiên bản [${version.version}] đã được khóa thành công`);
            this.loadVersions();
          },
          error: err => {
            const apiErr = toApiError(err);
            this.alert.error(apiErr?.message ?? 'Không thể khóa phiên bản CTĐT');
          },
        });
      },
    });
  }

  confirmActivateVersion(version: IProgramVersion): void {
    if (!this.canManage()) {
      this.alert.error('Chỉ Quản trị viên hoặc Trưởng khoa / Phó trưởng khoa mới có quyền phê duyệt đưa phiên bản CTĐT vào áp dụng.');
      return;
    }

    this.modal.confirm({
      nzTitle: 'Phê duyệt áp dụng phiên bản CTĐT',
      nzContent: `Bạn có chắc chắn muốn phê duyệt áp dụng phiên bản [${version.version}]? Sau khi áp dụng, phiên bản sẽ có hiệu lực chính thức và bị khóa không thể sửa đè.`,
      nzOkText: 'Phê duyệt áp dụng',
      nzOkType: 'primary',
      nzOnOk: () => {
        this.versionSvc.updateProgramVersionStatus(version.id, { status: 'ACTIVE' }).subscribe({
          next: () => {
            this.alert.success(`Phiên bản [${version.version}] đã chuyển sang Đang áp dụng chính thức`);
            this.loadVersions();
          },
          error: err => {
            const apiErr = toApiError(err);
            this.alert.error(apiErr?.message ?? 'Không thể áp dụng phiên bản');
          },
        });
      },
    });
  }
}
