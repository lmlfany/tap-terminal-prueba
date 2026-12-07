import { CurrencyPipe } from '@angular/common';
import { Component, inject } from '@angular/core';
import { MAT_DIALOG_DATA, MatDialogModule } from '@angular/material/dialog';
import { Product } from '../product.model';

@Component({
  selector: 'app-product-detail',
  imports: [MatDialogModule, CurrencyPipe],
  template: `
    <h2 mat-dialog-title>{{ product.name }}</h2>
    <mat-dialog-content>
      <dl class="detail-list">
        <div><dt>Código</dt><dd><span class="chip">{{ product.code }}</span></dd></div>
        <div><dt>Marca</dt><dd>{{ product.brand }}</dd></div>
        <div><dt>Precio</dt><dd>{{ product.price | currency: 'MXN' : 'symbol-narrow' }}</dd></div>
        <div><dt>Fecha de creación</dt><dd>{{ product.created_at }}</dd></div>
      </dl>
    </mat-dialog-content>
    <mat-dialog-actions align="end">
      <button class="btn btn-neutral" type="button" mat-dialog-close>Cerrar</button>
    </mat-dialog-actions>
  `,
})
export class ProductDetailComponent {
  readonly product = inject<Product>(MAT_DIALOG_DATA);
}
