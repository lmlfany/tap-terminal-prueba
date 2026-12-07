import { Injectable, inject } from '@angular/core';
import { MatDialog, MatDialogRef } from '@angular/material/dialog';
import { AlertDialogComponent } from '../components/alert-dialog/alert-dialog.component';
import { AlertData, AlertOptions } from '../components/alert-dialog/alert.model';

/** Abre y cierra el modal de alertas; solo hay uno abierto a la vez. */
@Injectable({ providedIn: 'root' })
export class AlertService {
  private readonly dialog = inject(MatDialog);
  private current: MatDialogRef<AlertDialogComponent> | null = null;

  showAlert(options: AlertOptions): void {
    this.current?.close();

    const data: AlertData = { icon: 'check_circle', theme: 'green', textButton: 'Aceptar', ...options };
    const ref = this.dialog.open(AlertDialogComponent, {
      data,
      // Con `detail` el ancho lo pone <app-modal>; el aviso simple es angosto.
      width: options.detail ? undefined : '380px',
      role: 'alertdialog',
      autoFocus: 'dialog',
    });

    ref.afterClosed().subscribe(() => {
      if (this.current === ref) this.current = null;
    });
    this.current = ref;
  }

  hideAlert(): void {
    this.current?.close();
  }
}
