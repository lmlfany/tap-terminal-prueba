import { Component } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';

/** Estructura de las pantallas públicas (login y recuperación): panel de marca y tarjeta del formulario. */
@Component({
  selector: 'app-auth-layout',
  imports: [MatIconModule],
  templateUrl: './auth-layout.component.html',
  styleUrl: './auth-layout.component.scss',
})
export class AuthLayoutComponent {
  /** Módulos del panel de marca (mismos íconos que el menú). */
  readonly modules = [
    { icon: 'inventory_2', label: 'Productos', text: 'Catálogo con precios y descargas en PDF y Excel.' },
    { icon: 'group', label: 'Usuarios', text: 'Cuentas con foto, teléfono y perfiles de acceso.' },
    { icon: 'verified_user', label: 'Perfiles', text: 'Cada perfil decide qué secciones se pueden ver.' },
    { icon: 'schedule', label: 'Bitácora', text: 'Cada cambio guarda el antes y el después.' },
  ];
}
