import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { map } from 'rxjs';
import { environment } from '../../../environments/environment';
import { ApiResponse } from '../../core/models/api.model';
import { Profile, ProfilePayload, Section } from './profile.model';

/** Llamadas a la API de perfiles y catálogo de secciones. */
@Injectable({ providedIn: 'root' })
export class ProfilesService {
  private readonly http = inject(HttpClient);
  private readonly url = `${environment.apiUrl}/profiles`;

  list() {
    return this.http.get<ApiResponse<Profile[]>>(this.url).pipe(map((r) => r.data));
  }

  sections() {
    return this.http.get<ApiResponse<Section[]>>(`${environment.apiUrl}/sections`).pipe(map((r) => r.data));
  }

  create(payload: ProfilePayload) {
    return this.http.post<ApiResponse<Profile>>(this.url, payload).pipe(map((r) => r.data));
  }

  update(id: string, payload: ProfilePayload) {
    return this.http.patch<ApiResponse<Profile>>(`${this.url}/${id}`, payload).pipe(map((r) => r.data));
  }

  delete(id: string) {
    return this.http.delete<{ message: string }>(`${this.url}/${id}`);
  }

  /** Ajusta la ruta a la que definiste en routes/api.php. */
  export(format: 'pdf' | 'excel') {
    return this.http.get(`${this.url}/export/${format}`, { responseType: 'blob', observe: 'response' });
  }
}
