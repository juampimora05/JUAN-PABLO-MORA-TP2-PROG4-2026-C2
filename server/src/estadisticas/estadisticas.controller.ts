import { Controller, Get, Query, UseGuards } from '@nestjs/common';
import { JwtAuthGuard } from '../autenticacion/guards/jwt-auth.guard';
import { AdministradorGuard } from '../usuarios/guards/administrador.guard';
import { EstadisticasService } from './estadisticas.service';

@Controller('estadisticas')
@UseGuards(JwtAuthGuard, AdministradorGuard)
export class EstadisticasController {
  constructor(private readonly estadisticas: EstadisticasService) {}

  @Get('publicaciones-por-usuario')
  publicaciones(@Query('desde') desde: string, @Query('hasta') hasta: string) {
    return this.estadisticas.publicacionesPorUsuario(desde, hasta);
  }

  @Get('comentarios-por-dia')
  comentariosPorDia(@Query('desde') desde: string, @Query('hasta') hasta: string) {
    return this.estadisticas.comentariosPorDia(desde, hasta);
  }

  @Get('comentarios-por-publicacion')
  comentariosPorPublicacion(@Query('desde') desde: string, @Query('hasta') hasta: string) {
    return this.estadisticas.comentariosPorPublicacion(desde, hasta);
  }
}
