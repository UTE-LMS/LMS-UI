import { ComponentFixture, TestBed } from '@angular/core/testing';
import { IFaculty } from '@models/faculty/faculty.model';
import { IProgram } from '@models/program/program.model';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { HomeFacultyProgramFilterComponent } from './home-faculty-program-filter.component';

describe('HomeFacultyProgramFilterComponent', () => {
  let fixture: ComponentFixture<HomeFacultyProgramFilterComponent>;

  const faculties = [{ id: 'f1', code: 'CNTT', name: 'Công nghệ thông tin', isActive: true }] as IFaculty[];
  const programs = [{ id: 'p1', code: '7480201', name: 'Kỹ thuật phần mềm', facultyId: 'f1', isActive: true }] as IProgram[];

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [HomeFacultyProgramFilterComponent],
    }).compileComponents();

    fixture = TestBed.createComponent(HomeFacultyProgramFilterComponent);
    fixture.componentRef.setInput('faculties', faculties);
    fixture.componentRef.setInput('programs', programs);
  });

  it('hiển thị thẻ chọn nhanh Khoa khi chưa chọn Khoa và phát facultyChange khi nhấn', () => {
    const spy = vi.fn();
    fixture.componentInstance.facultyChange.subscribe(spy);
    fixture.detectChanges();

    const el = fixture.nativeElement as HTMLElement;
    const card = el.querySelector<HTMLButtonElement>('.quick-faculty-card');
    expect(card?.textContent).toContain('CNTT');
    card?.click();
    expect(spy).toHaveBeenCalledWith('f1');
  });

  it('hiển thị thẻ chọn nhanh CTĐT khi đã chọn Khoa và phát programChange khi nhấn', () => {
    fixture.componentRef.setInput('selectedFacultyId', 'f1');
    fixture.componentRef.setInput('showProgramLevel', true);
    const spy = vi.fn();
    fixture.componentInstance.programChange.subscribe(spy);
    fixture.detectChanges();

    const el = fixture.nativeElement as HTMLElement;
    const card = el.querySelector<HTMLButtonElement>('.quick-program-card');
    expect(card?.textContent).toContain('7480201');
    expect(card?.textContent).toContain('Đại học');
    card?.click();
    expect(spy).toHaveBeenCalledWith('p1');
  });
});
