import { Component, booleanAttribute, input } from '@angular/core';

/**
 * Tarjeta de resumen para el encabezado de los listados.
 *
 * <app-stat-card label="Productos registrados" [value]="total()" hint="Catálogo actualizado" highlight />
 */
@Component({
  selector: 'app-stat-card',
  templateUrl: './stat-card.component.html',
  styleUrl: './stat-card.component.scss',
  host: { '[class.highlight]': 'highlight()' },
})
export class StatCardComponent {
  readonly label = input.required<string>();
  readonly value = input.required<number | string>();
  /** Texto de apoyo a la derecha. */
  readonly hint = input('');
  /** Fondo amarillo suave (la tarjeta principal). */
  readonly highlight = input(false, { transform: booleanAttribute });
}
