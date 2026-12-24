import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { IPagedResults } from '@models/common/response-data.model';
import { ICourse } from '@models/course/course.model';
import { IFaculty } from '@models/faculty/faculty.model';
import { CourseService } from '@services/course/course.service';
import { FacultyService } from '@services/faculty/faculty.service';
import { of, throwError } from 'rxjs';
import { CatalogCoursesComponent } from './catalog-courses.component';

const MOCK_FACULTIES: IFaculty[] = [
  { id: 'fac-1', code: 'CNTT', name: 'Khoa Công nghệ Thông tin (DỮ LIỆU THỬ NGHIỆM)', isActive: true },
];

const MOCK_COURSES: ICourse[] = [
  {
    id: 'course-1',
    code: 'IT101',
    name: 'Nhập môn lập trình (DỮ LIỆU THỬ NGHIỆM)',
    credits: 3,
    facultyId: 'fac-1',
    isActive: true,
  },
  {
    id: 'course-2',
    code: 'IT202',
    name: 'Cấu trúc dữ liệu và giải thuật (DỮ LIỆU THỬ NGHIỆM)',
    credits: 4,
    facultyId: 'fac-1',
    isActive: true,
  },
];

describe('CatalogCoursesComponent', () => {
  const courseServiceMock = {
    getCourses: vi.fn<(...args: unknown[]) => ReturnType<CourseService['getCourses']>>(),
  };
  const facultyServiceMock = {
    getFaculties: vi.fn<(...args: unknown[]) => ReturnType<FacultyService['getFaculties']>>(),
  };

  const makeCoursePage = (content: ICourse[], totalElements = content.length): IPagedResults<ICourse> => ({
    content,
    page: 0,
    size: 12,
    totalElements,
    totalPages: Math.max(1, Math.ceil(totalElements / 12)),
    last: totalElements <= 12,
  });

  beforeEach(async () => {
    vi.clearAllMocks();
    courseServiceMock.getCourses.mockReturnValue(of(makeCoursePage(MOCK_COURSES, 26)));
    facultyServiceMock.getFaculties.mockReturnValue(of({
      content: MOCK_FACULTIES,
      page: 0,
      size: 100,
      totalElements: 1,
      totalPages: 1,
      last: true,
    }));

    await TestBed.configureTestingModule({
      imports: [CatalogCoursesComponent],
      providers: [
        provideRouter([]),
        { provide: CourseService, useValue: courseServiceMock },
        { provide: FacultyService, useValue: facultyServiceMock },
      ],
    }).compileComponents();
  });

  it('tải danh sách học phần từ CourseService, hiển thị thẻ và phân trang khi nhiều học phần', () => {
    const fixture = TestBed.createComponent(CatalogCoursesComponent);
    fixture.detectChanges();
    const el = fixture.nativeElement as HTMLElement;

    expect(courseServiceMock.getCourses).toHaveBeenCalledWith(0, 12, undefined, undefined, true);
    expect(el.querySelectorAll('[data-testid="catalog-course-card"]')).toHaveLength(2);
    expect(el.querySelector('[data-testid="courses-total-badge"]')?.textContent).toContain('2/26');
    expect(el.querySelector('[data-testid="courses-pagination"]')).not.toBeNull();
  });

  it('lọc theo khoa và chuyển trang gọi lại API đúng tham số', () => {
    const fixture = TestBed.createComponent(CatalogCoursesComponent);
    fixture.detectChanges();

    fixture.componentInstance.onFacultyChange('fac-1');
    expect(courseServiceMock.getCourses).toHaveBeenLastCalledWith(0, 12, undefined, 'fac-1', true);

    fixture.componentInstance.onPageIndexChange(2);
    expect(courseServiceMock.getCourses).toHaveBeenLastCalledWith(1, 12, undefined, 'fac-1', true);
  });

  it('bấm Xem đề cương điều hướng sang trang chi tiết đề cương của học phần đó', () => {
    const router = TestBed.inject(Router);
    const navSpy = vi.spyOn(router, 'navigate').mockResolvedValue(true);

    const fixture = TestBed.createComponent(CatalogCoursesComponent);
    fixture.detectChanges();

    const btn = (fixture.nativeElement as HTMLElement).querySelector('[data-testid="btn-open-direct-course-syllabi"]') as HTMLButtonElement;
    btn.click();

    expect(navSpy).toHaveBeenCalledWith(['/catalog/courses/course-1/syllabi']);
  });

  it('hiển thị trạng thái lỗi khi API thất bại', () => {
    courseServiceMock.getCourses.mockReturnValueOnce(throwError(() => new Error('500')));
    const fixture = TestBed.createComponent(CatalogCoursesComponent);
    fixture.detectChanges();

    expect((fixture.nativeElement as HTMLElement).querySelector('app-error-state')).not.toBeNull();
  });
});
