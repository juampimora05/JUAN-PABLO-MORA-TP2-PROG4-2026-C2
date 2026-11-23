import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { AuthService } from '../services/auth';

/** Guardia de interfaz: el backend vuelve a verificar el rol en cada request. */
export const adminGuard: CanActivateFn = () => {
  const auth = inject(AuthService);
  const router = inject(Router);
  if (!auth.estaAutenticado()) return router.createUrlTree(['/login']);
  return auth.esAdministrador()
    ? true
    : router.createUrlTree(['/publicaciones']);
};
