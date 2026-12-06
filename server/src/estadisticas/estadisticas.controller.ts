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

  // Sprint 5: cantidad de logins por usuario.
  @Get('ingresos-por-usuario')
  ingresosPorUsuario(@Query('desde') desde: string, @Query('hasta') hasta: string) {
    return this.estadisticas.ingresosPorUsuario(desde, hasta);
  }

  // Sprint 5: visitas recibidas por cada perfil (sin contar las propias).
  @Get('visitas-por-perfil')
  visitasPorPerfil(@Query('desde') desde: string, @Query('hasta') hasta: string) {
    return this.estadisticas.visitasPorPerfil(desde, hasta);
  }

  // Sprint 5: cantidad de Me gusta otorgados por día.
  @Get('me-gusta-por-dia')
  meGustaPorDia(@Query('desde') desde: string, @Query('hasta') hasta: string) {
    return this.estadisticas.meGustaPorDia(desde, hasta);
  }
}
