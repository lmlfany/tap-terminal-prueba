import { HttpErrorResponse } from '@angular/common/http';
import { Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { RouterLink } from '@angular/router';
import { AuthService } from '../../../core/services/auth.service';
import { applyServerErrors } from '../../../shared/utils/form-errors';

@Component({
  selector: 'app-forgot-password',
  imports: [ReactiveFormsModule, MatFormFieldModule, MatInputModule, RouterLink],
  templateUrl: './forgot-password.component.html',
  styleUrl: '../login/login.component.scss',
})
export class ForgotPasswordComponent {
  private readonly fb = inject(FormBuilder);
  private readonly auth = inject(AuthService);

  readonly sending = signal(false);
  readonly message = signal<string | null>(null);
  readonly error = signal<string | null>(null);

  readonly form = this.fb.nonNullable.group({
    email: ['', [Validators.required, Validators.email]],
  });

  submit(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    this.sending.set(true);
    this.message.set(null);
    this.error.set(null);

    this.auth.forgotPassword(this.form.getRawValue().email).subscribe({
      next: (res: { message: string | null; }) => {
        this.message.set(res.message);
        this.sending.set(false);
      },
      error: (err: HttpErrorResponse) => {
        // 0 y 5xx ya los muestra el interceptor en un modal
        const handledGlobally = err.status === 0 || err.status >= 500;
        if (!applyServerErrors(this.form, err) && !handledGlobally) {
          this.error.set(err.error?.message ?? 'No se pudo enviar el correo.');
        }
        this.sending.set(false);
      },
    });
  }
}
