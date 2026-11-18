import{
  Body,
  Controller,
  Post,
  Req,
  UseGuards,
  HttpCode,
  HttpStatus,
  UploadedFile,
  UseInterceptors,
  Get,
  Query,
  DefaultValuePipe,
  ParseIntPipe,
  BadRequestException,
  Param,
  Delete
} from '@nestjs/common';

import { PublicacionesService } from './publicaciones.service';

import { CrearPublicacionDto } from './dto/crear-publicacion.dto';

import { JwtAuthGuard } from '../autenticacion/guards/jwt-auth.guard';

import type { RequestAutenticado } from '../autenticacion/guards/jwt-auth.guard';

import { FileInterceptor } from '@nestjs/platform-express';
import { CloudinaryService } from '../cloudinary/cloudinary.service';

@Controller('publicaciones')
export class PublicacionesController {

  constructor(
    private readonly publicacionesService: PublicacionesService,
    private readonly cloudinaryService: CloudinaryService
  ) {}

  
  @Post()
  @UseGuards(JwtAuthGuard)
  @UseInterceptors(FileInterceptor('imagen'))
  @HttpCode(HttpStatus.CREATED)
  async crear(
    @Body() datos: CrearPublicacionDto,
    @UploadedFile() archivo: Express.Multer.File | undefined,
    @Req() request: RequestAutenticado
  ) {

    const autorId = request.usuarioActual!.id;

    let imagen = '';
    let imagenPublicId = '';

    // Subir la imagen solamente si el usuario adjuntó una.
    if (archivo) {

      const resultado = await this.cloudinaryService.subirImagen(
        archivo,
        'picala/publicaciones'
      );

      imagen = resultado.url;
      imagenPublicId = resultado.publicId;
    }

    try {
      const publicacion = await this.publicacionesService.crear(
        datos,
        autorId,
        imagen,
        imagenPublicId
      );

      return {
        mensaje: 'Publicación creada correctamente',
        publicacion
      };
    } catch (error) {

      // Si falla el guardado, limpiar la imagen subida.
      if (imagenPublicId) {
        await this.cloudinaryService.eliminarImagen(imagenPublicId);
      }

      throw error;
    }
  }


  
  
  
  @Get()
  async listar(
    @Query('offset', new DefaultValuePipe(0), ParseIntPipe)
    offset: number,

    @Query('limit', new DefaultValuePipe(10), ParseIntPipe)
    limit: number,

    @Query('orden')
    orden: string = 'recientes',

    @Query('usuarioId')
    usuarioId?: string
  ) {

    console.log('Usuario recibido en controller:', usuarioId);

    if (offset < 0) {
      throw new BadRequestException(
        'El offset no puede ser negativo'
      );
    }

    if (limit < 1 || limit > 50) {
      throw new BadRequestException(
        'El limit debe estar entre 1 y 50'
      );
    }

    if (
      orden !== 'recientes' &&
      orden !== 'antiguas' &&
      orden !== 'mas-gustados'
    ) {
      throw new BadRequestException(
        'El orden debe ser recientes, antiguas o mas-gustados'
      );
    }

    const resultado = await this.publicacionesService.listar(
      offset,
      limit,
      orden,
      usuarioId
    );

    return {
      mensaje: 'Publicaciones obtenidas correctamente',
      ...resultado
    };
  }

  
  @Post(':id/me-gusta')
  @UseGuards(JwtAuthGuard)
  async darMeGusta(
    @Param('id') publicacionId: string,
    @Req() request: RequestAutenticado
  ) {

    const usuarioId = request.usuarioActual!.id;

    return this.publicacionesService.darMeGusta(
      publicacionId,
      usuarioId
    );
  }


  @Delete(':id/me-gusta')
  @UseGuards(JwtAuthGuard)
  async quitarMeGusta(
    @Param('id') publicacionId: string,
    @Req() request: RequestAutenticado
  ) {

    const usuarioId = request.usuarioActual!.id;

    return this.publicacionesService.quitarMeGusta(
      publicacionId,
      usuarioId
    );
  }


  
  @Delete(':id')
  @UseGuards(JwtAuthGuard)
  async eliminar(
    @Param('id') publicacionId: string,
    @Req() request: RequestAutenticado
  ) {

    const usuarioId = request.usuarioActual!.id;
    const perfil = request.usuarioActual!.perfil;

    return await this.publicacionesService.eliminar(
      publicacionId,
      usuarioId,
      perfil
    );
  }


  @Get('mis-ultimas')
  @UseGuards(JwtAuthGuard)
  async listarMisUltimas(
    @Req() request: RequestAutenticado
  ) {

    const usuarioId = request.usuarioActual!.id;

    const publicaciones =
      await this.publicacionesService.listarMisUltimas(
        usuarioId
      );

    return {
      mensaje: 'Últimas publicaciones obtenidas correctamente',
      publicaciones
    };
  }

  // Sprint 3: obtener el detalle de una publicación por ID.
  // La ruta fija "mis-ultimas" debe declararse antes de esta ruta dinámica.
  @Get(':id')
  async obtenerPorId(@Param('id') publicacionId: string) {
    const publicacion = await this.publicacionesService.obtenerPorId(
      publicacionId
    );

    return {
      mensaje: 'Publicación obtenida correctamente',
      publicacion
    };
  }

}
