import { HttpErrorResponse } from '@angular/common/http';
import { Component, inject, signal } from '@angular/core';
import { MatDialog } from '@angular/material/dialog';
import { MatSnackBar } from '@angular/material/snack-bar';
import { saveBlob } from '../../../shared/utils/download';
import { ProfileDetailComponent } from '../profile-detail/profile-detail.component';
import { ProfileFormComponent } from '../profile-form/profile-form.component';
import { Profile } from '../profile.model';
import { ProfilesService } from '../profiles.service';

@Component({
  selector: 'app-profiles-list',
  templateUrl: './profiles-list.component.html',
})
export class ProfilesListComponent {
  private readonly service = inject(ProfilesService);
  private readonly dialog = inject(MatDialog);
  private readonly snackBar = inject(MatSnackBar);

  readonly profiles = signal<Profile[]>([]);
  readonly loading = signal(true);

  constructor() {
    this.load();
  }

  load(): void {
    this.loading.set(true);
    this.service.list().subscribe({
      next: (data) => {
        this.profiles.set(data);
        this.loading.set(false);
      },
      error: () => this.loading.set(false),
    });
  }

  openForm(profile?: Profile): void {
    this.dialog
      .open(ProfileFormComponent, { data: profile ?? null, width: '480px' })
      .afterClosed()
      .subscribe((saved) => {
        if (saved) {
          this.snackBar.open(profile ? 'Perfil actualizado.' : 'Perfil creado.', 'Cerrar', { duration: 3000 });
          this.load();
        }
      });
  }

  openDetail(profile: Profile): void {
    this.dialog.open(ProfileDetailComponent, { data: profile, width: '420px' });
  }

  remove(profile: Profile): void {
    this.dialog

  }

  download(format: 'pdf' | 'excel'): void {
    this.service.export(format).subscribe((res) =>
      saveBlob(res, format === 'pdf' ? 'perfiles.pdf' : 'perfiles.xlsx'),
    );
  }
}
