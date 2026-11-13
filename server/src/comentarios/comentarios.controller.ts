import {
  Body,
  Controller,
  Param,
  Post,
  Req,
  UseGuards,
  Get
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
		@Param('id') publicacionId: string
	) {

		const comentarios =
			await this.comentariosService.listarPorPublicacion(
				publicacionId
			);

		return {
			mensaje: 'Comentarios obtenidos correctamente',
			comentarios
		};
	}

}
