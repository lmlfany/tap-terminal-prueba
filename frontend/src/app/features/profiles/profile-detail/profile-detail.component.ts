import { Component, inject } from '@angular/core';
import { MAT_DIALOG_DATA, MatDialogModule } from '@angular/material/dialog';
import { Profile } from '../profile.model';

@Component({
  selector: 'app-profile-detail',
  imports: [MatDialogModule],
  template: `
    <h2 mat-dialog-title>{{ profile.name }}</h2>
    <mat-dialog-content>
      <dl class="detail-list">
        <div><dt>Código de perfil</dt><dd><span class="chip">{{ profile.code }}</span></dd></div>
        <div><dt>Fecha de creación</dt><dd>{{ profile.created_at }}</dd></div>
      </dl>
      <h3 style="font-size: 14px; margin: 20px 0 8px">Secciones relacionadas</h3>
      <div class="actions">
        @for (s of profile.sections; track s.key) {
          <span class="chip">{{ s.name }}</span>
        } @empty {
          <span>Sin secciones.</span>
        }
      </div>
    </mat-dialog-content>
    <mat-dialog-actions align="end">
      <button class="btn btn-neutral" type="button" mat-dialog-close>Cerrar</button>
    </mat-dialog-actions>
  `,
})
export class ProfileDetailComponent {
  readonly profile = inject<Profile>(MAT_DIALOG_DATA);
}
