import { TestBed } from '@angular/core/testing';
import { ActivatedRoute, convertToParamMap, provideRouter, Router } from '@angular/router';
import { IPagedResults } from '@models/common/response-data.model';
import { IFaculty } from '@models/faculty/faculty.model';
import { IProgram } from '@models/program/program.model';
import { FacultyService } from '@services/faculty/faculty.service';
import { ProgramService } from '@services/program/program.service';
import { of, throwError } from 'rxjs';
import { CatalogProgramsComponent } from './catalog-programs.component';

const MOCK_FACULTY: IFaculty = {
  id: 'fac-1',
  code: 'CNTT',
  name: 'Khoa Công nghệ Thông tin (DỮ LIỆU THỬ NGHIỆM)',
  isActive: true,
};

const MOCK_PROGRAMS: IProgram[] = [
  {
    id: 'prog-1',
    code: '7480201',
    name: 'Công nghệ Thông tin (DỮ LIỆU THỬ NGHIỆM)',
    facultyId: 'fac-1',
    level: 'Đại học',
    degree: 'Kỹ sư',
    isActive: true,
  },
];

describe('CatalogProgramsComponent', () => {
  const facultyServiceMock = {
    getFacultyById: vi.fn<() => ReturnType<FacultyService['getFacultyById']>>(() => of(MOCK_FACULTY)),
  };
  const programServiceMock = {
    getPrograms: vi.fn<(...args: unknown[]) => ReturnType<ProgramService['getPrograms']>>(),
  };

  const makePage = (content: IProgram[]): IPagedResults<IProgram> => ({
    content,
    page: 0,
    size: 12,
    totalElements: content.length,
    totalPages: 1,
    last: true,
  });

  beforeEach(async () => {
    vi.clearAllMocks();
    facultyServiceMock.getFacultyById.mockReturnValue(of(MOCK_FACULTY));
    programServiceMock.getPrograms.mockReturnValue(of(makePage(MOCK_PROGRAMS)));

    await TestBed.configureTestingModule({
      imports: [CatalogProgramsComponent],
      providers: [
        provideRouter([]),
        { provide: ActivatedRoute, useValue: { paramMap: of(convertToParamMap({ facultyId: 'fac-1' })) } },
        { provide: FacultyService, useValue: facultyServiceMock },
        { provide: ProgramService, useValue: programServiceMock },
      ],
    }).compileComponents();
  });

  it('tải danh sách CTĐT theo facultyId và điều hướng sang trang phiên bản khi chọn', () => {
    const router = TestBed.inject(Router);
    const navSpy = vi.spyOn(router, 'navigate').mockResolvedValue(true);

    const fixture = TestBed.createComponent(CatalogProgramsComponent);
    fixture.detectChanges();
    const el = fixture.nativeElement as HTMLElement;

    expect(programServiceMock.getPrograms).toHaveBeenCalledWith(0, 12, 'fac-1', undefined, undefined, '');
    expect(el.querySelectorAll('[data-testid="catalog-program-card"]')).toHaveLength(1);

    const btn = el.querySelector('[data-testid="btn-open-program-versions"]') as HTMLButtonElement;
    btn.click();
    expect(navSpy).toHaveBeenCalledWith(['/catalog/faculties/fac-1/programs/prog-1/versions']);
  });

  it('hiển thị trạng thái lỗi khi tải CTĐT thất bại', () => {
    programServiceMock.getPrograms.mockReturnValueOnce(throwError(() => new Error('500')));
    const fixture = TestBed.createComponent(CatalogProgramsComponent);
    fixture.detectChanges();

    expect((fixture.nativeElement as HTMLElement).querySelector('app-error-state')).not.toBeNull();
  });
});
