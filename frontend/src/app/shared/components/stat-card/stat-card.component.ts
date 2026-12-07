import { Component, booleanAttribute, input } from '@angular/core';
import { SkeletonComponent } from '../skeleton/skeleton.component';

/** Tarjeta de resumen de los listados. */
@Component({
  selector: 'app-stat-card',
  imports: [SkeletonComponent],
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
  /** Muestra un skeleton en lugar del valor. */
  readonly loading = input(false);
}
