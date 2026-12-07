import { Component, inject, signal } from '@angular/core';
import { MAT_DIALOG_DATA, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatIconModule } from '@angular/material/icon';
import { AlertData } from './alert.model';

/** Modal genérico de aviso o confirmación. Se abre con AlertService. */
@Component({
  selector: 'app-alert-dialog',
  imports: [MatDialogModule, MatIconModule],
  templateUrl: './alert-dialog.component.html',
  styleUrl: './alert-dialog.component.scss',
})
export class AlertDialogComponent {
  private readonly dialogRef = inject(MatDialogRef<AlertDialogComponent>);
  readonly options = inject<AlertData>(MAT_DIALOG_DATA);

  readonly busy = signal(false);

  async confirm(): Promise<void> {
    this.busy.set(true);
    try {
      await this.options.onConfirm?.();
      if (!this.options.skipClose) this.dialogRef.close(true);
    } catch {
      // El interceptor ya avisa del error; el modal queda abierto para reintentar.
    } finally {
      this.busy.set(false);
    }
  }
}
