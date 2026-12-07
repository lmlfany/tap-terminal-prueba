import { Component, computed, inject } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { AuthService } from '../../core/services/auth.service';

interface MenuItem {
  section: string;
  label: string;
  path: string;
  icon: string;
}

const MENU: MenuItem[] = [
  { section: 'productos', label: 'Productos', path: '/productos', icon: 'inventory_2' },
  { section: 'usuarios', label: 'Usuarios', path: '/usuarios', icon: 'group' },
  { section: 'perfiles', label: 'Perfiles', path: '/perfiles', icon: 'badge' },
  { section: 'bitacora', label: 'Bitácora', path: '/bitacora', icon: 'history' },
];

/** Estructura principal: menú filtrado por las secciones del usuario. */
@Component({
  selector: 'app-shell',
  imports: [RouterOutlet, RouterLink, RouterLinkActive, MatIconModule],
  templateUrl: './shell.component.html',
  styleUrl: './shell.component.scss',
})
export class ShellComponent {
  readonly auth = inject(AuthService);
  readonly menu = computed(() => MENU.filter((item) => this.auth.sections().includes(item.section)));

  logout(): void {
    this.auth.logout();
  }
}
