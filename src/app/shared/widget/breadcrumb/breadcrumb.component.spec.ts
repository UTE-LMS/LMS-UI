import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { BreadcrumbComponent } from './breadcrumb.component';
import { BreadCrumb } from './breadcrumb.model';

describe('BreadcrumbComponent', () => {
  let fixture: ComponentFixture<BreadcrumbComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [BreadcrumbComponent],
      providers: [provideRouter([])],
    }).compileComponents();

    fixture = TestBed.createComponent(BreadcrumbComponent);
  });

  it('should render parent links and current heading', () => {
    fixture.componentRef.setInput('breadcrumb', new BreadCrumb({
      heading: 'Thêm người dùng',
      listBreadcrumb: [
        { title: 'Tổng quan', link: '/mng/dashboard' },
        { title: 'Người dùng', link: '/mng/users' },
      ],
    }));
    fixture.detectChanges();

    const el = fixture.nativeElement as HTMLElement;
    const links = Array.from(el.querySelectorAll<HTMLAnchorElement>('a'));
    expect(links.length).toBe(2);
    expect(links[0].textContent?.trim()).toBe('Tổng quan');
    expect(links[0].getAttribute('href')).toBe('/mng/dashboard');
    expect(links[1].textContent?.trim()).toBe('Người dùng');
    expect(links[1].getAttribute('href')).toBe('/mng/users');

    const current = el.querySelector<HTMLElement>('span.font-medium');
    expect(current?.textContent?.trim()).toBe('Thêm người dùng');
  });

  it('should render only heading when listBreadcrumb is empty', () => {
    fixture.componentRef.setInput('breadcrumb', new BreadCrumb({
      heading: 'Tổng quan',
      listBreadcrumb: [],
    }));
    fixture.detectChanges();

    const el = fixture.nativeElement as HTMLElement;
    const links = el.querySelectorAll('a');
    expect(links.length).toBe(0);

    const current = el.querySelector<HTMLElement>('span.font-medium');
    expect(current?.textContent?.trim()).toBe('Tổng quan');
  });
});
