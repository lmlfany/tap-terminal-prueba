import { CurrencyPipe } from '@angular/common';
import { Component, inject } from '@angular/core';
import { MAT_DIALOG_DATA, MatDialogModule } from '@angular/material/dialog';
import { ModalComponent } from '../../../shared/components/modal/modal.component';
import { Product } from '../product.model';

/** Modal de solo lectura con los datos de un producto. */
@Component({
  selector: 'app-product-detail',
  imports: [MatDialogModule, ModalComponent, CurrencyPipe],
  template: `
    <app-modal
      size="lg"
      eyebrow="Productos"
      title="Detalle de producto"
      subtitle="Consulta la información registrada de este producto."
    >
      <div class="modal-box modal-hero">
        <div>
          <span class="code">{{ product.code }}</span>
          <h3>{{ product.name }}</h3>
        </div>
      </div>

      <dl class="detail-fields">
        <div><dt>Marca</dt><dd>{{ product.brand }}</dd></div>
        <div><dt>Precio</dt><dd>{{ product.price | currency: 'MXN' : 'symbol-narrow' }}</dd></div>
        <div><dt>Fecha de creación</dt><dd>{{ product.created_at }}</dd></div>
      </dl>

      <p class="modal-note">Información de consulta. Para modificarla, utiliza la acción Editar del catálogo.</p>

      <ng-container modal-actions>
        <button class="btn btn-primary" type="button" mat-dialog-close>Cerrar</button>
      </ng-container>
    </app-modal>
  `,
})
export class ProductDetailComponent {
  readonly product = inject<Product>(MAT_DIALOG_DATA);
}
