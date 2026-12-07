import { Component, effect, inject, input } from '@angular/core';
import { MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatIconModule } from '@angular/material/icon';

export type ModalSize = 'sm' | 'md' | 'lg' | 'xl' | 'xxl';

/** Ancho de cada tamaño; el alto se ajusta al contenido (con scroll en el cuerpo). */
const SIZES: Record<ModalSize, string> = {
  sm: '380px',
  md: '480px',
  lg: '560px',
  xl: '720px',
  xxl: '900px',
};

/**
 * Estructura común de los modales: encabezado, cuerpo con scroll y área de acciones.
 * Se usa dentro de un componente abierto con MatDialog.
 *
 * <app-modal size="lg" eyebrow="Productos" title="Nuevo producto" subtitle="...">
 *   ...cuerpo...
 *   <ng-container modal-actions>...botones...</ng-container>
 * </app-modal>
 */
@Component({
  selector: 'app-modal',
  imports: [MatDialogModule, MatIconModule],
  templateUrl: './modal.component.html',
  styleUrl: './modal.component.scss',
})
export class ModalComponent {
  private readonly dialogRef = inject(MatDialogRef, { optional: true });

  readonly size = input<ModalSize>('lg');
  readonly title = input.required<string>();
  /** Texto pequeño sobre el título, ej. el módulo. */
  readonly eyebrow = input('');
  readonly subtitle = input('');
  readonly hideClose = input(false);
  /** Línea divisoria sobre las acciones. */
  readonly footerLine = input(true);
  /** Bloquea el botón de cerrar (ej. mientras se procesa una acción). */
  readonly closeDisabled = input(false);

  constructor() {
    effect(() => this.dialogRef?.updateSize(SIZES[this.size()]));
  }
}
