import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { AuthService } from '../services/auth';

export const authGuard: CanActivateFn = (_route, state) => {
  const authService = inject(AuthService);
  const router = inject(Router);

  // Primero comprobamos si hay un token con formato y vencimiento vigentes.
  if (!authService.estaAutenticado()) {
    return router.createUrlTree(['/login']);
  }

  // Si ya fue validado por el servidor en esta ejecución, permitimos navegar.
  if (authService.estaSesionValidadaPorServidor()) {
    return true;
  }

  // Si el usuario refrescó el navegador o abrió una URL directa, validamos
  // el JWT en NestJS antes de mostrar contenido privado.
  return router.createUrlTree(['/cargando'], {
    queryParams: { destino: state.url }
  });
};
