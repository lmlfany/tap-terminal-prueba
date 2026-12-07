import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { Router } from '@angular/router';
import { catchError, throwError } from 'rxjs';
import { AlertService } from '../../shared/services/alert.service';
import { AuthService } from '../services/auth.service';

/**
 * Manejo global de errores:
 * 401 → cierra sesión y manda al login; 403 y 5xx → modal de aviso.
 * Los 422 se dejan pasar para mostrarlos en cada formulario.
 */
export const errorInterceptor: HttpInterceptorFn = (req, next) => {
  const auth = inject(AuthService);
  const router = inject(Router);
  const alert = inject(AlertService);

  return next(req).pipe(
    catchError((error: HttpErrorResponse) => {
      const isLogin = req.url.endsWith('/auth/login');

      if (error.status === 401 && !isLogin) {
        auth.clearSession();
        router.navigate(['/login']);
      } else if (error.status === 403) {
        alert.showAlert({
          icon: 'warning',
          theme: 'yellow',
          title: 'Sin permiso',
          text: error.error?.message ?? 'No tienes permiso para realizar esta acción.',
        });
      } else if (error.status >= 500 || error.status === 0) {
        alert.showAlert({
          icon: 'error',
          theme: 'red',
          title: 'Ocurrió un error',
          text: error.status === 0
            ? 'No se pudo conectar con el servidor.'
            : (error.error?.message ?? 'Ocurrió un error en el servidor. Intenta de nuevo.'),
        });
      }

      return throwError(() => error);
    }),
  );
};
