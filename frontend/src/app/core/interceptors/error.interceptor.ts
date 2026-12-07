import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { MatSnackBar } from '@angular/material/snack-bar';
import { Router } from '@angular/router';
import { catchError, throwError } from 'rxjs';
import { AuthService } from '../services/auth.service';

/**
 * Manejo global de errores:
 * 401 → cierra sesión y manda al login; 403 y 5xx → aviso.
 * Los 422 se dejan pasar para mostrarlos en cada formulario.
 */
export const errorInterceptor: HttpInterceptorFn = (req, next) => {
  const auth = inject(AuthService);
  const router = inject(Router);
  const snackBar = inject(MatSnackBar);

  return next(req).pipe(
    catchError((error: HttpErrorResponse) => {
      const isLogin = req.url.endsWith('/auth/login');

      if (error.status === 401 && !isLogin) {
        auth.clearSession();
        router.navigate(['/login']);
      } else if (error.status === 403) {
        snackBar.open(error.error?.message ?? 'No tienes permiso.', 'Cerrar', { duration: 4000 });
      } else if (error.status >= 500 || error.status === 0) {
        snackBar.open('Ocurrió un error en el servidor.', 'Cerrar', { duration: 4000 });
      }

      return throwError(() => error);
    }),
  );
};
