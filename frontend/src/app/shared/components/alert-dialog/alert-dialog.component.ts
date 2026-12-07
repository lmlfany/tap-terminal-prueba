import { Component, inject, signal } from '@angular/core';
import { MAT_DIALOG_DATA, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatIconModule } from '@angular/material/icon';
import { ModalComponent } from '../modal/modal.component';
import { AlertData } from './alert.model';

/** Modal genérico de aviso o confirmación. Se abre con AlertService. */
@Component({
  selector: 'app-alert-dialog',
  imports: [MatDialogModule, MatIconModule, ModalComponent],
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
      // El error HTTP ya lo muestra el interceptor con su propio modal.
    } finally {
      this.busy.set(false);
    }
  }
}
