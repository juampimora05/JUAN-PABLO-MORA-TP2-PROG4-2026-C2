import { Routes } from '@angular/router';
import { authGuard } from './guards/auth.guard';
import { adminGuard } from './guards/admin.guard';

export const routes: Routes = [
  {
    path: '',
    redirectTo: 'cargando',
    pathMatch: 'full'
  },
  {
    path: 'cargando',
    loadComponent: () =>
      import('./pages/cargando/cargando').then(m => m.Cargando)
  },
  {
    path: 'login',
    loadComponent: () =>
      import('./pages/login/login')
        .then(m => m.Login)
  },
  {
    path: 'registro',
    loadComponent: () =>
      import('./pages/registro/registro')
        .then(m => m.Registro)
  },
  {
    path: 'publicaciones',
    canActivate: [authGuard],
    loadComponent: () =>
      import('./pages/publicaciones/publicaciones')
        .then(m => m.Publicaciones)
  },
  {
    path: 'publicacion/:id',
    canActivate: [authGuard],
    loadComponent: () =>
      import('./pages/publicacion/publicacion')
        .then(m => m.PublicacionDetalle)
  },
  {
    path: 'mi-perfil',
    canActivate: [authGuard],
    loadComponent: () =>
      import('./pages/mi-perfil/mi-perfil')
        .then(m => m.MiPerfil)
  },
  {
    path: 'perfil/:id',
    canActivate: [authGuard],
    loadComponent: () =>
      import('./pages/perfil-usuario/perfil-usuario')
        .then(m => m.PerfilUsuario)
  },
  {
    path: 'guardados',
    canActivate: [authGuard],
    loadComponent: () =>
      import('./pages/guardados/guardados')
        .then(m => m.Guardados)
  },
  {
    path: 'compartidos',
    canActivate: [authGuard],
    loadComponent: () =>
      import('./pages/compartidos/compartidos')
        .then(m => m.Compartidos)
  },
  {
    path: 'dashboard/usuarios',
    canActivate: [authGuard, adminGuard],
    loadComponent: () =>
      import('./pages/dashboard-usuarios/dashboard-usuarios')
        .then(m => m.DashboardUsuarios)
  },
  {
    path: 'dashboard/estadisticas',
    canActivate: [authGuard, adminGuard],
    loadComponent: () =>
      import('./pages/dashboard-estadisticas/dashboard-estadisticas')
        .then(m => m.DashboardEstadisticas)
  },
  {
    path: '**',
    redirectTo: 'cargando'
  }
];
