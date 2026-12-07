import { CurrencyPipe } from '@angular/common';
import { Component, computed, inject, signal } from '@angular/core';
import { MatDialog } from '@angular/material/dialog';
import { finalize, firstValueFrom } from 'rxjs';
import { AlertService } from '../../../shared/services/alert.service';
import { saveBlob } from '../../../shared/utils/download';
import { matchesSearch } from '../../../shared/utils/search';
import { ProductDetailComponent } from '../product-detail/product-detail.component';
import { ProductFormComponent } from '../product-form/product-form.component';
import { Product } from '../product.model';
import { ProductsService } from '../products.service';
import { StatCardComponent } from '../../../shared/components/stat-card/stat-card.component';
import { TableSkeletonComponent } from '../../../shared/components/table-skeleton/table-skeleton.component';
import { PagerComponent } from '../../../shared/components/pager/pager.component';
import { paginate } from '../../../shared/utils/paginate';
import { TableSort, dateValue } from '../../../shared/utils/sort';

type SortKey = 'code' | 'name' | 'price' | 'created_at';

@Component({
  selector: 'app-products-list',
  imports: [CurrencyPipe, StatCardComponent, TableSkeletonComponent, PagerComponent],
  templateUrl: './products-list.component.html',
  host: { class: 'page' },
  providers: [CurrencyPipe],
})
export class ProductsListComponent {
  private readonly service = inject(ProductsService);
  private readonly currency = inject(CurrencyPipe);
  private readonly dialog = inject(MatDialog);
  private readonly alert = inject(AlertService);

  readonly products = signal<Product[]>([]);
  readonly loading = signal(true);
  readonly page = signal(1);
  readonly downloading = signal<'pdf' | 'excel' | null>(null);
  readonly search = signal('');

  readonly sort = new TableSort<Product, SortKey>({
    code: (p) => p.code,
    name: (p) => p.name,
    price: (p) => p.price,
    created_at: (p) => dateValue(p.created_at),
  });

  /** Filtra en el navegador por nombre, código o marca. */
  readonly filtered = computed(() =>
    this.products().filter((p) => matchesSearch(this.search(), p.name, p.code, p.brand)),
  );

  /** Lista filtrada y ordenada (antes de paginar). */
  readonly sorted = computed(() => this.sort.apply(this.filtered()));

  /** Solo la página actual. */
  readonly paged = computed(() => paginate(this.sorted(), this.page()));

  constructor() {
    this.load();
  }

  load(): void {
    this.loading.set(true);
    this.service.list().subscribe({
      next: (data) => {
        this.products.set(data);
        this.loading.set(false);
      },
      error: () => this.loading.set(false),
    });
  }

  /** Al buscar se regresa a la primera página. */
  onSearch(term: string): void {
    this.search.set(term);
    this.page.set(1);
  }

  /** Al ordenar se regresa a la primera página. */
  sortBy(key: SortKey): void {
    this.sort.toggle(key);
    this.page.set(1);
  }

  openForm(product?: Product): void {
    this.dialog
      .open(ProductFormComponent, { data: product ?? null })
      .afterClosed()
      .subscribe((saved) => {
        if (saved) {
          this.alert.showAlert({ title: product ? 'Producto actualizado' : 'Producto creado' });
          this.load();
        }
      });
  }

  openDetail(product: Product): void {
    this.dialog.open(ProductDetailComponent, { data: product });
  }

  remove(product: Product): void {
    this.alert.showAlert({
      icon: 'delete',
      theme: 'red',
      title: 'Eliminar producto',
      textButton: 'Eliminar producto',
      textButton2: 'Cancelar',
      detail: {
        eyebrow: 'Productos',
        subtitle: 'Confirma que deseas eliminar este registro del catálogo.',
        code: product.code,
        name: product.name,
        meta: this.currency.transform(product.price, 'MXN', 'symbol-narrow') ?? undefined,
        warningTitle: 'Esta acción no se puede deshacer.',
        warningText: 'El producto dejará de aparecer en el catálogo. Su historial de movimientos se conservará en la bitácora.',
      },
      onConfirm: async () => {
        await firstValueFrom(this.service.delete(product.id));
        this.alert.showAlert({ title: 'Producto eliminado' });
        this.load();
      },
    });
  }

  download(format: 'pdf' | 'excel'): void {
    this.downloading.set(format);
    this.service
      .export(format)
      .pipe(finalize(() => this.downloading.set(null)))
      .subscribe((res) => saveBlob(res, format === 'pdf' ? 'productos.pdf' : 'productos.xlsx'));
  }
}
