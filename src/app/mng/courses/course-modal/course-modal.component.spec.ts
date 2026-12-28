import { HttpErrorResponse } from '@angular/common/http';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { SystemConstant } from '@constants/system.constant';
import { ICourse } from '@models/course/course.model';
import { AuthService } from '@services/auth/auth.service';
import { CourseService } from '@services/course/course.service';
import { FacultyService } from '@services/faculty/faculty.service';
import { NzModalService } from 'ng-zorro-antd/modal';
import { ToastrService } from 'ngx-toastr';
import { of, Subject, throwError } from 'rxjs';
import { beforeEach, describe, expect, it, MockInstance, vi } from 'vitest';
import { CourseModalComponent } from './course-modal.component';

// DỮ LIỆU THỬ NGHIỆM
const course: ICourse = { id: 'c1', code: 'CS101', name: 'Nhập môn lập trình', credits: 3, facultyId: 'f2' };

const httpError = (status: number, code: string, message: string): HttpErrorResponse => new HttpErrorResponse({
  status,
  error: { status, code, message, fieldErrors: [] },
});

describe('CourseModalComponent (F03 US-09/AC-1 thêm và sửa học phần)', () => {
  let fixture: ComponentFixture<CourseModalComponent>;
  let component: CourseModalComponent;
  let courseSvc: { createCourse: ReturnType<typeof vi.fn>; updateCourse: ReturnType<typeof vi.fn>; };
  let alert: { success: ReturnType<typeof vi.fn>; error: ReturnType<typeof vi.fn>; };
  let modalWarning: MockInstance<NzModalService['warning']>;
  let saved: ICourse[];
  let visibleChanges: boolean[];

  async function setup(roles: readonly string[], editing: ICourse | null = null, facultyId = 'f1'): Promise<void> {
    courseSvc = {
      createCourse: vi.fn(() => of({ ...course, id: 'c-new' })),
      updateCourse: vi.fn(() => of(course)),
    };
    alert = { success: vi.fn(), error: vi.fn() };
    await TestBed.configureTestingModule({
      imports: [CourseModalComponent],
      providers: [
        { provide: CourseService, useValue: courseSvc },
        {
          provide: FacultyService,
          useValue: {
            getFaculties: vi.fn(() => of({ content: [{ id: 'f1', code: 'CNTT', name: 'Khoa thử nghiệm 1' }, { id: 'f2', code: 'KT', name: 'Khoa thử nghiệm 2' }] })),
          },
        },
        { provide: AuthService, useValue: { getRoles: () => [...roles], getFacultyId: () => facultyId } },
        { provide: ToastrService, useValue: alert },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(CourseModalComponent);
    component = fixture.componentInstance;
    // Giữ NzModalService thật vì chính <nz-modal> dùng nó để mở; chỉ theo dõi hộp cảnh báo.
    modalWarning = vi.spyOn(fixture.debugElement.injector.get(NzModalService), 'warning');
    saved = [];
    visibleChanges = [];
    component.savedSuccess.subscribe(value => saved.push(value));
    component.visibleChange.subscribe(value => visibleChanges.push(value));
    fixture.componentRef.setInput('editingCourse', editing);
    fixture.componentRef.setInput('isVisible', true);
    fixture.detectChanges();
  }

  describe('thêm mới (ADMIN)', () => {
    beforeEach(async () => {
      await setup([SystemConstant.ROLE.ADMIN]);
    });

    it('gửi mã viết hoa đã cắt khoảng trắng tên, bỏ facultyId trống và không tự gán số tín chỉ bằng 0', () => {
      component.courseForm.patchValue({ code: 'cs102', name: '  Cấu trúc dữ liệu  ' });
      component.submitCourse();

      expect(courseSvc.createCourse).toHaveBeenCalledWith({ code: 'CS102', name: 'Cấu trúc dữ liệu', credits: undefined });
      expect(courseSvc.updateCourse).not.toHaveBeenCalled();
      expect(alert.success).toHaveBeenCalledTimes(1);
      expect(visibleChanges).toEqual([false]);
      expect(saved.map(c => c.id)).toEqual(['c-new']);
      expect(component.isSubmitting()).toBe(false);
    });

    it('giữ đúng số tín chỉ 0 khi người dùng nhập 0 và gửi khoa đã chọn', () => {
      component.courseForm.patchValue({ code: 'CS102', name: 'Sinh hoạt', credits: 0, facultyId: 'f2' });
      component.submitCourse();
      expect(courseSvc.createCourse).toHaveBeenCalledWith({ code: 'CS102', name: 'Sinh hoạt', credits: 0, facultyId: 'f2' });
    });

    it.each([
      ['thiếu mã', { code: '', name: 'Tên' }, 'code'],
      ['mã có khoảng trắng', { code: 'CS 102', name: 'Tên' }, 'code'],
      ['mã dài 65 ký tự', { code: 'A'.repeat(65), name: 'Tên' }, 'code'],
      ['thiếu tên', { code: 'CS102', name: '' }, 'name'],
      ['số tín chỉ âm', { code: 'CS102', name: 'Tên', credits: -1 }, 'credits'],
    ])('ca âm: %s thì đánh dấu ô lỗi và không gọi API', (_label, value, control) => {
      component.courseForm.patchValue(value);
      component.submitCourse();
      expect(courseSvc.createCourse).not.toHaveBeenCalled();
      expect(component.courseForm.get(control)?.invalid).toBe(true);
      expect(component.courseForm.get(control)?.dirty).toBe(true);
      expect(component.isSubmitting()).toBe(false);
    });

    it('409 trùng mã: hiện thông điệp backend, giữ modal mở và dữ liệu đã nhập', () => {
      courseSvc.createCourse.mockReturnValue(throwError(() => httpError(409, 'DUPLICATE', 'Mã học phần CS101 đã tồn tại.')));
      component.courseForm.patchValue({ code: 'CS101', name: 'Trùng mã' });
      component.submitCourse();

      expect(alert.error).toHaveBeenCalledWith('Mã học phần CS101 đã tồn tại.');
      expect(visibleChanges).toEqual([]);
      expect(saved).toEqual([]);
      expect(component.courseForm.getRawValue()).toMatchObject({ code: 'CS101', name: 'Trùng mã' });
      expect(component.isSubmitting()).toBe(false);
    });

    it('500: không lộ thông điệp nội bộ của máy chủ', () => {
      courseSvc.createCourse.mockReturnValue(throwError(() => httpError(500, 'INTERNAL', 'java.lang.NullPointerException')));
      component.courseForm.patchValue({ code: 'CS102', name: 'Tên' });
      component.submitCourse();
      expect(alert.error).toHaveBeenCalledTimes(1);
      expect(String(alert.error.mock.calls[0][0])).not.toContain('NullPointerException');
    });

    it('đang gửi thì nút Thêm và Hủy bị khóa để tránh gửi hai lần', () => {
      const pending = new Subject<ICourse>();
      courseSvc.createCourse.mockReturnValue(pending);
      component.courseForm.patchValue({ code: 'CS102', name: 'Tên' });
      component.submitCourse();
      fixture.detectChanges();

      const buttons = [...document.querySelectorAll<HTMLButtonElement>('.ant-modal-footer button')];
      expect(buttons).toHaveLength(2);
      expect(buttons.every(b => b.disabled)).toBe(true);

      pending.next(course);
      fixture.detectChanges();
      expect(buttons.every(b => !b.disabled)).toBe(true);
    });
  });

  describe('sửa', () => {
    it('mã học phần bất biến: ô mã bị khóa và payload cập nhật không chứa mã', async () => {
      await setup([SystemConstant.ROLE.ADMIN], course);
      expect(component.courseForm.get('code')?.disabled).toBe(true);

      component.courseForm.patchValue({ name: ' Lập trình cơ bản ', credits: null });
      component.submitCourse();
      expect(courseSvc.updateCourse).toHaveBeenCalledWith('c1', { name: 'Lập trình cơ bản', credits: undefined, facultyId: 'f2' });
      expect(courseSvc.createCourse).not.toHaveBeenCalled();
      expect(saved).toEqual([course]);
    });

    it('422 học phần đã thuộc CTĐT áp dụng: mở hộp cảnh báo kèm lý do của backend, không báo toast và giữ modal', async () => {
      await setup([SystemConstant.ROLE.ADMIN], course);
      courseSvc.updateCourse.mockReturnValue(throwError(() => httpError(422, 'COURSE_LOCKED_BY_PROGRAM_VERSION', 'Học phần thuộc phiên bản CTĐT 2024 đang áp dụng.')));
      component.submitCourse();

      expect(modalWarning).toHaveBeenCalledWith(expect.objectContaining({
        nzContent: 'Học phần thuộc phiên bản CTĐT 2024 đang áp dụng.',
      }));
      expect(alert.error).not.toHaveBeenCalled();
      expect(visibleChanges).toEqual([]);
      expect(component.isSubmitting()).toBe(false);
    });

    it('422 có thông điệp chứa chi tiết nội bộ: thay bằng câu giải thích mặc định', async () => {
      await setup([SystemConstant.ROLE.ADMIN], course);
      courseSvc.updateCourse.mockReturnValue(throwError(() => httpError(422, 'X', 'com.mongodb.MongoWriteException')));
      component.submitCourse();
      expect(modalWarning).toHaveBeenCalledWith(expect.objectContaining({
        nzContent: 'Học phần đã thuộc về phiên bản CTĐT đang áp dụng hoặc lưu trữ. Không được chỉnh sửa.',
      }));
    });
  });

  describe('phạm vi khoa (US-02)', () => {
    it.each([SystemConstant.ROLE.DEAN, SystemConstant.ROLE.VICE_DEAN])(
      '%s: khoa quản lý cố định là khoa của mình và được gửi khi tạo',
      async role => {
        await setup([role]);
        expect(component.courseForm.get('facultyId')?.disabled).toBe(true);
        component.courseForm.patchValue({ code: 'CS102', name: 'Tên' });
        component.submitCourse();
        expect(courseSvc.createCourse).toHaveBeenCalledWith(expect.objectContaining({ facultyId: 'f1' }));
      },
    );

    it('DEAN kiêm ADMIN: được chọn khoa khác', async () => {
      await setup([SystemConstant.ROLE.DEAN, SystemConstant.ROLE.ADMIN]);
      expect(component.courseForm.get('facultyId')?.enabled).toBe(true);
    });
  });

  it('mở lại để thêm mới sau khi sửa: form sạch và ô mã được nhập lại', async () => {
    await setup([SystemConstant.ROLE.ADMIN], course);
    fixture.componentRef.setInput('isVisible', false);
    fixture.detectChanges();
    fixture.componentRef.setInput('editingCourse', null);
    fixture.componentRef.setInput('isVisible', true);
    fixture.detectChanges();

    expect(component.courseForm.getRawValue()).toEqual({ facultyId: '', code: '', name: '', credits: null });
    expect(component.courseForm.get('code')?.enabled).toBe(true);
  });
});
