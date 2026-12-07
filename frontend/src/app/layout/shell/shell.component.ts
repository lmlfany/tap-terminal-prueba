import { Component, computed, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { MatDialog } from '@angular/material/dialog';
import { MatIconModule } from '@angular/material/icon';
import { ActivatedRouteSnapshot, NavigationEnd, Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { filter, map, startWith } from 'rxjs';
import { AuthService } from '../../core/services/auth.service';
import { AccountDialogComponent } from '../../features/account/account-dialog/account-dialog.component';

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
  private readonly dialog = inject(MatDialog);

  readonly menu = computed(() => MENU.filter((item) => this.auth.sections().includes(item.section)));

  /** Perfiles del usuario para la tarjeta del encabezado, ej. "Administrador". */
  readonly profileNames = computed(() => (this.auth.user()?.profiles ?? []).map((p) => p.name).join(' · '));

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

  /** Abre "Mi perfil"; al guardar, AuthService actualiza el usuario y este encabezado se refresca solo. */
  openAccount(): void {
    this.dialog.open(AccountDialogComponent);
  }

  /** Lee el `data` de la ruta hija más profunda (la página activa). */
  private currentPage(): PageInfo {
    let route: ActivatedRouteSnapshot = this.router.routerState.snapshot.root;
    while (route.firstChild) route = route.firstChild;
    return route.data as PageInfo;
  }
}
