import { HttpErrorResponse } from '@angular/common/http';
import { Component, inject, signal } from '@angular/core';
import { MatDialog } from '@angular/material/dialog';
import { firstValueFrom } from 'rxjs';
import { AlertService } from '../../../shared/services/alert.service';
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
  private readonly alert = inject(AlertService);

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
          this.alert.showAlert({ title: profile ? 'Perfil actualizado' : 'Perfil creado' });
          this.load();
        }
      });
  }

  openDetail(profile: Profile): void {
    this.dialog.open(ProfileDetailComponent, { data: profile, width: '420px' });
  }

  remove(profile: Profile): void {
    this.alert.showAlert({
      icon: 'delete',
      theme: 'red',
      title: 'Eliminar perfil',
      text: `¿Seguro que quieres eliminar el perfil "${profile.name}"?`,
      textButton: 'Eliminar',
      textButton2: 'Cancelar',
      onConfirm: async () => {
        try {
          await firstValueFrom(this.service.delete(profile.id));
        } catch (err) {
          // 409: el perfil tiene usuarios asignados; 403/5xx ya los avisa el interceptor.
          if (err instanceof HttpErrorResponse && err.status === 409) {
            this.alert.showAlert({
              icon: 'warning',
              theme: 'yellow',
              title: 'No se puede eliminar',
              text: err.error?.message ?? 'El perfil tiene usuarios asignados.',
            });
          }
          return;
        }
        this.alert.showAlert({ title: 'Perfil eliminado' });
        this.load();
      },
    });
  }

  download(format: 'pdf' | 'excel'): void {
    this.service.export(format).subscribe((res) =>
      saveBlob(res, format === 'pdf' ? 'perfiles.pdf' : 'perfiles.xlsx'),
    );
  }
}
