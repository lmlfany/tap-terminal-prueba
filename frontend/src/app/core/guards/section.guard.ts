import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { map } from 'rxjs';
import { AuthService } from '../services/auth.service';

/** Solo deja pasar si los perfiles del usuario incluyen la sección de la ruta. */
export const sectionGuard: CanActivateFn = (route) => {
  const auth = inject(AuthService);
  const router = inject(Router);
  const section = route.data['section'] as string;

  return auth.loadSession().pipe(
    map((ok) => {
      if (!ok) return router.createUrlTree(['/login']);
      return auth.hasSection(section) || router.createUrlTree(['/']);
    }),
  );
};
