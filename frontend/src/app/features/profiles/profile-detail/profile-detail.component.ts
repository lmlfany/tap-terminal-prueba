import { Component, inject } from '@angular/core';
import { MAT_DIALOG_DATA, MatDialogModule } from '@angular/material/dialog';
import { MatIconModule } from '@angular/material/icon';
import { ModalComponent } from '../../../shared/components/modal/modal.component';
import { Profile, SECTION_DESCRIPTIONS } from '../profile.model';

/** Modal de solo lectura con el perfil y sus secciones. */
@Component({
  selector: 'app-profile-detail',
  imports: [MatDialogModule, MatIconModule, ModalComponent],
  template: `
    <app-modal
      size="lg"
      eyebrow="Perfiles"
      title="Detalle de perfil"
      subtitle="Consulta las secciones relacionadas con este perfil."
    >
      <div class="modal-box modal-hero">
        <div>
          <span class="code">{{ profile.code }}</span>
          <h3>{{ profile.name }}</h3>
        </div>
      </div>

      <dl class="detail-fields">
        <div><dt>Fecha de creación</dt><dd>{{ profile.created_at }}</dd></div>
      </dl>

      <p class="section-label">Secciones relacionadas · {{ profile.sections.length }}</p>
      <div class="option-list">
        @for (s of profile.sections; track s.key) {
          <div class="option-card readonly">
            <mat-icon aria-hidden="true">check</mat-icon>
            <span>
              <strong>{{ s.name }}</strong>
              @if (descriptions[s.key]) {
                <small>{{ descriptions[s.key] }}</small>
              }
            </span>
          </div>
        } @empty {
          <p class="modal-text">Este perfil no tiene secciones asignadas.</p>
        }
      </div>

      <ng-container modal-actions>
        <button class="btn btn-primary" type="button" mat-dialog-close>Cerrar</button>
      </ng-container>
    </app-modal>
  `,
})
export class ProfileDetailComponent {
  readonly profile = inject<Profile>(MAT_DIALOG_DATA);
  readonly descriptions = SECTION_DESCRIPTIONS;
}
