import { ChangeDetectionStrategy, Component, OnDestroy, OnInit, inject } from '@angular/core';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { UrlConstant } from '@constants/url.constant';
import langDataEn from '@languages/en.json';
import langDataVi from '@languages/vi.json';
import { IResetPasswordDTO } from '@models/auth/auth.model';
import { MakeForm } from '@models/common/make-form.model';
import { AuthService } from '@services/auth/auth.service';
import { FormValidatorService } from '@services/common/form-validator.service';
import { mustMatch } from '@validators/must-match.validator';
import { FieldErrorDisplayComponent } from '@widget/field-error-display/field-error-display.component';
import { AuthPageShellComponent } from '../shared/auth-page-shell/auth-page-shell.component';
import { PasswordInputComponent } from '../shared/password-input/password-input.component';
import { NzButtonModule } from 'ng-zorro-antd/button';
import { NzFormModule } from 'ng-zorro-antd/form';
import { NgxSpinnerService } from 'ngx-spinner';
import { ToastrService } from 'ngx-toastr';
import { finalize } from 'rxjs';

@Component({
  selector: 'app-reset-password',
  templateUrl: './reset-password.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    ReactiveFormsModule,
    NzFormModule,
    NzButtonModule,
    FieldErrorDisplayComponent,
    AuthPageShellComponent,
    PasswordInputComponent,
  ],
})
export class ResetPasswordComponent implements OnInit, OnDestroy {
  private readonly fb = inject(FormBuilder);
  private readonly authSvc = inject(AuthService);
  private readonly router = inject(Router);
  private readonly spinner = inject(NgxSpinnerService);
  private readonly alert = inject(ToastrService);
  private readonly activatedRouter = inject(ActivatedRoute);
  protected readonly formValidSvc = inject(FormValidatorService);


  // Ngon ngu hien thi //////////
  langData: Record<string, string> = (localStorage.getItem('language') === 'en' ? langDataEn : langDataVi).AUTH.RESET_PASS;
  //////////////////////////////

  form!: FormGroup<MakeForm<IResetPasswordDTO>>;
  resetPassToken = '';

  ngOnInit(): void {
    // activatedRouter.queryParams : `?key=value`
    // activatedRouter.params : `/:id` in router config
    this.activatedRouter.queryParams.subscribe({
      next: queryParams => {
        if (queryParams.id) {
          this.resetPassToken = queryParams.id;
          this.createFormGroupLogin();
        } else {
          this.router.navigateByUrl(UrlConstant.ROUTE.AUTH.LOGIN);
        }
      },
    });
  }

  ngOnDestroy(): void {
    this.spinner.hide();
  }

  createFormGroupLogin(): void {
    this.form = this.fb.nonNullable.group({
      password: ['', [Validators.required]],
      repassword: ['', [Validators.required]],
    }, {
      validators: mustMatch('password', 'repassword'),
    });
  }

  onResetPass(): void {
    if (this.form.valid) {
      this.spinner.show();
      this.authSvc.doResetPasswordUpdate('STUDENT', this.form.value, this.resetPassToken)
        .pipe(finalize(() => { void this.spinner.hide(); }))
        .subscribe({
          next: res => {
            if (res.message === 'Success') {
              this.alert.success(this.langData.CAP_NHAT_THANH_CONG);
              this.router.navigateByUrl(UrlConstant.ROUTE.AUTH.LOGIN);
            } else {
              this.router.navigateByUrl(UrlConstant.ROUTE.AUTH.LOGIN);
            }
          },
        });
    } else {
      this.formValidSvc.validateAllFormFields(this.form);
    }
  }
}
