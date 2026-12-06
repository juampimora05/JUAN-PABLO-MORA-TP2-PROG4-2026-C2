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
