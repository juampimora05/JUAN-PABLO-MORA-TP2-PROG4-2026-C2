import {
  BadRequestException,
  Injectable,
  NotFoundException
} from '@nestjs/common';

import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';

import {
  Comentario,
  ComentarioDocument
} from './schemas/comentario.schema';

import {
  Publicacion,
  PublicacionDocument
} from '../publicaciones/schemas/publicacion.schema';

import { CrearComentarioDto } from './dto/crear-comentario.dto';

@Injectable()
export class ComentariosService {

  constructor(
    @InjectModel(Comentario.name)
    private comentarioModel: Model<ComentarioDocument>,

    @InjectModel(Publicacion.name)
    private publicacionModel: Model<PublicacionDocument>
  ) {}

  async crear(
    publicacionId: string,
    usuarioId: string,
    datos: CrearComentarioDto
  ) {

    // 1. Validar los identificadores.
    if (
      !Types.ObjectId.isValid(publicacionId) ||
      !Types.ObjectId.isValid(usuarioId)
    ) {
      throw new BadRequestException(
        'Identificador no válido'
      );
    }

    // 2. Comprobar que la publicación exista y esté activa.
    const publicacion = await this.publicacionModel.findOne({
      _id: publicacionId,
      activa: true
    });

    if (!publicacion) {
      throw new NotFoundException(
        'No se encontró la publicación'
      );
    }

    // 3. Crear el comentario.
    const nuevoComentario = new this.comentarioModel({
      contenido: datos.contenido.trim(),
      autor: new Types.ObjectId(usuarioId),
      publicacion: new Types.ObjectId(publicacionId),
      activo: true
    });

    // 4. Guardar el comentario en MongoDB.
    const comentario = await nuevoComentario.save();

    // 5. Obtener los datos públicos del autor.
    await comentario.populate(
      'autor',
      'nombre apellido usuario fotoPerfil'
    );

    return comentario;
  }


  async listarPorPublicacion(
    publicacionId: string,
    offset = 0,
    limit = 10
  ) {
    if (!Types.ObjectId.isValid(publicacionId)) {
      throw new BadRequestException('Identificador de publicación no válido');
    }

    const publicacion = await this.publicacionModel.exists({
      _id: publicacionId,
      activa: true
    });
    if (!publicacion) {
      throw new NotFoundException('No se encontró la publicación');
    }

    const filtro = {
      publicacion: new Types.ObjectId(publicacionId),
      activo: true
    };

    // Más recientes primero. _id desempata si coinciden las fechas.
    const [comentarios, total] = await Promise.all([
      this.comentarioModel
        .find(filtro)
        .populate('autor', 'nombre apellido usuario fotoPerfil')
        .sort({ createdAt: -1, _id: -1 })
        .skip(offset)
        .limit(limit)
        .exec(),
      this.comentarioModel.countDocuments(filtro)
    ]);

    return {
      comentarios,
      total,
      offset,
      limit,
      hayMas: offset + comentarios.length < total
    };
  }

}
