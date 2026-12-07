import { ComponentFixture, TestBed } from '@angular/core/testing';
import { IUser } from '@models/user/user.model';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { FacultyPmModalComponent } from './faculty-pm-modal.component';

describe('FacultyPmModalComponent', () => {
  let fixture: ComponentFixture<FacultyPmModalComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [FacultyPmModalComponent],
    }).compileComponents();

    fixture = TestBed.createComponent(FacultyPmModalComponent);
  });

  it('hiển thị danh sách nhân sự, cảnh báo xung đột 409 và phát closed khi nhấn Đóng', () => {
    const closeSpy = vi.fn();
    fixture.componentInstance.closed.subscribe(closeSpy);
    fixture.componentRef.setInput('visible', true);
    fixture.componentRef.setInput('isAdmin', true);
    fixture.componentRef.setInput('faculty', { id: 'f1', code: 'FIT', name: 'CNTT', isActive: true });
    fixture.componentRef.setInput('assignedPms', [
      { id: 'u1', username: 'dean.fit', fullName: 'TS. Nam', email: 'nam@fit.edu.vn', roles: ['DEAN'] } as IUser,
    ]);
    fixture.componentRef.setInput('conflictError', 'Xung đột 1 nhân sự = 1 Khoa');
    fixture.detectChanges();

    expect(document.querySelectorAll('.pm-item').length).toBe(1);
    expect(document.querySelector('#pmConflictAlert')?.textContent).toContain('Xung đột 1 nhân sự = 1 Khoa');

    const closeBtn = document.querySelector<HTMLButtonElement>('#btnClosePmModal');
    closeBtn?.click();
    expect(closeSpy).toHaveBeenCalled();
  });
});
