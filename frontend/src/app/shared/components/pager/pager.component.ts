import { Component, computed, effect, input, model } from '@angular/core';
import { PAGE_SIZE } from '../../utils/paginate';

/** Pie de los listados:  1–8 de 20 y botones de página. */
@Component({
  selector: 'app-pager',
  templateUrl: './pager.component.html',
  styleUrl: './pager.component.scss',
})
export class PagerComponent {
  /** Página actual (empieza en 1); se enlaza con [(page)]. */
  readonly page = model(1);
  readonly total = input.required<number>();
  readonly pageSize = input(PAGE_SIZE);
  /** Nombre de los registros en el pie, ej. productos. */
  readonly label = input('registros');

  readonly lastPage = computed(() => Math.max(1, Math.ceil(this.total() / this.pageSize())));
  readonly from = computed(() => (this.total() === 0 ? 0 : (this.page() - 1) * this.pageSize() + 1));
  readonly to = computed(() => Math.min(this.page() * this.pageSize(), this.total()));

  /** Hasta 5 números de página alrededor de la actual. */
  readonly pages = computed(() => {
    const last = this.lastPage();
    const start = Math.max(1, Math.min(this.page() - 2, last - 4));
    const end = Math.min(last, start + 4);
    return Array.from({ length: end - start + 1 }, (_, i) => start + i);
  });

  constructor() {
    // Si se eliminan registros y la página actual ya no existe, regresa a la última
    effect(() => {
      if (this.page() > this.lastPage()) this.page.set(this.lastPage());
    });
  }

  go(page: number): void {
    this.page.set(Math.min(Math.max(1, page), this.lastPage()));
  }
}
