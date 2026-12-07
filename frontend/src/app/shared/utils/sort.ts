import { signal } from '@angular/core';

export type SortDirection = 'asc' | 'desc';

/** Cómo obtener el valor comparable de cada columna. */
export type SortValues<T, K extends string> = Record<K, (item: T) => string | number>;

const collator = new Intl.Collator('es', { numeric: true, sensitivity: 'base' });

/** Convierte DD/MM/YYYY HH:MM en timestamp para ordenar. */
export function dateValue(value: string): number {
  const [day, month, year, hour, minute] = value.split(/[/ :]/).map(Number);
  return new Date(year, month - 1, day, hour, minute).getTime();
}

/** Orden de un listado: columna activa y dirección asc, desc, sin orden */
export class TableSort<T, K extends string> {
  readonly key = signal<K | null>(null);
  readonly direction = signal<SortDirection>('asc');

  constructor(private readonly values: SortValues<T, K>) {}

  toggle(key: K): void {
    if (this.key() !== key) {
      this.key.set(key);
      this.direction.set('asc');
    } else if (this.direction() === 'asc') {
      this.direction.set('desc');
    } else {
      this.key.set(null);
    }
  }

  /** Copia ordenada sin columna activa conserva el orden de la API. */
  apply(items: T[]): T[] {
    const key = this.key();
    if (!key) return items;

    const value = this.values[key];
    const factor = this.direction() === 'asc' ? 1 : -1;
    return [...items].sort((a, b) => factor * compare(value(a), value(b)));
  }

  /** Valor de aria-sort del encabezado. */
  ariaSort(key: K): 'ascending' | 'descending' | 'none' {
    if (this.key() !== key) return 'none';
    return this.direction() === 'asc' ? 'ascending' : 'descending';
  }
}

function compare(a: string | number, b: string | number): number {
  return typeof a === 'number' && typeof b === 'number' ? a - b : collator.compare(String(a), String(b));
}
