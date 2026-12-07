import { HttpErrorResponse } from '@angular/common/http';
import { FormGroup } from '@angular/forms';

/** Pone los errores 422 de Laravel en cada control del formulario. */
export function applyServerErrors(form: FormGroup, error: HttpErrorResponse): boolean {
  if (error.status !== 422 || !error.error?.errors) return false;

  const errors = error.error.errors as Record<string, string[]>;
  for (const [field, messages] of Object.entries(errors)) {
    form.get(field)?.setErrors({ server: messages[0] });
  }
  form.markAllAsTouched();
  return true;
}
