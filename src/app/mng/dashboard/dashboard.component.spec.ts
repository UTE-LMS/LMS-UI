import { Component } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { AuthService } from '@services/auth/auth.service';
import { describe, expect, it } from 'vitest';
import { DashboardComponent } from './dashboard.component';
import { LecturerDashboardComponent } from './lecturer-dashboard/lecturer-dashboard.component';
import { ProgramDashboardComponent } from './program-dashboard/program-dashboard.component';

@Component({ selector: 'app-lecturer-dashboard', template: '' })
class LecturerStubComponent {}

@Component({ selector: 'app-program-dashboard', template: '' })
class ProgramStubComponent {}

describe('DashboardComponent (Tổng quan)', () => {
  function setup(roles: string[]): ComponentFixture<DashboardComponent> {
    const manages = roles.some(r => ['ADMIN', 'DEAN', 'VICE_DEAN'].includes(r));
    TestBed.configureTestingModule({
      imports: [DashboardComponent],
      providers: [
        provideRouter([]),
        {
          provide: AuthService,
          useValue: {
            getUsername: () => 'user.test',
            hasAnyRole: (r: readonly string[]) => r.some(x => roles.includes(x)),
            isLecturerOnly: () => roles.includes('LECTURER') && !manages,
          },
        },
      ],
    }).overrideComponent(DashboardComponent, {
      remove: { imports: [LecturerDashboardComponent, ProgramDashboardComponent] },
      add: { imports: [LecturerStubComponent, ProgramStubComponent] },
    });
    const fixture = TestBed.createComponent(DashboardComponent);
    fixture.detectChanges();
    return fixture;
  }

  it.each([['ADMIN'], ['DEAN'], ['VICE_DEAN']])('US-DASH-02/AC-1: %s vào dashboard theo CTĐT', role => {
    const host = setup([role]).nativeElement as HTMLElement;
    expect(host.querySelector('app-program-dashboard')).not.toBeNull();
    expect(host.querySelector('app-lecturer-dashboard')).toBeNull();
  });

  it('US-DASH-02/AC-1: giảng viên giữ dashboard của lớp phụ trách, không phải chọn CTĐT', () => {
    const host = setup(['LECTURER']).nativeElement as HTMLElement;
    expect(host.querySelector('app-lecturer-dashboard')).not.toBeNull();
    expect(host.querySelector('app-program-dashboard')).toBeNull();
  });

  it('lối tắt lọc theo vai trò: giảng viên không thấy Nhật ký thao tác', () => {
    const component = setup(['LECTURER']).componentInstance;
    expect(component.quickLinks.some(l => l.title === 'Nhật ký thao tác')).toBe(false);
    expect(component.quickLinks.some(l => l.title === 'Đo lường')).toBe(true);
  });
});
