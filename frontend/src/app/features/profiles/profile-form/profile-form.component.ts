import { HttpErrorResponse } from '@angular/common/http';
import { Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatCheckboxModule } from '@angular/material/checkbox';
import { MAT_DIALOG_DATA, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { applyServerErrors } from '../../../shared/utils/form-errors';
import { Profile, Section } from '../profile.model';
import { ProfilesService } from '../profiles.service';

@Component({
  selector: 'app-profile-form',
  imports: [ReactiveFormsModule, MatDialogModule, MatFormFieldModule, MatInputModule, MatCheckboxModule],
  templateUrl: './profile-form.component.html',
})
export class ProfileFormComponent {
  private readonly fb = inject(FormBuilder);
  private readonly service = inject(ProfilesService);
  private readonly dialogRef = inject(MatDialogRef<ProfileFormComponent>);
  readonly profile = inject<Profile | null>(MAT_DIALOG_DATA);

  readonly saving = signal(false);
  readonly availableSections = signal<Section[]>([]);

  readonly form = this.fb.nonNullable.group({
    name: [this.profile?.name ?? '', [Validators.required, Validators.maxLength(100)]],
    sections: [this.profile?.sections.map((s) => s.key) ?? [], Validators.required],
  });

  constructor() {
    this.service.sections().subscribe((data) => this.availableSections.set(data));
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
