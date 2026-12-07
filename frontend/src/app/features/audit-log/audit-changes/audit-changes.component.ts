import { Component, computed, inject } from '@angular/core';
import { MAT_DIALOG_DATA, MatDialogModule } from '@angular/material/dialog';
import { ModalComponent } from '../../../shared/components/modal/modal.component';
import { AuditLog } from '../audit.model';

/** Nombres legibles de los campos guardados en la bitácora. */
const FIELD_LABELS: Record<string, string> = {
  code: 'Código',
  name: 'Nombre',
  brand: 'Marca',
  price: 'Precio',
  email: 'Correo',
  phone: 'Teléfono',
  photo_path: 'Foto de perfil',
  profile_ids: 'Perfiles',
  sections: 'Secciones',
};

const MODEL_LABELS: Record<string, string> = { Product: 'Productos', User: 'Usuarios', Profile: 'Perfiles' };
const ACTION_LABELS: Record<AuditLog['action'], string> = { created: 'Alta', updated: 'Actualización', deleted: 'Baja' };

/** Compara lado a lado la información anterior con la actual. */
@Component({
  selector: 'app-audit-changes',
  imports: [MatDialogModule, ModalComponent],
  template: `
    <app-modal
      size="xxl"
      eyebrow="Bitácora"
      title="Detalle del movimiento"
      subtitle="Compara la información anterior con el registro actual."
    >
      <div class="modal-box info-grid">
        <div><span>Fecha y hora</span><strong>{{ log.created_at }}</strong></div>
        <div><span>Usuario</span><strong>{{ log.user ?? 'Sistema' }}</strong></div>
        <div><span>Acción / Sección</span><strong>{{ action }} / {{ module }}</strong></div>
        <div><span>Registro afectado</span><strong>{{ log.model_code ?? '—' }}</strong></div>
      </div>

      <h3 class="compare-title">Comparación de información</h3>
      <p class="section-label">{{ summary() }}</p>

      <div class="compare">
        <section>
          <h4>Anterior</h4>
          @if (log.before) {
            <dl>
              @for (row of rows(); track row.field) {
                <div [class.changed]="row.changed"><dt>{{ row.label }}</dt><dd>{{ row.before }}</dd></div>
              }
            </dl>
          } @else {
            <p class="empty-side">Sin información previa: el registro se creó en este movimiento.</p>
          }
        </section>

        <section class="current">
          <h4>Actual</h4>
          @if (log.after) {
            <dl>
              @for (row of rows(); track row.field) {
                <div [class.changed]="row.changed"><dt>{{ row.label }}</dt><dd>{{ row.after }}</dd></div>
              }
            </dl>
          } @else {
            <p class="empty-side">El registro se eliminó en este movimiento.</p>
          }
        </section>
      </div>

      <p class="modal-note">
        La información anterior se conserva para dar seguimiento a los cambios. Este registro es de solo lectura.
      </p>

      <ng-container modal-actions>
        <button class="btn btn-primary" type="button" mat-dialog-close>Cerrar</button>
      </ng-container>
    </app-modal>
  `,
})
export class AuditChangesComponent {
  readonly log = inject<AuditLog>(MAT_DIALOG_DATA);
  readonly module = MODEL_LABELS[this.log.model] ?? this.log.model;
  readonly action = ACTION_LABELS[this.log.action];

  readonly rows = computed(() => {
    const hidden = ['_id', 'id', 'created_at', 'updated_at', 'password', 'remember_token'];
    const keys = new Set([...Object.keys(this.log.before ?? {}), ...Object.keys(this.log.after ?? {})]);

    return [...keys]
      .filter((k) => !hidden.includes(k))
      .map((field) => ({
        field,
        label: FIELD_LABELS[field] ?? field,
        before: this.display(this.log.before?.[field]),
        after: this.display(this.log.after?.[field]),
        changed: this.log.changed_fields.includes(field),
      }));
  });

  readonly summary = computed(() => {
    const changed = this.rows().filter((r) => r.changed).map((r) => r.label);
    if (changed.length === 0) return 'Sin campos modificados.';
    const noun = changed.length === 1 ? 'campo modificado' : 'campos modificados';
    return `${changed.length} ${noun}: ${changed.join(', ')}`;
  });

  /** Convierte cualquier valor guardado en texto legible. */
  private display(value: unknown): string {
    if (value === null || value === undefined || value === '') return '—';
    if (Array.isArray(value)) return value.join(', ') || '—';
    if (typeof value === 'object') return JSON.stringify(value);
    return String(value);
  }
}
