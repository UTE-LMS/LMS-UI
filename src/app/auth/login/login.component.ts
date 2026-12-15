import { ChangeDetectionStrategy, Component, DestroyRef, inject, OnInit, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormGroup, NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { GoogleSigninButtonDirective, SocialAuthService } from '@abacritt/angularx-social-login';
import { ActivatedRoute, Router } from '@angular/router';
import { environment } from '@env';
import { UrlConstant } from '@constants/url.constant';
import { ILoginRequest } from '@models/auth/auth.model';
import { MakeForm } from '@models/common/make-form.model';
import { AuthService } from '@services/auth/auth.service';
import { toUserError } from '@services/common/api-error.util';
import { FormValidatorService } from '@services/common/form-validator.service';
import { trimmedMinLength } from '@validators/trimmed.validator';
import { FieldErrorDisplayComponent } from '@widget/field-error-display/field-error-display.component';
import { AuthPageShellComponent } from '../shared/auth-page-shell/auth-page-shell.component';
import { PasswordInputComponent } from '../shared/password-input/password-input.component';
import { NzButtonModule } from 'ng-zorro-antd/button';
import { NzCheckboxModule } from 'ng-zorro-antd/checkbox';
import { NzDividerModule } from 'ng-zorro-antd/divider';
import { NzFormModule } from 'ng-zorro-antd/form';
import { NzGridModule } from 'ng-zorro-antd/grid';
import { NzInputModule } from 'ng-zorro-antd/input';
import { NzTooltipModule } from 'ng-zorro-antd/tooltip';
import { catchError, EMPTY, exhaustMap, filter, finalize, map, Subject, tap } from 'rxjs';

/** Thông báo dùng chung khi lỗi 401 không có body chuẩn (sai tài khoản/mật khẩu hoặc tài khoản bị khóa). */
const GENERIC_LOGIN_FAILED = 'Tên đăng nhập hoặc mật khẩu không chính xác';

@Component({
  selector: 'app-login',
  templateUrl: './login.component.html',
  styleUrl: './login.component.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    ReactiveFormsModule,
    NzFormModule,
    NzGridModule,
    NzInputModule,
    NzButtonModule,
    NzDividerModule,
    NzCheckboxModule,
    NzTooltipModule,
    FieldErrorDisplayComponent,
    GoogleSigninButtonDirective,
    AuthPageShellComponent,
    PasswordInputComponent,
  ],
})
export class LoginComponent implements OnInit {
  private readonly destroyRef = inject(DestroyRef);
  private readonly fb = inject(NonNullableFormBuilder);
  private readonly authSvc = inject(AuthService);
  private readonly socialAuthSvc = inject(SocialAuthService);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);
  protected readonly formValidSvc = inject(FormValidatorService);

  form!: FormGroup<MakeForm<ILoginRequest>>;
  readonly isSubmitting = signal(false);
  /** Thông báo lỗi từ backend (401, 400 không gắn được vào ô nhập), hiển thị ngay trong thẻ đăng nhập. */
  readonly loginErrorMsg = signal('');
  /** Chỉ hiện nút Google khi đã cấu hình client ID (ADR 0016); rỗng thì ẩn và không nạp script của Google. */
  protected readonly googleEnabled = environment.googleClientId.length > 0;

  private readonly submit$ = new Subject<void>();

  constructor() {
    this.setupSubmitStream();
    this.setupGoogleStream();
  }

  ngOnInit(): void {
    if (this.authSvc.isAuthenticated()) {
      this.router.navigateByUrl(this.resolveTargetUrl());
      return;
    }
    this.form = this.fb.group({
      username: ['', [Validators.required, trimmedMinLength(3)]],
      password: ['', [Validators.required]],
    });
  }

  onSubmit(): void {
    this.submit$.next();
  }

  private setupSubmitStream(): void {
    this.submit$.pipe(
      filter(() => {
        this.loginErrorMsg.set('');
        if (this.form.invalid) {
          this.formValidSvc.validateAllFormFields(this.form);
          return false;
        }
        return true;
      }),
      exhaustMap(() => {
        this.isSubmitting.set(true);
        const raw = this.form.getRawValue();
        // Backend tự trim và lowercase username; làm sẵn ở đây để người dùng thấy giá trị thật sự được gửi.
        const body: ILoginRequest = { username: raw.username.trim().toLowerCase(), password: raw.password };
        return this.authSvc.login(body).pipe(
          tap(() => void this.router.navigateByUrl(this.resolveTargetUrl())),
          catchError((err: unknown) => {
            this.showLoginError(err);
            return EMPTY;
          }),
          finalize(() => this.isSubmitting.set(false)),
        );
      }),
      takeUntilDestroyed(this.destroyRef),
    ).subscribe();
  }

  /**
   * Nút Google (Google Identity Services) phát ID token qua `authState`; đổi nó lấy phiên của hệ thống. Backend chỉ nhận
   * email trùng tài khoản Admin đã tạo, nên lỗi 401 hiện ngay trong thẻ đăng nhập như đăng nhập mật khẩu.
   */
  private setupGoogleStream(): void {
    this.socialAuthSvc.authState.pipe(
      map(user => user?.idToken ?? ''),
      filter(idToken => idToken.length > 0),
      tap(() => {
        this.loginErrorMsg.set('');
        this.isSubmitting.set(true);
      }),
      exhaustMap(idToken => this.authSvc.loginWithGoogle(idToken).pipe(
        tap(() => void this.router.navigateByUrl(this.resolveTargetUrl())),
        catchError((err: unknown) => {
          this.showLoginError(err);
          return EMPTY;
        }),
        finalize(() => {
          this.isSubmitting.set(false);
          this.forgetGoogleUser();
        }),
      )),
      takeUntilDestroyed(this.destroyRef),
    ).subscribe();
  }

  /**
   * `authState` giữ người dùng Google gần nhất và phát lại cho người đăng ký sau. Xóa đi để lần vào trang đăng nhập
   * kế tiếp (ví dụ sau khi đăng xuất) không tự gửi lại ID token cũ đã hết hạn.
   */
  private forgetGoogleUser(): void {
    void this.socialAuthSvc.signOut().catch(() => undefined);
  }

  private showLoginError(err: unknown): void {
    const userErr = toUserError(err);
    if (userErr.status === 400 && userErr.fieldErrors.length) {
      this.loginErrorMsg.set(userErr.fieldErrors.map(item => item.message).join(' '));
    } else if (userErr.status === 401) {
      this.loginErrorMsg.set(userErr.serverMessage ?? GENERIC_LOGIN_FAILED);
    } else if (userErr.status >= 400 && userErr.status < 500 && userErr.status !== 403) {
      this.loginErrorMsg.set(userErr.serverMessage ?? userErr.message);
    }
    // Lỗi 5xx và mất mạng đã được HandlerErrorService báo bằng toast.
  }

  /** returnUrl chỉ nhận đường dẫn nội bộ, tránh chuyển hướng ra trang ngoài. */
  private resolveTargetUrl(): string {
    const returnUrl = this.route.snapshot.queryParamMap.get('returnUrl');
    if (returnUrl?.startsWith('/') && !returnUrl.startsWith('//') && !returnUrl.startsWith(UrlConstant.ROUTE.AUTH.LOGIN)) {
      return returnUrl;
    }
    return UrlConstant.ROUTE.MANAGEMENT.DASHBOARD;
  }
}
