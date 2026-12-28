import { DatePipe, DecimalPipe, NgTemplateOutlet } from '@angular/common';
import {
  ChangeDetectionStrategy, Component, computed, DestroyRef, inject, OnInit, signal, WritableSignal,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';
import { PROGRAM_VERSION_STATUS_DISPLAY } from '@constants/academic-display.constant';
import { CALCULATION_SCOPE_LABEL } from '@constants/analytics-display.constant';
import { PLACEHOLDER } from '@constants/measurement-display.constant';
import { UrlConstant } from '@constants/url.constant';
import { IPagedResults } from '@models/common/response-data.model';
import { IFaculty } from '@models/faculty/faculty.model';
import { ICalculationRunResponse } from '@models/measurement/measurement.model';
import { IProgramVersion } from '@models/program/program-version.model';
import { IProgram } from '@models/program/program.model';
import { AuthService } from '@services/auth/auth.service';
import { buildReadError } from '@services/common/api-error.util';
import { FacultyService } from '@services/faculty/faculty.service';
import { CalculationService } from '@services/measurement/calculation.service';
import { ProgramVersionService } from '@services/program/program-version.service';
import { ProgramService } from '@services/program/program.service';
import {
  AggregateResultsTableComponent, fromAggregateResultResponse, IAggregateResultRow,
} from '@component-shared/measurement/aggregate-results-table/aggregate-results-table.component';
import { DisplayChipComponent } from '@widget/display-chip/display-chip.component';
import { EmptyStateComponent } from '@widget/empty-state/empty-state.component';
import { ErrorStateComponent } from '@widget/error-state/error-state.component';
import { ScrollFocusDirective } from '@widget/scroll-focus/scroll-focus.directive';
import { StaleWarningComponent } from '@widget/stale-warning/stale-warning.component';
import { UnofficialLabelComponent } from '@widget/unofficial-label/unofficial-label.component';
import { NzButtonModule } from 'ng-zorro-antd/button';
import { NzTableModule } from 'ng-zorro-antd/table';
import { catchError, forkJoin, map, Observable, of, startWith, Subject, switchMap } from 'rxjs';
import {
  clearDashboardScope, IDashboardScope, readDashboardScope, saveDashboardScope,
} from '../dashboard-scope.storage';
import { formatCodeAndName, latestSuccessfulRun } from '../dashboard.util';
import { ATTAINMENT_PART_CLASS, AttainmentBarComponent } from './attainment-bar/attainment-bar.component';
import { IScopeList, ScopeLevel, ScopePickerComponent } from './scope-picker/scope-picker.component';

/** Kích thước trang tối đa backend cho phép. */
const PAGE_SIZE = 100;
const LOWEST_PI_COUNT = 5;

const IDLE: IScopeList<never> = { status: 'idle', items: [] };
const LOADING: IScopeList<never> = { status: 'loading', items: [] };
const FAILED: IScopeList<never> = { status: 'error', items: [] };

type DashboardView = 'restoring' | 'picking' | 'viewing';

interface IVersionResult {
  readonly status: 'loading' | 'ready' | 'error';
  readonly totalRuns: number | null;
  readonly run: ICalculationRunResponse | null;
  readonly plo: readonly IAggregateResultRow[];
  readonly pi: readonly IAggregateResultRow[];
}

const EMPTY_RESULT: IVersionResult = { status: 'loading', totalRuns: null, run: null, plo: [], pi: [] };

function toList<T>(source: Observable<IPagedResults<T>>): Observable<IScopeList<T>> {
  return source.pipe(
    map((page): IScopeList<T> => ({ status: 'ready', items: page.content ?? [] })),
    catchError(() => of(FAILED)),
  );
}

/**
 * Tổng quan cho ADMIN, DEAN, VICE_DEAN: chọn Khoa (chỉ ADMIN), CTĐT, phiên bản rồi mới tải kết quả đo lường
 * của lần tính thành công mới nhất thuộc phiên bản đó. Mọi tỷ lệ lấy nguyên từ API, UI chỉ sắp xếp và định dạng.
 */
@Component({
  selector: 'app-program-dashboard',
  templateUrl: './program-dashboard.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    DatePipe, DecimalPipe, NgTemplateOutlet, RouterLink, NzButtonModule, NzTableModule,
    AggregateResultsTableComponent, AttainmentBarComponent, DisplayChipComponent, EmptyStateComponent,
    ErrorStateComponent, ScopePickerComponent, ScrollFocusDirective, StaleWarningComponent, UnofficialLabelComponent,
  ],
})
export class ProgramDashboardComponent implements OnInit {
  private readonly destroyRef = inject(DestroyRef);
  private readonly calcSvc = inject(CalculationService);
  private readonly facultySvc = inject(FacultyService);
  private readonly programSvc = inject(ProgramService);
  private readonly programVersionSvc = inject(ProgramVersionService);

  /** Khoa cố định của DEAN/VICE_DEAN; null với ADMIN. */
  private readonly lockedFacultyId = inject(AuthService).getScopedFacultyId() ?? null;

  protected readonly calculationsRoute = UrlConstant.ROUTE.MANAGEMENT.CALCULATIONS;
  protected readonly placeholder = PLACEHOLDER;
  protected readonly scopeLabel = CALCULATION_SCOPE_LABEL;
  protected readonly versionStatus = PROGRAM_VERSION_STATUS_DISPLAY;
  protected readonly legend = [
    { label: 'Đạt', css: ATTAINMENT_PART_CLASS.passed },
    { label: 'Chưa đạt', css: ATTAINMENT_PART_CLASS.failed },
    { label: 'Thiếu dữ liệu', css: ATTAINMENT_PART_CLASS.missing },
  ];
  protected readonly resultError = buildReadError(
    'Không tải được kết quả của phiên bản đã chọn. Kiểm tra kết nối rồi thử lại.',
  );

  readonly facultyLocked = this.lockedFacultyId !== null;
  readonly view = signal<DashboardView>('restoring');
  readonly faculties = signal<IScopeList<IFaculty>>(IDLE);
  readonly programs = signal<IScopeList<IProgram>>(IDLE);
  readonly versions = signal<IScopeList<IProgramVersion>>(IDLE);
  readonly facultyId = signal<string | null>(this.lockedFacultyId);
  readonly programId = signal<string | null>(null);
  readonly versionId = signal<string | null>(null);
  readonly result = signal<IVersionResult>(EMPTY_RESULT);

  protected readonly facultyLabel = computed(() => {
    const faculty = this.faculties().items.find(f => f.id === this.facultyId());
    return formatCodeAndName(faculty?.code, faculty?.name) ?? PLACEHOLDER.NONE;
  });
  protected readonly programLabel = computed(() => {
    const program = this.programs().items.find(p => p.id === this.programId());
    return formatCodeAndName(program?.code, program?.name) ?? PLACEHOLDER.NONE;
  });
  protected readonly version = computed(() => this.versions().items.find(v => v.id === this.versionId()) ?? null);

  /** Chỉ sắp xếp theo tỷ lệ API trả về; PI chưa đủ dữ liệu (passRate null) không được xếp hạng. */
  readonly lowestPis = computed(() => this.result().pi
    .filter(row => row.passRate !== null)
    .sort((a, b) => (a.passRate ?? 0) - (b.passRate ?? 0))
    .slice(0, LOWEST_PI_COUNT));
  readonly unrankedPiCount = computed(() => this.result().pi.filter(row => row.passRate === null).length);

  // switchMap hủy yêu cầu cũ khi người dùng đổi lựa chọn nhanh, tránh danh sách cũ đè danh sách mới.
  private readonly facultiesRequest$ = new Subject<void>();
  private readonly programsRequest$ = new Subject<string>();
  private readonly versionsRequest$ = new Subject<string | null>();
  private readonly resultRequest$ = new Subject<string>();

  constructor() {
    this.connect(this.facultiesRequest$.pipe(switchMap(() => this.fetchFaculties().pipe(startWith(LOADING)))), this.faculties);
    this.connect(this.programsRequest$.pipe(switchMap(id => this.fetchPrograms(id).pipe(startWith(LOADING)))), this.programs);
    this.connect(this.versionsRequest$.pipe(
      switchMap(id => (id ? this.fetchVersions(id).pipe(startWith(LOADING)) : of(IDLE))),
    ), this.versions);
    this.connect(this.resultRequest$.pipe(
      switchMap(id => this.fetchResult(id).pipe(startWith(EMPTY_RESULT))),
    ), this.result);
  }

  ngOnInit(): void {
    const saved = readDashboardScope();
    if (saved && (!this.lockedFacultyId || saved.facultyId === this.lockedFacultyId)) {
      this.restore(saved);
    } else {
      this.startPicking();
    }
  }

  onFacultyPick(id: string): void {
    if (id === this.facultyId()) {
      return;
    }
    this.facultyId.set(id);
    this.programId.set(null);
    this.versionId.set(null);
    this.programsRequest$.next(id);
    this.versionsRequest$.next(null);
  }

  onProgramPick(id: string): void {
    if (id === this.programId()) {
      return;
    }
    this.programId.set(id);
    this.versionId.set(null);
    this.versionsRequest$.next(id);
  }

  onRetry(level: ScopeLevel): void {
    const facultyId = this.facultyId();
    if (level === 'FACULTY') {
      this.facultiesRequest$.next();
    } else if (level === 'PROGRAM' && facultyId) {
      this.programsRequest$.next(facultyId);
    } else if (level === 'VERSION') {
      this.versionsRequest$.next(this.programId());
    }
  }

  /** Người dùng bấm "Xem tổng quan": nhớ phạm vi rồi tải kết quả. */
  openResult(): void {
    const facultyId = this.facultyId();
    const programId = this.programId();
    const programVersionId = this.versionId();
    if (!facultyId || !programId || !programVersionId) {
      return;
    }
    saveDashboardScope({ facultyId, programId, programVersionId });
    this.view.set('viewing');
    this.resultRequest$.next(programVersionId);
  }

  changeScope(): void {
    this.view.set('picking');
  }

  private connect<T>(source: Observable<T>, target: WritableSignal<T>): void {
    source.pipe(takeUntilDestroyed(this.destroyRef)).subscribe(value => target.set(value));
  }

  private startPicking(): void {
    this.view.set('picking');
    this.facultiesRequest$.next();
    if (this.lockedFacultyId) {
      this.programsRequest$.next(this.lockedFacultyId);
    }
  }

  /** Đối chiếu ID đã nhớ với danh mục hiện tại; mục đã bị xóa hoặc hết quyền thì quay về bước chọn. */
  private restore(saved: IDashboardScope): void {
    forkJoin({
      faculties: this.fetchFaculties(),
      programs: this.fetchPrograms(saved.facultyId),
      versions: this.fetchVersions(saved.programId),
    }).pipe(takeUntilDestroyed(this.destroyRef)).subscribe(({ faculties, programs, versions }) => {
      const stillValid = faculties.items.some(f => f.id === saved.facultyId)
        && programs.items.some(p => p.id === saved.programId)
        && versions.items.some(v => v.id === saved.programVersionId);
      if (!stillValid) {
        // Lỗi mạng tạm thời thì vẫn giữ lựa chọn đã nhớ cho lần mở sau.
        if ([faculties, programs, versions].every(list => list.status === 'ready')) {
          clearDashboardScope();
        }
        this.startPicking();
        return;
      }
      this.faculties.set(faculties);
      this.programs.set(programs);
      this.versions.set(versions);
      this.facultyId.set(saved.facultyId);
      this.programId.set(saved.programId);
      this.versionId.set(saved.programVersionId);
      this.openResult();
    });
  }

  private fetchFaculties(): Observable<IScopeList<IFaculty>> {
    return toList(this.facultySvc.getFaculties(0, PAGE_SIZE));
  }

  private fetchPrograms(facultyId: string): Observable<IScopeList<IProgram>> {
    return toList(this.programSvc.getPrograms(0, PAGE_SIZE, facultyId));
  }

  private fetchVersions(programId: string): Observable<IScopeList<IProgramVersion>> {
    return toList(this.programVersionSvc.getProgramVersions(0, PAGE_SIZE, programId));
  }

  private fetchResult(programVersionId: string): Observable<IVersionResult> {
    return this.calcSvc.getCalculationRuns(programVersionId, 0, PAGE_SIZE).pipe(
      switchMap(page => {
        const run = latestSuccessfulRun(page.content ?? []);
        const base: IVersionResult = { ...EMPTY_RESULT, status: 'ready', totalRuns: page.totalElements, run };
        if (!run) {
          return of(base);
        }
        return forkJoin({
          plo: this.fetchRows(run.id, 'PLO'),
          pi: this.fetchRows(run.id, 'PI'),
        }).pipe(map(rows => ({ ...base, ...rows })));
      }),
      catchError(() => of<IVersionResult>({ ...EMPTY_RESULT, status: 'error' })),
    );
  }

  private fetchRows(runId: string, level: 'PLO' | 'PI'): Observable<IAggregateResultRow[]> {
    return this.calcSvc.getAggregateResults(runId, level, undefined, 0, PAGE_SIZE).pipe(
      map(page => (page.content ?? []).map(item => fromAggregateResultResponse(item))),
    );
  }
}
