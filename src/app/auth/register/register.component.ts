import { GoogleLoginProvider, SocialAuthService } from '@abacritt/angularx-social-login';
import { ChangeDetectionStrategy, Component, OnDestroy, OnInit, inject, signal } from '@angular/core';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { SystemConstant } from '@constants/system.constant';
import { UrlConstant } from '@constants/url.constant';
import langDataEn from '@languages/en.json';
import langDataVi from '@languages/vi.json';
import { IRegisterDTO } from '@models/auth/auth.model';
import { MakeForm } from '@models/common/make-form.model';
import { AuthService } from '@services/auth/auth.service';
import { FormValidatorService } from '@services/common/form-validator.service';
import { mustMatch } from '@validators/must-match.validator';
import { FieldErrorDisplayComponent } from '@widget/field-error-display/field-error-display.component';
import { AuthPageShellComponent } from '../shared/auth-page-shell/auth-page-shell.component';
import { PasswordInputComponent } from '../shared/password-input/password-input.component';
import { NzButtonModule } from 'ng-zorro-antd/button';
import { NzDividerModule } from 'ng-zorro-antd/divider';
import { NzFormModule } from 'ng-zorro-antd/form';
import { NzInputModule } from 'ng-zorro-antd/input';
import { NzSpinModule } from 'ng-zorro-antd/spin';
import { NzTooltipModule } from 'ng-zorro-antd/tooltip';
import { NgxSpinnerService } from 'ngx-spinner';
import { ToastrService } from 'ngx-toastr';
import { finalize, timer } from 'rxjs';

@Component({
  selector: 'app-register',
  templateUrl: './register.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    RouterLink,
    ReactiveFormsModule,
    NzFormModule,
    NzInputModule,
    NzButtonModule,
    NzTooltipModule,
    NzDividerModule,
    NzSpinModule,
    FieldErrorDisplayComponent,
    AuthPageShellComponent,
    PasswordInputComponent,
  ],
})
export class RegisterComponent implements OnInit, OnDestroy {
  private readonly fb = inject(FormBuilder);
  private readonly authSvc = inject(AuthService);
  private readonly socialLoginSvc = inject(SocialAuthService);
  private readonly router = inject(Router);
  private readonly spinner = inject(NgxSpinnerService);
  private readonly alert = inject(ToastrService);
  protected readonly formValidSvc = inject(FormValidatorService);


  // Ngon ngu hien thi //////////
  langData: Record<string, string> = (localStorage.getItem('language') === 'en' ? langDataEn : langDataVi).AUTH.REGISTER;
  //////////////////////////////

  urlConst = UrlConstant;

  form!: FormGroup<MakeForm<IRegisterDTO>>;
  readonly isLoadingGoogle = signal(true);


  ngOnInit(): void {
    if (this.authSvc.getAuthData() && this.authSvc.getToken()) {
      if (this.authSvc.checkRole(SystemConstant.MNG_ROLE.ADMIN)) {
        this.router.navigateByUrl(UrlConstant.ROUTE.MANAGEMENT.DASHBOARD);
      } else {
        this.router.navigateByUrl(UrlConstant.ROUTE.MAIN.HOMEPAGE);
      }
    } else {
      this.createForm();
      timer(1500).subscribe(() => {
        this.isLoadingGoogle.set(false);
      });
    }
  }

  ngOnDestroy(): void {
    this.spinner.hide();
  }

  createForm(): void {
    this.form = this.fb.nonNullable.group({
      email: ['', [Validators.required]],
      password: ['', [Validators.required]],
      repassword: ['', [Validators.required]],
    }, {
      validators: mustMatch('password', 'repassword'),
    });
  }

  onRegister(): void {
    if (this.form.valid) {
      this.spinner.show();
      if (this.form.get('email')?.value.split('@')[1] === 'hcmute.edu.vn') {
        this.spinner.hide();
        this.alert.error(this.langData.TAI_KHOAN_KHONG_HO_TRO);
      } else {
        this.authSvc.doRegisterForm('STUDENT', this.form.value)
          .pipe(finalize(() => { void this.spinner.hide(); }))
          .subscribe({
            next: res => {
              if (res.message === 'Success') {
                this.alert.success(this.langData.DANG_KY_THANH_CONG);
                // // Nếu cần xác minh mail thì chuyển tới trang login
                // this.router.navigateByUrl(UrlConstant.ROUTE.AUTH.LOGIN);
                // // Nếu không cần xác minh mail thì đăng nhập luôn
                this.spinner.show();
                timer(1000).subscribe(() => {
                  this.authSvc.doLoginForm({
                    email: this.form.get('email')?.value,
                    password: this.form.get('password')?.value,
                    remember: true,
                  }).pipe(finalize(() => { void this.spinner.hide(); })).subscribe({
                    next: resLogin => {
                      this.authSvc.setToken(resLogin?.token ?? '');
                      delete resLogin.token;
                      this.authSvc.setAuthData(resLogin);
                      this.router.navigateByUrl(UrlConstant.ROUTE.MAIN.HOMEPAGE);
                    },
                  });
                });
              }
            },
          });
      }
    } else {
      this.formValidSvc.validateAllFormFields(this.form);
    }
  }

  onLoginWithGoogle(): void {
    this.socialLoginSvc.getAccessToken(GoogleLoginProvider.PROVIDER_ID).then(accessToken => {
      if (accessToken) {
        this.spinner.show();
        this.authSvc.doLoginGoogle(accessToken)
          .pipe(finalize(() => { void this.spinner.hide(); }))
          .subscribe({
            next: res => {
              this.authSvc.setToken(res?.token ?? '');
              delete res.token;
              this.authSvc.setAuthData(res);
              this.router.navigateByUrl(UrlConstant.ROUTE.MANAGEMENT.DASHBOARD);
            },
          });
      }
    });
  }
}
