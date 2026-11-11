import {
  BadRequestException,
  Injectable,
  NotFoundException
} from '@nestjs/common';

import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';

import {
  Publicacion,
  PublicacionDocument
} from './schemas/publicacion.schema';

import { CrearPublicacionDto } from './dto/crear-publicacion.dto';
import { UsuariosService } from '../usuarios/usuarios.service';

@Injectable()
export class PublicacionesService {

  constructor(
    @InjectModel(Publicacion.name)
    private publicacionModel: Model<PublicacionDocument>,

    private usuariosService: UsuariosService
  ) {}

  async crear(
    datos: CrearPublicacionDto,
    autorId: string,
    imagen = '',
    imagenPublicId = ''
  ) {

    // 1. Comprobar el identificador del autor.
    if (!Types.ObjectId.isValid(autorId)) {
      throw new BadRequestException(
        'El identificador del usuario no es válido'
      );
    }

    // 2. Comprobar que el usuario exista.
    const usuario = await this.usuariosService.buscarPorId(
      autorId
    );

    if (!usuario || !usuario.activo) {
      throw new NotFoundException(
        'No se encontró un usuario activo'
      );
    }

    // 3. Crear la publicación.
    const nuevaPublicacion = new this.publicacionModel({
      titulo: datos.titulo.trim(),
      mensaje: datos.mensaje.trim(),
      imagen,
      imagenPublicId,
      autor: new Types.ObjectId(autorId),
      meGusta: [],
      activa: true
    });

    // 4. Guardar en MongoDB.
    return await nuevaPublicacion.save();
  }

}
