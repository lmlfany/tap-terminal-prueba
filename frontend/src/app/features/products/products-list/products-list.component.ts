import { CurrencyPipe } from '@angular/common';
import { Component, inject, signal } from '@angular/core';
import { MatDialog } from '@angular/material/dialog';
import { firstValueFrom } from 'rxjs';
import { AlertService } from '../../../shared/services/alert.service';
import { saveBlob } from '../../../shared/utils/download';
import { ProductDetailComponent } from '../product-detail/product-detail.component';
import { ProductFormComponent } from '../product-form/product-form.component';
import { Product } from '../product.model';
import { ProductsService } from '../products.service';

@Component({
  selector: 'app-products-list',
  imports: [CurrencyPipe],
  templateUrl: './products-list.component.html',
})
export class ProductsListComponent {
  private readonly service = inject(ProductsService);
  private readonly dialog = inject(MatDialog);
  private readonly alert = inject(AlertService);

  readonly products = signal<Product[]>([]);
  readonly loading = signal(true);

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

  openForm(product?: Product): void {
    this.dialog
      .open(ProductFormComponent, { data: product ?? null, width: '480px' })
      .afterClosed()
      .subscribe((saved) => {
        if (saved) {
          this.alert.showAlert({ title: product ? 'Producto actualizado' : 'Producto creado' });
          this.load();
        }
      });
  }

  openDetail(product: Product): void {
    this.dialog.open(ProductDetailComponent, { data: product, width: '420px' });
  }

  remove(product: Product): void {
    this.alert.showAlert({
      icon: 'delete',
      theme: 'red',
      title: 'Eliminar producto',
      text: `¿Seguro que quieres eliminar "${product.name}"?`,
      textButton: 'Eliminar',
      textButton2: 'Cancelar',
      onConfirm: async () => {
        await firstValueFrom(this.service.delete(product.id));
        this.alert.showAlert({ title: 'Producto eliminado' });
        this.load();
      },
    });
  }

  download(format: 'pdf' | 'excel'): void {
    this.service.export(format).subscribe((res) =>
      saveBlob(res, format === 'pdf' ? 'productos.pdf' : 'productos.xlsx'),
    );
  }
}
