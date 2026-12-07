import { HttpErrorResponse } from '@angular/common/http';
import { Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MAT_DIALOG_DATA, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { applyServerErrors } from '../../../shared/utils/form-errors';
import { Product } from '../product.model';
import { ProductsService } from '../products.service';

@Component({
  selector: 'app-product-form',
  imports: [ReactiveFormsModule, MatDialogModule, MatFormFieldModule, MatInputModule],
  templateUrl: './product-form.component.html',
})
export class ProductFormComponent {
  private readonly fb = inject(FormBuilder);
  private readonly service = inject(ProductsService);
  private readonly dialogRef = inject(MatDialogRef<ProductFormComponent>);
  readonly product = inject<Product | null>(MAT_DIALOG_DATA);

  readonly saving = signal(false);

  readonly form = this.fb.nonNullable.group({
    name: [this.product?.name ?? '', [Validators.required, Validators.maxLength(150)]],
    brand: [this.product?.brand ?? '', [Validators.required, Validators.maxLength(100)]],
    price: [this.product?.price ?? (null as unknown as number), [
      Validators.required,
      Validators.min(0),
      Validators.pattern(/^\d{1,3}(\.\d{1,2})?$/),
    ]],
  });

  submit(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    this.saving.set(true);
    const payload = this.form.getRawValue();
    const request = this.product
      ? this.service.update(this.product.id, payload)
      : this.service.create(payload);

    request.subscribe({
      next: () => this.dialogRef.close(true),
      error: (err: HttpErrorResponse) => {
        applyServerErrors(this.form, err);
        this.saving.set(false);
      },
    });
  }
}
