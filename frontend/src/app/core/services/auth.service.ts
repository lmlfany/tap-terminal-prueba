import { HttpClient } from '@angular/common/http';
import { Injectable, computed, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { Observable, catchError, map, of, tap } from 'rxjs';
import { environment } from '../../../environments/environment';
import { ApiResponse } from '../models/api.model';
import { AccountPayload, ChangePasswordPayload, LoginResponse, MeResponse, User } from '../models/auth.model';

/**
 * Maneja la sesión: token, usuario y secciones permitidas.
 * Usa signals para que el menú y los guards reaccionen a los cambios.
 */
@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly http = inject(HttpClient);
  private readonly router = inject(Router);
  private readonly api = environment.apiUrl;
  private readonly tokenKey = 'tap_token';

  readonly user = signal<User | null>(null);
  readonly sections = signal<string[]>([]);
  readonly isLoggedIn = computed(() => this.user() !== null);

  get token(): string | null {
    try {
      return localStorage.getItem(this.tokenKey);
    } catch {
      return null;
    }
  }

  login(email: string, password: string): Observable<LoginResponse> {
    return this.http
      .post<LoginResponse>(`${this.api}/auth/login`, { email, password })
      .pipe(tap((res) => this.setSession(res.token, res.user, res.sections)));
  }

  /** Recupera la sesión al recargar la página usando el token guardado. */
  loadSession(): Observable<boolean> {
    if (this.user()) return of(true);
    if (!this.token) return of(false);

    return this.http.get<MeResponse>(`${this.api}/auth/me`).pipe(
      tap((res) => {
        this.user.set(res.user);
        this.sections.set(res.sections);
      }),
      map(() => true),
      catchError(() => {
        this.clearSession();
        return of(false);
      }),
    );
  }

  logout(): void {
    this.http.post(`${this.api}/auth/logout`, {}).subscribe({ error: () => {} });
    this.clearSession();
    this.router.navigate(['/login']);
  }

  hasSection(key: string): boolean {
    return this.sections().includes(key);
  }

  clearSession(): void {
    try {
      localStorage.removeItem(this.tokenKey);
    } catch {}
    this.user.set(null);
    this.sections.set([]);
  }

  /** Ajusta la ruta a la que definiste en routes/api.php. */
  forgotPassword(email: string) {
    return this.http.post<{ message: string }>(`${this.api}/auth/forgot-password`, { email });
  }

  /** Mi cuenta: nombre y teléfono. Refresca el usuario de la sesión. */
  updateAccount(payload: AccountPayload): Observable<User> {
    return this.http.put<ApiResponse<User>>(`${this.api}/auth/me`, payload).pipe(
      map((res) => res.data),
      tap((user) => this.user.set(user)),
    );
  }

  /** Mi cuenta: foto de perfil (form-data). */
  updatePhoto(photo: File): Observable<User> {
    const body = new FormData();
    body.append('photo', photo);
    return this.http.post<ApiResponse<User>>(`${this.api}/auth/me/photo`, body).pipe(
      map((res) => res.data),
      tap((user) => this.user.set(user)),
    );
  }

  /** Mi cuenta: cambia la contraseña; el backend cierra las demás sesiones. */
  changePassword(payload: ChangePasswordPayload) {
    return this.http.put<{ message: string }>(`${this.api}/auth/me/password`, payload);
  }

  private setSession(token: string, user: User, sections: string[]): void {
    try {
      localStorage.setItem(this.tokenKey, token);
    } catch {}
    this.user.set(user);
    this.sections.set(sections);
  }
}
