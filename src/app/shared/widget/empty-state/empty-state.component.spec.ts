import { Component } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { EmptyStateComponent } from './empty-state.component';

@Component({
  imports: [EmptyStateComponent],
  template: `
    <app-empty-state title="Chưa có Khoa nào" description="Hãy thêm Khoa mới." icon="fa-folder-open" variant="dashed">
      <button type="button" class="btn-create">Tạo mới</button>
    </app-empty-state>
  `,
})
class TestHostComponent {}

describe('EmptyStateComponent', () => {
  let fixture: ComponentFixture<TestHostComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [TestHostComponent],
    }).compileComponents();

    fixture = TestBed.createComponent(TestHostComponent);
    fixture.detectChanges();
  });

  it('hiển thị tiêu đề, mô tả, biểu tượng và nút hành động được chiếu vào', () => {
    const el = fixture.nativeElement as HTMLElement;
    expect(el.textContent).toContain('Chưa có Khoa nào');
    expect(el.textContent).toContain('Hãy thêm Khoa mới.');
    expect(el.querySelector('i.fa-folder-open')).not.toBeNull();
    expect(el.querySelector('.btn-create')?.textContent).toContain('Tạo mới');
  });
});
