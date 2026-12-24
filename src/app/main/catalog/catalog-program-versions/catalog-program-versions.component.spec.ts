import { TestBed } from '@angular/core/testing';
import { ActivatedRoute, convertToParamMap, provideRouter, Router } from '@angular/router';
import { IPagedResults } from '@models/common/response-data.model';
import { IProgramCourse } from '@models/course/course.model';
import { IFaculty } from '@models/faculty/faculty.model';
import { IPi, IPlo } from '@models/program/plo-pi.model';
import { IProgramVersion } from '@models/program/program-version.model';
import { IProgram } from '@models/program/program.model';
import { FacultyService } from '@services/faculty/faculty.service';
import { PloPiService } from '@services/program/plo-pi.service';
import { ProgramVersionService } from '@services/program/program-version.service';
import { ProgramService } from '@services/program/program.service';
import { of } from 'rxjs';
import { CatalogProgramVersionsComponent } from './catalog-program-versions.component';

const MOCK_FACULTY: IFaculty = { id: 'fac-1', code: 'CNTT', name: 'Khoa CNTT', isActive: true };
const MOCK_PROGRAM: IProgram = {
  id: 'prog-1',
  code: '7480201',
  name: 'CNTT (DỮ LIỆU THỬ NGHIỆM)',
  facultyId: 'fac-1',
  level: 'Đại học',
  degree: 'Kỹ sư',
  isActive: true,
};
const MOCK_VERSIONS: IProgramVersion[] = [
  { id: 'ver-1', programId: 'prog-1', version: '2024', status: 'ACTIVE', totalCredits: 150, durationYears: 4 },
];
const MOCK_PLOS: IPlo[] = [
  { id: 'plo-1', programVersionId: 'ver-1', code: 'PLO1', contentSummary: 'Áp dụng kiến thức nền tảng (DỮ LIỆU THỬ NGHIỆM)' },
];
const MOCK_PIS: IPi[] = [
  {
    id: 'pi-1',
    programVersionId: 'ver-1',
    ploId: 'plo-1',
    code: 'PI1.1',
    contentShort: 'Vận dụng toán rời rạc',
    courseIds: ['course-1'],
    courses: [{ id: 'course-1', code: 'IT101', name: 'Nhập môn lập trình' }],
  },
];
const MOCK_COURSES: IPagedResults<IProgramCourse> = {
  content: [
    {
      id: 'pc-1',
      programVersionId: 'ver-1',
      courseId: 'course-1',
      semester: 1,
      credits: 3,
      type: 'COMPULSORY',
      course: { id: 'course-1', code: 'IT101', name: 'Nhập môn lập trình', credits: 3 },
    },
  ],
  page: 0,
  size: 100,
  totalElements: 1,
  totalPages: 1,
  last: true,
};

describe('CatalogProgramVersionsComponent', () => {
  const getProgramVersionsMock = vi.fn<(...args: unknown[]) => ReturnType<ProgramVersionService['getProgramVersions']>>();

  beforeEach(async () => {
    vi.clearAllMocks();
    getProgramVersionsMock.mockReturnValue(of({
      content: MOCK_VERSIONS,
      page: 0,
      size: 8,
      totalElements: 15,
      totalPages: 2,
      last: false,
    }));

    await TestBed.configureTestingModule({
      imports: [CatalogProgramVersionsComponent],
      providers: [
        provideRouter([]),
        {
          provide: ActivatedRoute,
          useValue: { paramMap: of(convertToParamMap({ facultyId: 'fac-1', programId: 'prog-1' })) },
        },
        { provide: FacultyService, useValue: { getFacultyById: () => of(MOCK_FACULTY) } },
        { provide: ProgramService, useValue: { getProgramById: () => of(MOCK_PROGRAM) } },
        { provide: ProgramVersionService, useValue: { getProgramVersions: getProgramVersionsMock } },
        {
          provide: PloPiService,
          useValue: {
            getPlos: () => of(MOCK_PLOS),
            getPis: () => of(MOCK_PIS),
            getProgramCourses: () => of(MOCK_COURSES),
          },
        },
      ],
    }).compileComponents();
  });

  it('tự chọn phiên bản ACTIVE, hiển thị phân trang khi nhiều phiên bản, PLO/PI và cho mở trang đề cương học phần', () => {
    const router = TestBed.inject(Router);
    const navSpy = vi.spyOn(router, 'navigate').mockResolvedValue(true);

    const fixture = TestBed.createComponent(CatalogProgramVersionsComponent);
    fixture.detectChanges();
    const el = fixture.nativeElement as HTMLElement;

    expect(getProgramVersionsMock).toHaveBeenCalledWith(0, 8, 'prog-1', 'fac-1', undefined, undefined, undefined);
    expect(el.querySelector('[data-testid="versions-total-badge"]')?.textContent).toContain('1/15');
    expect(el.querySelector('[data-testid="versions-pagination"]')).not.toBeNull();
    expect(el.textContent).toContain('PLO1');
    expect(el.textContent).toContain('PI1.1');
    const piCourses = el.querySelector('[data-testid="catalog-pi-courses"]');
    expect(piCourses?.textContent).toContain('IT101');
    expect(piCourses?.textContent).toContain('Nhập môn lập trình');

    (el.querySelector('[data-testid="catalog-tab-courses"]') as HTMLButtonElement).click();
    fixture.detectChanges();

    expect(el.textContent).toContain('IT101');
    (el.querySelector('[data-testid="btn-open-course-syllabi"]') as HTMLButtonElement).click();
    expect(navSpy).toHaveBeenCalledWith(['/catalog/faculties/fac-1/programs/prog-1/versions/ver-1/courses/course-1/syllabi']);
  });

  it('lọc theo trạng thái và chuyển trang gọi đúng tham số API', () => {
    const fixture = TestBed.createComponent(CatalogProgramVersionsComponent);
    fixture.detectChanges();

    fixture.componentInstance.onVersionStatusChange('ARCHIVED');
    expect(getProgramVersionsMock).toHaveBeenLastCalledWith(0, 8, 'prog-1', 'fac-1', undefined, 'ARCHIVED', undefined);

    fixture.componentInstance.onVersionPageIndexChange(2);
    expect(getProgramVersionsMock).toHaveBeenLastCalledWith(1, 8, 'prog-1', 'fac-1', undefined, 'ARCHIVED', undefined);
  });
});
