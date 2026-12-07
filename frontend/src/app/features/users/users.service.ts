import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { map, of, switchMap } from 'rxjs';
import { environment } from '../../../environments/environment';
import { ApiResponse } from '../../core/models/api.model';
import { UserItem, UserPayload } from './user.model';

/** Llamadas a la API de usuarios. Usa FormData por la foto. */
@Injectable({ providedIn: 'root' })
export class UsersService {
  private readonly http = inject(HttpClient);
  private readonly url = `${environment.apiUrl}/users`;

  list() {
    return this.http.get<ApiResponse<UserItem[]>>(this.url).pipe(map((r) => r.data));
  }

  get(id: string) {
    return this.http.get<ApiResponse<UserItem>>(`${this.url}/${id}`).pipe(map((r) => r.data));
  }

  create(payload: UserPayload) {
    return this.http.post<ApiResponse<UserItem>>(this.url, this.toFormData(payload)).pipe(map((r) => r.data));
  }

  /** Edita los datos con PATCH y, si hay foto nueva, la sube aparte. */
  update(id: string, { photo, ...data }: UserPayload) {
    return this.http.patch<ApiResponse<UserItem>>(`${this.url}/${id}`, data).pipe(
      map((r) => r.data),
      switchMap((user) => (photo ? this.updatePhoto(id, photo) : of(user))),
    );
  }

  /** Cambia solo la foto (form-data). */
  updatePhoto(id: string, photo: File) {
    const body = new FormData();
    body.append('photo', photo);
    return this.http.post<ApiResponse<UserItem>>(`${this.url}/${id}/photo`, body).pipe(map((r) => r.data));
  }

  delete(id: string) {
    return this.http.delete<{ message: string }>(`${this.url}/${id}`);
  }

  /** Ajusta la ruta a la que definiste en routes/api.php. */
  export(format: 'pdf' | 'excel') {
    return this.http.get(`${this.url}/export/${format}`, { responseType: 'blob', observe: 'response' });
  }

  /** Arma el FormData del alta. */
  private toFormData(payload: UserPayload): FormData {
    const data = new FormData();
    data.append('name', payload.name);
    data.append('email', payload.email);
    if (payload.phone) data.append('phone', payload.phone);
    payload.profile_ids.forEach((id) => data.append('profile_ids[]', id));
    if (payload.photo) data.append('photo', payload.photo);
    return data;
  }
}
