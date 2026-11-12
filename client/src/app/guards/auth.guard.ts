import { inject } from '@angular/core';
import {
  CanActivateFn,
  Router
} from '@angular/router';

import { AuthService } from '../services/auth';

export const authGuard: CanActivateFn = () => {

  const authService = inject(AuthService);
  const router = inject(Router);

  // Comprobar si existe una sesión vigente.
  if (authService.estaAutenticado()) {
    return true;
  }

  // Si no hay sesión, volver al Login.
  return router.createUrlTree(['/login']);
};
