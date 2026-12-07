import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { beforeEach, describe, expect, it } from 'vitest';
import { AttainmentMeterListComponent } from './attainment-meter-list.component';

describe('AttainmentMeterListComponent', () => {
  let fixture: ComponentFixture<AttainmentMeterListComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [AttainmentMeterListComponent],
      providers: [provideRouter([])],
    }).compileComponents();

    fixture = TestBed.createComponent(AttainmentMeterListComponent);
    fixture.componentRef.setInput('heading', 'Mức đạt theo CLO');
    fixture.componentRef.setInput('headingId', 'clo-heading');
    fixture.componentRef.setInput('emptyText', 'Chưa có dữ liệu CLO.');
  });

  it('hiển thị thông báo rỗng khi danh sách trống', () => {
    fixture.componentRef.setInput('items', []);
    fixture.detectChanges();
    expect((fixture.nativeElement as HTMLElement).textContent).toContain('Chưa có dữ liệu CLO.');
  });

  it('hiển thị thanh phần trăm bị chặn và thông báo thiếu dữ liệu khi mean là null', () => {
    fixture.componentRef.setInput('items', [
      { id: '1', subjectId: 'c1', subjectCode: 'CLO1', mean: 0.825, evaluated: 18, counts: { enrolled: 20 } },
      { id: '2', subjectId: 'c2', subjectCode: 'CLO2', mean: null, evaluated: 0, counts: { enrolled: 20 } },
    ]);
    fixture.componentRef.setInput('detailLink', '/mng/calculations');
    fixture.detectChanges();

    const text = (fixture.nativeElement as HTMLElement).textContent ?? '';
    expect(text).toContain('CLO1');
    expect(text).toContain('82.5%');
    expect(text).toContain('18/20');
    expect(text).toContain('CLO2');
    expect(text).toContain('Chưa đủ dữ liệu');
    expect(text).toContain('Xem chi tiết đo lường');
  });
});
