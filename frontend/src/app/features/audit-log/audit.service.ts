import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { environment } from '../../../environments/environment';
import { AuditLog, Paginated } from './audit.model';

/** Consulta la bitácora de cambios (paginada). */
@Injectable({ providedIn: 'root' })
export class AuditService {
  private readonly http = inject(HttpClient);

  list(model = '', page = 1) {
    let params = new HttpParams().set('page', page);
    if (model) params = params.set('model', model);
    return this.http.get<Paginated<AuditLog>>(`${environment.apiUrl}/audit-logs`, { params });
  }
}
