import { Component, inject, signal } from '@angular/core';
import { MatDialog } from '@angular/material/dialog';
import { MatSnackBar } from '@angular/material/snack-bar';
import { AlertService } from '../../../shared/services/alert.service';
import { saveBlob } from '../../../shared/utils/download';
import { UserDetailComponent } from '../user-detail/user-detail.component';
import { UserFormComponent } from '../user-form/user-form.component';
import { UserItem } from '../user.model';
import { UsersService } from '../users.service';
import { firstValueFrom } from 'rxjs';
import { HttpErrorResponse } from '@angular/common/http';

@Component({
  selector: 'app-users-list',
  templateUrl: './users-list.component.html',
})
export class UsersListComponent {
  private readonly service = inject(UsersService);
  private readonly dialog = inject(MatDialog);
  private readonly snackBar = inject(MatSnackBar);
  private readonly alert = inject(AlertService);

  readonly users = signal<UserItem[]>([]);
  readonly loading = signal(true);

  constructor() {
    this.load();
  }

  load(): void {
    this.loading.set(true);
    this.service.list().subscribe({
      next: (data) => {
        this.users.set(data);
        this.loading.set(false);
      },
      error: () => this.loading.set(false),
    });
  }

  openForm(user?: UserItem): void {
    this.dialog
      .open(UserFormComponent, { data: user?.id ?? null, width: '520px' })
      .afterClosed()
      .subscribe((saved) => {
        if (saved) {
          const msg = user ? 'Usuario actualizado.' : 'Usuario creado. Se enviaron sus credenciales por correo.';
          this.snackBar.open(msg, 'Cerrar', { duration: 4000 });
          this.load();
        }
      });
  }

  openDetail(user: UserItem): void {
    this.dialog.open(UserDetailComponent, { data: user.id, width: '440px' });
  }

  remove(user: UserItem): void {
    this.alert.showAlert({
      icon: 'delete',
      theme: 'red',
      title: 'Eliminar usuario',
      text: `¿Eliminar a "${user.name}"?`,
      textButton: 'Eliminar',
      textButton2: 'Cancelar',
      onConfirm: async () => {
        try {
          await firstValueFrom(this.service.delete(user.id));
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
      saveBlob(res, format === 'pdf' ? 'usuarios.pdf' : 'usuarios.xlsx'),
    );
  }
}
