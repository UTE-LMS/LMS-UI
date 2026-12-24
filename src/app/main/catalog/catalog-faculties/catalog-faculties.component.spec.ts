import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { IPagedResults } from '@models/common/response-data.model';
import { IFaculty } from '@models/faculty/faculty.model';
import { FacultyService } from '@services/faculty/faculty.service';
import { of, throwError } from 'rxjs';
import { CatalogFacultiesComponent } from './catalog-faculties.component';

const MOCK_FACULTIES: IFaculty[] = [
  { id: 'fac-1', code: 'CNTT', name: 'Khoa Công nghệ Thông tin (DỮ LIỆU THỬ NGHIỆM)', isActive: true },
  { id: 'fac-2', code: 'CKM', name: 'Khoa Cơ khí Chế tạo máy (DỮ LIỆU THỬ NGHIỆM)', isActive: true },
];

describe('CatalogFacultiesComponent', () => {
  const facultyServiceMock = {
    getFaculties: vi.fn<(...args: unknown[]) => ReturnType<FacultyService['getFaculties']>>(),
  };

  const makePage = (content: IFaculty[], totalElements = content.length): IPagedResults<IFaculty> => ({
    content,
    page: 0,
    size: 12,
    totalElements,
    totalPages: Math.max(1, Math.ceil(totalElements / 12)),
    last: totalElements <= 12,
  });

  beforeEach(async () => {
    vi.clearAllMocks();
    facultyServiceMock.getFaculties.mockReturnValue(of(makePage(MOCK_FACULTIES, 25)));

    await TestBed.configureTestingModule({
      imports: [CatalogFacultiesComponent],
      providers: [
        provideRouter([]),
        { provide: FacultyService, useValue: facultyServiceMock },
      ],
    }).compileComponents();
  });

  it('tải danh sách khoa từ FacultyService, hiển thị thẻ và phân trang khi có nhiều khoa', () => {
    const fixture = TestBed.createComponent(CatalogFacultiesComponent);
    fixture.detectChanges();
    const el = fixture.nativeElement as HTMLElement;

    expect(facultyServiceMock.getFaculties).toHaveBeenCalledWith(0, 12, '', true);
    expect(el.querySelectorAll('[data-testid="faculty-card"]')).toHaveLength(2);
    expect(el.querySelector('[data-testid="faculties-total-badge"]')?.textContent).toContain('2/25');
    expect(el.querySelector('[data-testid="faculties-pagination"]')).not.toBeNull();
  });

  it('chuyển trang gọi lại API với page tương ứng', () => {
    const fixture = TestBed.createComponent(CatalogFacultiesComponent);
    fixture.detectChanges();

    fixture.componentInstance.onPageIndexChange(2);
    expect(facultyServiceMock.getFaculties).toHaveBeenLastCalledWith(1, 12, '', true);
  });

  it('bấm chọn khoa điều hướng sang trang CTĐT của khoa đó', () => {
    const router = TestBed.inject(Router);
    const navSpy = vi.spyOn(router, 'navigate').mockResolvedValue(true);

    const fixture = TestBed.createComponent(CatalogFacultiesComponent);
    fixture.detectChanges();

    const btn = (fixture.nativeElement as HTMLElement).querySelector('[data-testid="btn-open-faculty-programs"]') as HTMLButtonElement;
    btn.click();

    expect(navSpy).toHaveBeenCalledWith(['/catalog/faculties/fac-1/programs']);
  });

  it('hiển thị trạng thái lỗi khi API thất bại', () => {
    facultyServiceMock.getFaculties.mockReturnValueOnce(throwError(() => new Error('Network error')));
    const fixture = TestBed.createComponent(CatalogFacultiesComponent);
    fixture.detectChanges();
    const el = fixture.nativeElement as HTMLElement;

    expect(el.querySelector('app-error-state')).not.toBeNull();
    expect(el.querySelectorAll('[data-testid="faculty-card"]')).toHaveLength(0);
  });
});
