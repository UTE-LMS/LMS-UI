import { TestBed } from '@angular/core/testing';
import { ActivatedRoute, convertToParamMap, provideRouter } from '@angular/router';
import { ICourse } from '@models/course/course.model';
import { ISyllabus, ISyllabusDetailResponse } from '@models/course/syllabus.model';
import { IFaculty } from '@models/faculty/faculty.model';
import { IProgramVersion } from '@models/program/program-version.model';
import { IProgram } from '@models/program/program.model';
import { CourseService } from '@services/course/course.service';
import { SyllabusService } from '@services/course/syllabus.service';
import { FacultyService } from '@services/faculty/faculty.service';
import { ProgramVersionService } from '@services/program/program-version.service';
import { ProgramService } from '@services/program/program.service';
import { of, throwError } from 'rxjs';
import { CatalogCourseSyllabiComponent } from './catalog-course-syllabi.component';

const MOCK_SYLLABI: ISyllabus[] = [
  { id: 'syl-1', courseId: 'course-1', version: '2024.1', status: 'CONFIRMED' },
];
const MOCK_DETAIL: ISyllabusDetailResponse = {
  syllabus: MOCK_SYLLABI[0],
  clos: [{
    id: 'clo-1',
    syllabusId: 'syl-1',
    courseId: 'course-1',
    code: 'CLO1',
    contentOriginal: 'Viết chương trình cơ bản (DỮ LIỆU THỬ NGHIỆM)',
    bloomLevel: 3,
    measurement: { defaultPassThreshold: 0.6, defaultWeight: 0.5 },
  }],
  chapters: [{
    id: 'ch-1',
    syllabusId: 'syl-1',
    code: 'CH01',
    title: 'Chương 1: Tổng quan lập trình',
    description: 'Giới thiệu biến, kiểu dữ liệu',
    cloIds: ['clo-1'],
    clos: [{
      id: 'clo-1',
      code: 'CLO1',
      contentOriginal: 'Viết chương trình cơ bản (DỮ LIỆU THỬ NGHIỆM)',
      bloomLevel: 3,
    }],
  }],
  programVersions: [],
};

describe('CatalogCourseSyllabiComponent', () => {
  const syllabusServiceMock = {
    getSyllabiByCourse: vi.fn<() => ReturnType<SyllabusService['getSyllabiByCourse']>>(() => of(MOCK_SYLLABI)),
    getSyllabusDetail: vi.fn<() => ReturnType<SyllabusService['getSyllabusDetail']>>(() => of(MOCK_DETAIL)),
  };

  beforeEach(async () => {
    vi.clearAllMocks();
    syllabusServiceMock.getSyllabiByCourse.mockReturnValue(of(MOCK_SYLLABI));
    syllabusServiceMock.getSyllabusDetail.mockReturnValue(of(MOCK_DETAIL));

    await TestBed.configureTestingModule({
      imports: [CatalogCourseSyllabiComponent],
      providers: [
        provideRouter([]),
        {
          provide: ActivatedRoute,
          useValue: {
            paramMap: of(convertToParamMap({
              facultyId: 'fac-1',
              programId: 'prog-1',
              versionId: 'ver-1',
              courseId: 'course-1',
            })),
          },
        },
        { provide: FacultyService, useValue: { getFacultyById: () => of({ id: 'fac-1', code: 'CNTT', name: 'Khoa CNTT', isActive: true } as IFaculty) } },
        { provide: ProgramService, useValue: { getProgramById: () => of({ id: 'prog-1', code: '7480201', name: 'CNTT', facultyId: 'fac-1', level: 'Đại học', degree: 'Kỹ sư', isActive: true } as IProgram) } },
        { provide: ProgramVersionService, useValue: { getProgramVersionById: () => of({ id: 'ver-1', programId: 'prog-1', version: '2024', status: 'ACTIVE' } as IProgramVersion) } },
        { provide: CourseService, useValue: { getCourseById: () => of({ id: 'course-1', code: 'IT101', name: 'Nhập môn lập trình', credits: 3 } as ICourse) } },
        { provide: SyllabusService, useValue: syllabusServiceMock },
      ],
    }).compileComponents();
  });

  it('tải toàn bộ phiên bản đề cương của học phần, hiển thị danh mục CLO và danh mục chương (không có ma trận CLO-PI)', () => {
    const fixture = TestBed.createComponent(CatalogCourseSyllabiComponent);
    fixture.detectChanges();
    const el = fixture.nativeElement as HTMLElement;

    expect(syllabusServiceMock.getSyllabiByCourse).toHaveBeenCalledWith('course-1', undefined, undefined, undefined);
    expect(syllabusServiceMock.getSyllabusDetail).toHaveBeenCalledWith('syl-1');
    expect(el.querySelectorAll('[data-testid="syllabus-chip-btn"]')).toHaveLength(1);
    expect(el.querySelector('[data-testid="catalog-syllabus-clos"]')?.textContent).toContain('CLO1');
    expect(el.querySelector('[data-testid="catalog-syllabus-chapters"]')?.textContent).toContain('CH01');
    expect(el.querySelector('[data-testid="catalog-syllabus-chapters"]')?.textContent).toContain('Chương 1: Tổng quan lập trình');
    expect(el.querySelector('app-clo-pi-matrix-grid')).toBeNull();
  });

  it('phân trang và lọc theo trạng thái khi có nhiều phiên bản đề cương', () => {
    const manySyllabi: ISyllabus[] = Array.from({ length: 10 }, (_, idx) => ({
      id: `syl-${idx + 1}`,
      courseId: 'course-1',
      version: `2024.${idx + 1}`,
      status: idx === 0 ? 'CONFIRMED' : 'ARCHIVED',
    }));
    syllabusServiceMock.getSyllabiByCourse.mockReturnValue(of(manySyllabi));

    const fixture = TestBed.createComponent(CatalogCourseSyllabiComponent);
    fixture.detectChanges();
    const el = fixture.nativeElement as HTMLElement;

    expect(el.querySelectorAll('[data-testid="syllabus-chip-btn"]')).toHaveLength(8);
    expect(el.querySelector('[data-testid="syllabi-total-badge"]')?.textContent).toContain('8/10');
    expect(el.querySelector('[data-testid="syllabi-pagination"]')).not.toBeNull();

    fixture.componentInstance.onSyllabusPageIndexChange(2);
    fixture.detectChanges();
    expect(el.querySelectorAll('[data-testid="syllabus-chip-btn"]')).toHaveLength(2);

    fixture.componentInstance.onSyllabusStatusChange('ARCHIVED');
    expect(syllabusServiceMock.getSyllabiByCourse).toHaveBeenLastCalledWith('course-1', 'ARCHIVED', undefined, undefined);
  });

  it('hiển thị trạng thái lỗi khi tải chi tiết đề cương thất bại', () => {
    syllabusServiceMock.getSyllabusDetail.mockReturnValueOnce(throwError(() => new Error('500')));
    const fixture = TestBed.createComponent(CatalogCourseSyllabiComponent);
    fixture.detectChanges();

    expect((fixture.nativeElement as HTMLElement).querySelector('app-error-state')).not.toBeNull();
  });
});
