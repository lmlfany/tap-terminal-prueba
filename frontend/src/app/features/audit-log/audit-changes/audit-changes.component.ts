import { JsonPipe } from '@angular/common';
import { Component, computed, inject } from '@angular/core';
import { MAT_DIALOG_DATA, MatDialogModule } from '@angular/material/dialog';
import { AuditLog } from '../audit.model';

/** Muestra lado a lado los valores anteriores y actuales. */
@Component({
  selector: 'app-audit-changes',
  imports: [MatDialogModule, JsonPipe],
  template: `
    <h2 mat-dialog-title>{{ log.model }} · {{ log.model_code }}</h2>
    <mat-dialog-content>
      <table class="diff-table">
        <thead>
          <tr><th>Campo</th><th>Antes</th><th>Después</th></tr>
        </thead>
        <tbody>
          @for (row of rows(); track row.field) {
            <tr [class.changed]="row.changed">
              <td>{{ row.field }}</td>
              <td>{{ row.before | json }}</td>
              <td>{{ row.after | json }}</td>
            </tr>
          }
        </tbody>
      </table>
    </mat-dialog-content>
    <mat-dialog-actions align="end">
      <button class="btn btn-neutral" type="button" mat-dialog-close>Cerrar</button>
    </mat-dialog-actions>
  `,
})
export class AuditChangesComponent {
  readonly log = inject<AuditLog>(MAT_DIALOG_DATA);

  readonly rows = computed(() => {
    const hidden = ['_id', 'id', 'created_at', 'updated_at'];
    const keys = new Set([...Object.keys(this.log.before ?? {}), ...Object.keys(this.log.after ?? {})]);

    return [...keys]
      .filter((k) => !hidden.includes(k))
      .map((field) => ({
        field,
        before: this.log.before?.[field] ?? null,
        after: this.log.after?.[field] ?? null,
        changed: this.log.changed_fields.includes(field),
      }));
  });
}
