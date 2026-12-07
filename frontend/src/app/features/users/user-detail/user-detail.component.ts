import { Component, inject, signal } from '@angular/core';
import { MAT_DIALOG_DATA, MatDialogModule } from '@angular/material/dialog';
import { UserItem } from '../user.model';
import { UsersService } from '../users.service';

@Component({
  selector: 'app-user-detail',
  imports: [MatDialogModule],
  template: `
    @if (user(); as u) {
      <h2 mat-dialog-title>Detalle de usuario</h2>
      <mat-dialog-content>
        <div class="photo-field">
          @if (u.photo_url) {
            <img [src]="u.photo_url" [alt]="'Foto de ' + u.name" />
          }
          <div>
            <strong>{{ u.name }}</strong>
            <div><span class="chip">{{ u.code }}</span></div>
          </div>
        </div>
        <dl class="detail-list">
          <div><dt>Usuario</dt><dd>{{ u.email }}</dd></div>
          <div><dt>Teléfono</dt><dd>{{ u.phone ?? 'Sin teléfono' }}</dd></div>
        </dl>
        <h3 style="font-size: 14px; margin: 20px 0 8px">Perfiles relacionados</h3>
        <div class="actions">
          @for (p of u.profiles ?? []; track p.id) {
            <span class="chip">{{ p.name }}</span>
          } @empty {
            <span>Sin perfiles asignados.</span>
          }
        </div>
      </mat-dialog-content>
    } @else {
      <mat-dialog-content><p class="loading">Cargando…</p></mat-dialog-content>
    }
    <mat-dialog-actions align="end">
      <button class="btn btn-neutral" type="button" mat-dialog-close>Cerrar</button>
    </mat-dialog-actions>
  `,
})
export class UserDetailComponent {
  private readonly service = inject(UsersService);
  readonly user = signal<UserItem | null>(null);

  constructor() {
    this.service.get(inject<string>(MAT_DIALOG_DATA)).subscribe((u) => this.user.set(u));
  }
}
