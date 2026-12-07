import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { StatCardComponent } from './stat-card.component';

describe('StatCardComponent', () => {
  let fixture: ComponentFixture<StatCardComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [StatCardComponent],
      providers: [provideRouter([])],
    }).compileComponents();

    fixture = TestBed.createComponent(StatCardComponent);
    fixture.componentRef.setInput('label', 'Tổng sinh viên');
    fixture.componentRef.setInput('value', 42);
  });

  it('hiển thị nhãn, giá trị và phụ đề khi không có routerLink', () => {
    fixture.componentRef.setInput('subtext', 'Đang học');
    fixture.componentRef.setInput('tone', 'success');
    fixture.detectChanges();

    const el = fixture.nativeElement as HTMLElement;
    expect(el.querySelector('a')).toBeNull();
    expect(el.textContent).toContain('Tổng sinh viên');
    expect(el.textContent).toContain('42');
    expect(el.textContent).toContain('Đang học');
  });

  it('render thẻ liên kết khi có routerLink', () => {
    fixture.componentRef.setInput('routerLink', '/mng/sections');
    fixture.detectChanges();

    const anchor = (fixture.nativeElement as HTMLElement).querySelector('a');
    expect(anchor).not.toBeNull();
  });
});
