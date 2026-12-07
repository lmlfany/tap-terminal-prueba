import { HttpErrorResponse } from '@angular/common/http';
import { Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MAT_DIALOG_DATA, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { finalize } from 'rxjs';
import { ModalComponent } from '../../../shared/components/modal/modal.component';
import { SkeletonComponent } from '../../../shared/components/skeleton/skeleton.component';
import { applyServerErrors } from '../../../shared/utils/form-errors';
import { Profile, SECTION_DESCRIPTIONS, Section } from '../profile.model';
import { ProfilesService } from '../profiles.service';

@Component({
  selector: 'app-profile-form',
  imports: [ReactiveFormsModule, MatDialogModule, ModalComponent, SkeletonComponent],
  templateUrl: './profile-form.component.html',
})
export class ProfileFormComponent {
  private readonly fb = inject(FormBuilder);
  private readonly service = inject(ProfilesService);
  private readonly dialogRef = inject(MatDialogRef<ProfileFormComponent>);
  readonly profile = inject<Profile | null>(MAT_DIALOG_DATA);

  readonly saving = signal(false);
  readonly availableSections = signal<Section[]>([]);
  readonly loadingSections = signal(true);
  readonly descriptions = SECTION_DESCRIPTIONS;
  readonly placeholders = [0, 1, 2, 3];

  readonly form = this.fb.nonNullable.group({
    name: [this.profile?.name ?? '', [Validators.required, Validators.maxLength(100)]],
    sections: [this.profile?.sections.map((s) => s.key) ?? [], Validators.required],
  });

  constructor() {
    this.service
      .sections()
      .pipe(finalize(() => this.loadingSections.set(false)))
      .subscribe((data) => this.availableSections.set(data));
  }

  isChecked(key: string): boolean {
    return this.form.controls.sections.value.includes(key);
  }

  toggle(key: string, checked: boolean): void {
    const current = this.form.controls.sections.value;
    const next = checked ? [...current, key] : current.filter((k) => k !== key);
    this.form.controls.sections.setValue(next);
    this.form.controls.sections.markAsTouched();
  }

  submit(): void {
    if (this.form.invalid || this.form.controls.sections.value.length === 0) {
      this.form.markAllAsTouched();
      return;
    }

    this.saving.set(true);
    const payload = this.form.getRawValue();
    const request = this.profile
      ? this.service.update(this.profile.id, payload)
      : this.service.create(payload);

    request.subscribe({
      next: () => this.dialogRef.close(true),
      error: (err: HttpErrorResponse) => {
        applyServerErrors(this.form, err);
        this.saving.set(false);
      },
    });
  }
}
