import {
  Controller,
  Get,
  Param,
  Req,
  UseGuards
} from '@nestjs/common';

import { JwtAuthGuard } from '../autenticacion/guards/jwt-auth.guard';
import type { RequestAutenticado } from '../autenticacion/guards/jwt-auth.guard';

import { PerfilesService } from './perfiles.service';

// Sprint 5: perfiles visibles para cualquier usuario logueado (no solo administradores).
@Controller('perfiles')
@UseGuards(JwtAuthGuard)
export class PerfilesController {

  constructor(
    private readonly perfilesService: PerfilesService
  ) {}

  // Sprint 6: usuarios disponibles para compartirles una publicación.
  @Get()
  async listarUsuarios(@Req() request: RequestAutenticado) {

    const usuarios = await this.perfilesService.listarUsuarios(
      request.usuarioActual!.id
    );

    return {
      mensaje: 'Usuarios obtenidos correctamente',
      usuarios
    };
  }

  @Get(':id')
  async obtenerPerfil(
    @Param('id') perfilId: string,
    @Req() request: RequestAutenticado
  ) {

    const visitanteId = request.usuarioActual!.id;

    const usuario = await this.perfilesService.obtenerPerfil(
      perfilId,
      visitanteId
    );

    return {
      mensaje: 'Perfil obtenido correctamente',
      usuario
    };
  }

}
