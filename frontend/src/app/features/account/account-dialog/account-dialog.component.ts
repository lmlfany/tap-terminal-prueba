import { HttpErrorResponse } from '@angular/common/http';
import { Component, OnDestroy, inject, signal } from '@angular/core';
import { AbstractControl, FormBuilder, ReactiveFormsModule, ValidationErrors, Validators } from '@angular/forms';
import { MatDialogModule } from '@angular/material/dialog';
import { of, switchMap } from 'rxjs';
import { AuthService } from '../../../core/services/auth.service';
import { ModalComponent } from '../../../shared/components/modal/modal.component';
import { AlertService } from '../../../shared/services/alert.service';
import { applyServerErrors } from '../../../shared/utils/form-errors';

/** La nueva contraseña y su confirmación deben coincidir. */
function passwordsMatch(group: AbstractControl): ValidationErrors | null {
  const { password, password_confirmation } = group.value;
  return password && password_confirmation && password !== password_confirmation ? { mismatch: true } : null;
}

/** usuario logueado edita nombre, teléfono, foto y contraseña. */
@Component({
  selector: 'app-account-dialog',
  imports: [ReactiveFormsModule, MatDialogModule, ModalComponent],
  templateUrl: './account-dialog.component.html',
})
export class AccountDialogComponent implements OnDestroy {
  private readonly fb = inject(FormBuilder);
  private readonly alert = inject(AlertService);
  readonly auth = inject(AuthService);

  readonly savingData = signal(false);
  readonly savingPassword = signal(false);
  readonly preview = signal<string | null>(this.auth.user()?.photo_url ?? null);
  readonly fileName = signal<string | null>(null);
  /** La foto no es un control del formulario: su error 422 se guarda aparte. */
  readonly photoError = signal<string | null>(null);
  private photo: File | null = null;
  private objectUrl: string | null = null;

  readonly dataForm = this.fb.nonNullable.group({
    name: [this.auth.user()?.name ?? '', [Validators.required, Validators.maxLength(150)]],
    phone: [this.auth.user()?.phone ?? '', Validators.pattern(/^\+[1-9]\d{7,14}$/)],
  });

  readonly passwordForm = this.fb.nonNullable.group(
    {
      current_password: ['', Validators.required],
      password: ['', [Validators.required, Validators.minLength(8), Validators.pattern(/^(?=.*[A-Za-z])(?=.*\d).+$/)]],
      password_confirmation: ['', Validators.required],
    },
    { validators: passwordsMatch },
  );

  onPhoto(event: Event): void {
    const file = (event.target as HTMLInputElement).files?.[0] ?? null;
    this.photo = file;
    this.fileName.set(file?.name ?? null);
    this.photoError.set(null);

    if (this.objectUrl) URL.revokeObjectURL(this.objectUrl);
    this.objectUrl = file ? URL.createObjectURL(file) : null;
    this.preview.set(this.objectUrl ?? this.auth.user()?.photo_url ?? null);
  }

  /** Guarda nombre y teléfono; si eligió foto, la sube después (en orden, para no pisar la respuesta). */
  saveData(): void {
    if (this.dataForm.invalid) {
      this.dataForm.markAllAsTouched();
      return;
    }

    this.savingData.set(true);
    const photo = this.photo;

    this.auth
      .updateAccount(this.dataForm.getRawValue())
      .pipe(switchMap((user) => (photo ? this.auth.updatePhoto(photo) : of(user))))
      .subscribe({
        next: () => {
          this.photo = null;
          this.fileName.set(null);
          this.savingData.set(false);
          this.dataForm.markAsPristine();
          this.alert.showAlert({ title: 'Datos actualizados' });
        },
        error: (err: HttpErrorResponse) => {
          applyServerErrors(this.dataForm, err);
          this.photoError.set(err.status === 422 ? (err.error?.errors?.photo?.[0] ?? null) : null);
          this.savingData.set(false);
        },
      });
  }

  changePassword(): void {
    if (this.passwordForm.invalid) {
      this.passwordForm.markAllAsTouched();
      return;
    }

    this.savingPassword.set(true);
    this.auth.changePassword(this.passwordForm.getRawValue()).subscribe({
      next: () => {
        this.savingPassword.set(false);
        this.passwordForm.reset();
        this.alert.showAlert({
          title: 'Contraseña actualizada',
          text: 'Se cerraron tus sesiones en otros dispositivos.',
        });
      },
      error: (err: HttpErrorResponse) => {
        applyServerErrors(this.passwordForm, err);
        this.savingPassword.set(false);
      },
    });
  }

  ngOnDestroy(): void {
    if (this.objectUrl) URL.revokeObjectURL(this.objectUrl);
  }
}
