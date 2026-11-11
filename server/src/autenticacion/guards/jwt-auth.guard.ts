import {
  CanActivate,
  ExecutionContext,
  Injectable,
  UnauthorizedException
} from '@nestjs/common';

import { JwtService } from '@nestjs/jwt';
import { Request } from 'express';

import { UsuariosService } from '../../usuarios/usuarios.service';

interface JwtPayload {
  sub: string;
  perfil: string;
}

export interface RequestAutenticado extends Request {
  usuarioActual?: {
    id: string;
    perfil: string;
  };
}

@Injectable()
export class JwtAuthGuard implements CanActivate {

  constructor(
    private jwtService: JwtService,
    private usuariosService: UsuariosService
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {

    const request = context.switchToHttp()
      .getRequest<RequestAutenticado>();

    // Obtener el encabezado Authorization.
    const authorization = request.headers.authorization;

    if (!authorization) {
      throw new UnauthorizedException(
        'Debés iniciar sesión para continuar'
      );
    }

    const [tipo, token] = authorization.split(' ');

    if (tipo !== 'Bearer' || !token) {
      throw new UnauthorizedException(
        'El token no tiene un formato válido'
      );
    }

    try {

      // Verificar la firma y el vencimiento.
      const datos = await this.jwtService.verifyAsync<JwtPayload>(
        token
      );

      // Comprobar que el usuario exista y esté activo.
      const usuario = await this.usuariosService.buscarPorId(
        datos.sub
      );

      if (!usuario || !usuario.activo) {
        throw new UnauthorizedException(
          'El usuario no está autorizado'
        );
      }

      // Guardar la identidad validada en la petición.
      request.usuarioActual = {
        id: usuario.id,
        perfil: usuario.perfil
      };

      return true;

    } catch {
      throw new UnauthorizedException(
        'Token inválido, vencido o usuario no autorizado'
      );
    }
  }
}
