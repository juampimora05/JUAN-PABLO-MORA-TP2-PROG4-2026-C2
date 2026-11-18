import {
  Body,
  Controller,
  Param,
  Post,
  Req,
  UseGuards,
  Get,
  Query,
  BadRequestException,
  DefaultValuePipe,
  ParseIntPipe
} from '@nestjs/common';

import { ComentariosService } from './comentarios.service';
import { CrearComentarioDto } from './dto/crear-comentario.dto';

import { JwtAuthGuard } from '../autenticacion/guards/jwt-auth.guard';

import type {
  RequestAutenticado
} from '../autenticacion/guards/jwt-auth.guard';


@Controller('publicaciones/:id/comentarios')
export class ComentariosController {

  constructor(
    private readonly comentariosService: ComentariosService
  ) {}

  @Post()
  @UseGuards(JwtAuthGuard)
  async crear(
    @Param('id') publicacionId: string,
    @Body() datos: CrearComentarioDto,
    @Req() request: RequestAutenticado
  ) {

    const usuarioId = request.usuarioActual!.id;

    const comentario = await this.comentariosService.crear(
      publicacionId,
      usuarioId,
      datos
    );

    return {
      mensaje: 'Comentario creado correctamente',
      comentario
    };
  }


  @Get()
  async listar(
    @Param('id') publicacionId: string,
    @Query('offset', new DefaultValuePipe(0), ParseIntPipe) offset: number,
    @Query('limit', new DefaultValuePipe(10), ParseIntPipe) limit: number
  ) {
    if (offset < 0) {
      throw new BadRequestException('El offset no puede ser negativo');
    }
    if (limit < 1 || limit > 50) {
      throw new BadRequestException('El limit debe estar entre 1 y 50');
    }

    const resultado = await this.comentariosService.listarPorPublicacion(
      publicacionId,
      offset,
      limit
    );
    return {
      mensaje: 'Comentarios obtenidos correctamente',
      ...resultado
    };
  }

}
