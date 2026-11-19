import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { catchError, throwError } from 'rxjs';

import { AuthService } from '../services/auth';
import { environment } from '../../environments/environment';

/**
 * Centraliza el manejo de una sesión rechazada por el backend.
 * Importante: el 401 del login es un error de credenciales, NO una sesión vencida.
 */
export const authErrorInterceptor: HttpInterceptorFn = (req, next) => {
  const authService = inject(AuthService);

  return next(req).pipe(
    catchError((error: unknown) => {
      // Solamente reaccionar a respuestas HTTP 401 de nuestra propia API.
      if (
        error instanceof HttpErrorResponse &&
        error.status === 401 &&
        req.url.startsWith(`${environment.apiUrl}/`)
      ) {
        const ruta = req.url.split('?')[0];

        // Login y registro deben conservar sus mensajes de error específicos.
        // Autorizar es gestionado por la pantalla Cargando; refrescar por AuthService.
        const rutasConManejoPropio = [
          `${environment.apiUrl}/autenticacion/login`,
          `${environment.apiUrl}/autenticacion/registro`,
          `${environment.apiUrl}/autenticacion/autorizar`,
          `${environment.apiUrl}/autenticacion/refrescar`
        ];

        if (!rutasConManejoPropio.includes(ruta)) {
          // Borra el JWT, cancela temporizadores y navega a /.
          // La ruta / muestra Cargando y luego envía al Login.
          authService.finalizarSesionPorVencimiento();
        }
      }

      // Dejar que el componente también pueda conocer y gestionar el error.
      return throwError(() => error);
    })
  );
};
