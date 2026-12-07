import { HttpErrorResponse } from '@angular/common/http';
import { Component, OnDestroy, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MAT_DIALOG_DATA, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatSelectModule } from '@angular/material/select';
import { finalize } from 'rxjs';
import { ModalComponent } from '../../../shared/components/modal/modal.component';
import { SkeletonComponent } from '../../../shared/components/skeleton/skeleton.component';
import { applyServerErrors } from '../../../shared/utils/form-errors';
import { Profile } from '../../profiles/profile.model';
import { ProfilesService } from '../../profiles/profiles.service';
import { UsersService } from '../users.service';

@Component({
  selector: 'app-user-form',
  imports: [ReactiveFormsModule, MatDialogModule, MatSelectModule, ModalComponent, SkeletonComponent],
  templateUrl: './user-form.component.html',
})
export class UserFormComponent implements OnDestroy {
  private readonly fb = inject(FormBuilder);
  private readonly service = inject(UsersService);
  private readonly profilesService = inject(ProfilesService);
  private readonly dialogRef = inject(MatDialogRef<UserFormComponent>);
  readonly userId = inject<string | null>(MAT_DIALOG_DATA);

  readonly saving = signal(false);
  readonly profiles = signal<Profile[]>([]);
  readonly preview = signal<string | null>(null);
  readonly code = signal<string | null>(null);
  readonly createdAt = signal<string | null>(null);
  readonly fileName = signal<string | null>(null);
  readonly loadingUser = signal(!!this.userId);
  readonly placeholders = [0, 1, 2, 3, 4];
  private objectUrl: string | null = null;

  readonly form = this.fb.nonNullable.group({
    name: ['', [Validators.required, Validators.maxLength(150)]],
    email: ['', [Validators.required, Validators.email]],
    phone: ['', Validators.pattern(/^\+[1-9]\d{7,14}$/)],
    profile_ids: [[] as string[]],
    photo: [null as File | null, this.userId ? [] : [Validators.required]],
  });

  constructor() {
    this.profilesService.list().subscribe((data) => this.profiles.set(data));

    if (this.userId) {
      this.service.get(this.userId).pipe(finalize(() => this.loadingUser.set(false))).subscribe((user) => {
        this.code.set(user.code);
        this.createdAt.set(user.created_at);
        this.preview.set(user.photo_url);
        this.form.patchValue({
          name: user.name,
          email: user.email,
          phone: user.phone ?? '',
          profile_ids: user.profiles?.map((p) => p.id) ?? [],
        });
      });
    }
  }

  onPhoto(event: Event): void {
    const file = (event.target as HTMLInputElement).files?.[0] ?? null;
    this.form.controls.photo.setValue(file);
    this.form.controls.photo.markAsTouched();
    this.fileName.set(file?.name ?? null);

    if (this.objectUrl) URL.revokeObjectURL(this.objectUrl);
    this.objectUrl = file ? URL.createObjectURL(file) : null;
    if (this.objectUrl) this.preview.set(this.objectUrl);
  }

  submit(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    this.saving.set(true);
    const payload = this.form.getRawValue();
    const request = this.userId
      ? this.service.update(this.userId, payload)
      : this.service.create(payload);

    request.subscribe({
      next: () => this.dialogRef.close(true),
      error: (err: HttpErrorResponse) => {
        applyServerErrors(this.form, err);
        this.saving.set(false);
      },
    });
  }

  ngOnDestroy(): void {
    if (this.objectUrl) URL.revokeObjectURL(this.objectUrl);
  }
}
