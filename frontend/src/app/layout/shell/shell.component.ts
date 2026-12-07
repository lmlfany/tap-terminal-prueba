import { Component, computed, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { MatIconModule } from '@angular/material/icon';
import { ActivatedRouteSnapshot, NavigationEnd, Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { filter, map, startWith } from 'rxjs';
import { AuthService } from '../../core/services/auth.service';

interface MenuItem {
  section: string;
  label: string;
  path: string;
  icon: string;
}

/** Título y descripción de la página, tomados de `data` en app.routes.ts. */
interface PageInfo {
  heading?: string;
  subtitle?: string;
}

const MENU: MenuItem[] = [
  { section: 'productos', label: 'Productos', path: '/productos', icon: 'inventory_2' },
  { section: 'usuarios', label: 'Usuarios', path: '/usuarios', icon: 'group' },
  { section: 'perfiles', label: 'Perfiles', path: '/perfiles', icon: 'verified_user' },
  { section: 'bitacora', label: 'Bitácora', path: '/bitacora', icon: 'schedule' },
];

/** Estructura principal: menú filtrado por las secciones del usuario y encabezado de la página. */
@Component({
  selector: 'app-shell',
  imports: [RouterOutlet, RouterLink, RouterLinkActive, MatIconModule],
  templateUrl: './shell.component.html',
  styleUrl: './shell.component.scss',
})
export class ShellComponent {
  readonly auth = inject(AuthService);
  private readonly router = inject(Router);

  readonly menu = computed(() => MENU.filter((item) => this.auth.sections().includes(item.section)));

  /** Se recalcula en cada navegación. */
  readonly page = toSignal(
    this.router.events.pipe(
      filter((event) => event instanceof NavigationEnd),
      startWith(null),
      map(() => this.currentPage()),
    ),
    { initialValue: {} as PageInfo },
  );

  logout(): void {
    this.auth.logout();
  }

  /** Lee el `data` de la ruta hija más profunda (la página activa). */
  private currentPage(): PageInfo {
    let route: ActivatedRouteSnapshot = this.router.routerState.snapshot.root;
    while (route.firstChild) route = route.firstChild;
    return route.data as PageInfo;
  }
}
