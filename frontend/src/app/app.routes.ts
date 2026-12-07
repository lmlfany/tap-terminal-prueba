import { Routes } from '@angular/router';
import { authGuard } from './core/guards/auth.guard';
import { sectionGuard } from './core/guards/section.guard';

export const routes: Routes = [
  {
    path: 'login',
    loadComponent: () => import('./features/auth/login/login.component').then((m) => m.LoginComponent),
  },
  {
    path: 'recuperar',
    loadComponent: () =>
      import('./features/auth/forgot-password/forgot-password.component').then((m) => m.ForgotPasswordComponent),
  },
  {
    path: '',
    loadComponent: () => import('./layout/shell/shell.component').then((m) => m.ShellComponent),
    canActivate: [authGuard],
    children: [
      {
        path: '',
        loadComponent: () => import('./features/home/home.component').then((m) => m.HomeComponent),
      },
      {
        path: 'productos',
        canActivate: [sectionGuard],
        data: { section: 'productos' },
        loadComponent: () =>
          import('./features/products/products-list/products-list.component').then((m) => m.ProductsListComponent),
      },
      {
        path: 'perfiles',
        canActivate: [sectionGuard],
        data: { section: 'perfiles' },
        loadComponent: () =>
          import('./features/profiles/profiles-list/profiles-list.component').then((m) => m.ProfilesListComponent),
      },
      {
        path: 'usuarios',
        canActivate: [sectionGuard],
        data: { section: 'usuarios' },
        loadComponent: () =>
          import('./features/users/users-list/users-list.component').then((m) => m.UsersListComponent),
      },
      {
        path: 'bitacora',
        canActivate: [sectionGuard],
        data: { section: 'bitacora' },
        loadComponent: () =>
          import('./features/audit-log/audit-list/audit-list.component').then((m) => m.AuditListComponent),
      },
    ],
  },
  { path: '**', redirectTo: '' },
];
