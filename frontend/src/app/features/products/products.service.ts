import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { map } from 'rxjs';
import { environment } from '../../../environments/environment';
import { ApiResponse } from '../../core/models/api.model';
import { Product, ProductPayload } from './product.model';

/** Llamadas a la API de productos. */
@Injectable({ providedIn: 'root' })
export class ProductsService {
  private readonly http = inject(HttpClient);
  private readonly url = `${environment.apiUrl}/products`;

  list() {
    return this.http.get<ApiResponse<Product[]>>(this.url).pipe(map((r) => r.data));
  }

  create(payload: ProductPayload) {
    return this.http.post<ApiResponse<Product>>(this.url, payload).pipe(map((r) => r.data));
  }

  update(id: string, payload: ProductPayload) {
    return this.http.patch<ApiResponse<Product>>(`${this.url}/${id}`, payload).pipe(map((r) => r.data));
  }

  delete(id: string) {
    return this.http.delete<{ message: string }>(`${this.url}/${id}`);
  }

  /** Ajusta la ruta a la que definiste en routes/api.php. */
  export(format: 'pdf' | 'excel') {
    return this.http.get(`${this.url}/export/${format}`, { responseType: 'blob', observe: 'response' });
  }
}
