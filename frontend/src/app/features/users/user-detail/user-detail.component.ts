import { Component, inject, signal } from '@angular/core';
import { MAT_DIALOG_DATA, MatDialogModule } from '@angular/material/dialog';
import { ModalComponent } from '../../../shared/components/modal/modal.component';
import { SkeletonComponent } from '../../../shared/components/skeleton/skeleton.component';
import { UserItem } from '../user.model';
import { UsersService } from '../users.service';

/** Modal de solo lectura: datos de contacto, foto y perfiles del usuario. */
@Component({
  selector: 'app-user-detail',
  imports: [MatDialogModule, ModalComponent, SkeletonComponent],
  template: `
    <app-modal
      size="lg"
      eyebrow="Usuarios"
      title="Detalle de usuario"
      subtitle="Información de contacto y perfiles relacionados."
    >
      @if (user(); as u) {
        <div class="modal-box modal-hero">
          @if (u.photo_url) {
            <img [src]="u.photo_url" [alt]="'Foto de ' + u.name" />
          }
          <div>
            <span class="code">{{ u.code }}</span>
            <h3>{{ u.name }}</h3>
          </div>
        </div>

        <dl class="detail-fields single">
          <div><dt>Usuario</dt><dd>{{ u.email }}</dd></div>
          <div><dt>Nombre</dt><dd>{{ u.name }}</dd></div>
          <div><dt>Número de teléfono</dt><dd>{{ u.phone ?? 'Sin teléfono' }}</dd></div>
          <div><dt>Fecha de creación</dt><dd>{{ u.created_at }}</dd></div>
        </dl>

        <p class="section-label">Perfiles relacionados</p>
        <div class="actions modal-text">
          @for (p of u.profiles ?? []; track p.id) {
            <span class="chip">{{ p.name }}</span>
          } @empty {
            <span>Sin perfiles asignados.</span>
          }
        </div>
      } @else {
        <div class="modal-box modal-hero">
          <app-skeleton width="72px" height="72px" radius="10px" />
          <span class="skeleton-lines">
            <app-skeleton width="70px" height="11px" />
            <app-skeleton width="55%" height="20px" />
          </span>
        </div>
        <div class="skeleton-lines">
          @for (i of placeholders; track i) {
            <app-skeleton width="90px" height="11px" />
            <app-skeleton width="50%" height="15px" />
          }
        </div>
      }

      <ng-container modal-actions>
        <button class="btn btn-primary" type="button" mat-dialog-close>Cerrar</button>
      </ng-container>
    </app-modal>
  `,
})
export class UserDetailComponent {
  private readonly service = inject(UsersService);
  readonly user = signal<UserItem | null>(null);
  readonly placeholders = [0, 1, 2, 3];

  constructor() {
    this.service.get(inject<string>(MAT_DIALOG_DATA)).subscribe((u) => this.user.set(u));
  }
}
