import { CanActivate, ExecutionContext, ForbiddenException, Injectable } from '@nestjs/common';
import { RequestAutenticado } from '../../autenticacion/guards/jwt-auth.guard';

/** Se ejecuta después de JwtAuthGuard: el perfil proviene de MongoDB, no del body. */
@Injectable()
export class AdministradorGuard implements CanActivate {
  canActivate(context: ExecutionContext): boolean {
    const peticion = context.switchToHttp().getRequest<RequestAutenticado>();
    if (peticion.usuarioActual?.perfil !== 'administrador') {
      throw new ForbiddenException('Esta acción requiere permisos de administrador');
    }
    return true;
  }
}
