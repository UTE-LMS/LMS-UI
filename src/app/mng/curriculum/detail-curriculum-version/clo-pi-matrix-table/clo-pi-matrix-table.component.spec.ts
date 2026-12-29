import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ICloPiMatrix } from '@models/course/clo.model';
import { IProgramCourse } from '@models/course/course.model';
import { ISyllabus } from '@models/course/syllabus.model';
import { CloService } from '@services/course/clo.service';
import { CourseService } from '@services/course/course.service';
import { SyllabusService } from '@services/course/syllabus.service';
import { ToastrService } from 'ngx-toastr';
import { of } from 'rxjs';
import { CloPiMatrixTableComponent } from './clo-pi-matrix-table.component';

describe('CloPiMatrixTableComponent (F03 US-12, TD-27, TD-28, Q22)', () => {
  let fixture: ComponentFixture<CloPiMatrixTableComponent>;
  let component: CloPiMatrixTableComponent;

  const pvId = '671dcba5f123456789abcdef';
  const courseId = '671dcba5f123456789abcde1';
  const syllabusId = '671dcba5f123456789abcde2';

  const mockProgramCourses: IProgramCourse[] = [
    {
      id: 'pc_1',
      programVersionId: pvId,
      courseId,
      course: { id: courseId, code: 'OOPR230279', name: 'Lập trình hướng đối tượng' },
    },
  ];

  const mockSyllabi: ISyllabus[] = [
    {
      id: syllabusId,
      courseId,
      version: '2026-v1',
      status: 'CONFIRMED',
    },
  ];

  const mockMatrix: ICloPiMatrix = {
    syllabusId,
    programVersionId: pvId,
    clos: [
      { id: 'clo_1', syllabusId, courseId, code: 'CLO1', bloomLevel: 3, contentOriginal: 'Áp dụng OOP' },
    ],
    pis: [
      { id: 'pi_1_1', programVersionId: pvId, ploId: 'plo_1', code: 'PI1.1', contentShort: 'Thiết kế PM' },
      { id: 'pi_1_2', programVersionId: pvId, ploId: 'plo_1', code: 'PI1.2', contentShort: 'Kiểm thử PM' },
    ],
    links: [
      {
        cloId: 'clo_1',
        piId: 'pi_1_1',
        linkId: 'link_1',
        weight: null,
      },
    ],
  };

  const syllabusSvc = {
    getSyllabiByCourse: vi.fn(() => of(mockSyllabi)),
  };

  const cloSvc = {
    getCloPiMatrix: vi.fn(() => of(mockMatrix)),
  };

  const courseSvc = {
    getProgramCourses: vi.fn(() => of({
      content: mockProgramCourses,
      page: 0,
      size: 20,
      totalElements: mockProgramCourses.length,
      totalPages: 1,
      last: true,
    })),
    getProgramCourse: vi.fn(() => of(mockProgramCourses[0])),
  };

  beforeEach(async () => {
    vi.clearAllMocks();
    cloSvc.getCloPiMatrix.mockReturnValue(of(mockMatrix));
    await TestBed.configureTestingModule({
      imports: [CloPiMatrixTableComponent],
      providers: [
        { provide: SyllabusService, useValue: syllabusSvc },
        { provide: CloService, useValue: cloSvc },
        { provide: CourseService, useValue: courseSvc },
        { provide: ToastrService, useValue: { success: vi.fn(), error: vi.fn(), warning: vi.fn() } },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(CloPiMatrixTableComponent);
    fixture.componentRef.setInput('versionId', pvId);
    fixture.componentRef.setInput('programCourses', mockProgramCourses);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('tải ma trận CLO × PI ở chế độ chỉ xem và không hiển thị số 0 cho ô trống hoặc weight = null (Q22)', () => {
    expect(component.matrix()?.links.length).toBe(1);
    const cell1 = component.getLinkCell('clo_1', 'pi_1_1');
    const cell2 = component.getLinkCell('clo_1', 'pi_1_2');
    expect(cell1?.linkId).toBe('link_1');
    expect(cell1?.weight).toBeNull();
    expect(cell2).toBeUndefined();

    const compiled = fixture.nativeElement as HTMLElement;
    expect(compiled.textContent).toContain('W: -');
    expect(compiled.textContent).not.toContain('- (Nối)');
    expect(compiled.textContent).not.toContain('Import liên kết CLO-PI');
  });

  it('hiện nút Import liên kết CLO-PI khi canManageLinks = true và chưa có liên kết nào, nạp lại ma trận khi import xong', () => {
    cloSvc.getCloPiMatrix.mockReturnValue(of({ ...mockMatrix, links: [] }));
    fixture.componentRef.setInput('canManageLinks', true);
    component.loadMatrix();
    fixture.detectChanges();

    const compiled = fixture.nativeElement as HTMLElement;
    const btn = compiled.querySelector<HTMLButtonElement>('#btnOpenImportCloPiLinks');
    expect(btn).toBeTruthy();
    expect(btn?.disabled).toBe(false);
    expect(component.canImportLinks()).toBe(true);

    component.openImportLinksModal();
    expect(component.isImportModalVisible()).toBe(true);

    cloSvc.getCloPiMatrix.mockClear();
    const linksImportedSpy = vi.spyOn(component.linksImported, 'emit');
    component.onLinksImported();
    expect(component.isImportModalVisible()).toBe(false);
    expect(cloSvc.getCloPiMatrix).toHaveBeenCalledWith(syllabusId, pvId);
    expect(linksImportedSpy).toHaveBeenCalledTimes(1);
    expect(compiled.querySelector('[data-testid="clo-pi-matrix-note"]')?.textContent)
      .toContain('tự động cập nhật danh sách học phần đóng góp cho từng PI');
  });

  it('disable nút Import liên kết CLO-PI khi đã có ít nhất 1 liên kết kèm tooltip khóa', () => {
    fixture.componentRef.setInput('canManageLinks', true);
    fixture.detectChanges();

    expect(component.hasExistingLinks()).toBe(true);
    expect(component.canImportLinks()).toBe(false);

    const btn = (fixture.nativeElement as HTMLElement).querySelector<HTMLButtonElement>('#btnOpenImportCloPiLinks');
    expect(btn).toBeTruthy();
    expect(btn?.disabled).toBe(true);
    expect(btn?.getAttribute('title')).toBe('Ánh xạ CLO-PI đã được thiết lập và khóa, không thể import đè lại');
  });

  it('disable nút Import liên kết CLO-PI khi đề cương hoặc phiên bản CTĐT ở trạng thái ARCHIVED', () => {
    cloSvc.getCloPiMatrix.mockReturnValue(of({ ...mockMatrix, links: [] }));
    component.loadMatrix();
    fixture.componentRef.setInput('canManageRole', true);

    // Đề cương ARCHIVED
    component.syllabi.set([{ ...mockSyllabi[0], status: 'ARCHIVED' }]);
    fixture.detectChanges();
    expect(component.canImportLinks()).toBe(false);
    let btn = (fixture.nativeElement as HTMLElement).querySelector<HTMLButtonElement>('#btnOpenImportCloPiLinks');
    expect(btn?.disabled).toBe(true);

    // Đề cương CONFIRMED nhưng Phiên bản CTĐT ARCHIVED
    component.syllabi.set([mockSyllabi[0]]);
    fixture.componentRef.setInput('programVersionStatus', 'ARCHIVED');
    fixture.detectChanges();
    expect(component.canImportLinks()).toBe(false);
    btn = (fixture.nativeElement as HTMLElement).querySelector<HTMLButtonElement>('#btnOpenImportCloPiLinks');
    expect(btn?.disabled).toBe(true);
  });

  it('truyền initialCourseId chọn đúng học phần 1 lần không lặp vô hạn effect và vẫn cho đổi học phần khác', () => {
    const syncSpy = vi.spyOn(component.courseSelect, 'syncSelected');
    syllabusSvc.getSyllabiByCourse.mockClear();

    fixture.componentRef.setInput('initialCourseId', courseId);
    fixture.detectChanges();
    fixture.detectChanges();

    expect(component.selectedCourseId()).toBe(courseId);
    expect(syncSpy).toHaveBeenCalledTimes(1);
    expect(syllabusSvc.getSyllabiByCourse).toHaveBeenCalledTimes(1);

    // Đổi sang học phần khác không bị effect kéo ngược lại initialCourseId
    component.onSelectCourse('other-course-id');
    fixture.detectChanges();
    expect(component.selectedCourseId()).toBe('other-course-id');
  });
});
