import {
  BadRequestException,
  Injectable,
  NotFoundException,
  ForbiddenException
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
import { EditarComentarioDto } from './dto/editar-comentario.dto';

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


  async editar(
    publicacionId: string,
    comentarioId: string,
    usuarioId: string,
    datos: EditarComentarioDto
  ) {
    if (![publicacionId, comentarioId, usuarioId].every(Types.ObjectId.isValid)) {
      throw new BadRequestException('Identificador no válido');
    }

    // No permitir editar comentarios de publicaciones eliminadas.
    const publicacionActiva = await this.publicacionModel.exists({
      _id: publicacionId, activa: true
    });
    if (!publicacionActiva) {
      throw new NotFoundException('La publicación no está disponible');
    }

    const comentario = await this.comentarioModel.findOne({
      _id: comentarioId,
      publicacion: new Types.ObjectId(publicacionId),
      activo: true
    });
    if (!comentario) {
      throw new NotFoundException('No se encontró el comentario');
    }
    if (comentario.autor.toString() !== usuarioId) {
      throw new ForbiddenException('Solo podés editar tus propios comentarios');
    }

    // La comprobación del autor también forma parte de la actualización.
    const actualizado = await this.comentarioModel.findOneAndUpdate(
      {
        _id: comentarioId,
        publicacion: new Types.ObjectId(publicacionId),
        autor: new Types.ObjectId(usuarioId),
        activo: true
      },
      { $set: { contenido: datos.contenido.trim(), modificado: true } },
      { new: true, runValidators: true }
    ).populate('autor', 'nombre apellido usuario fotoPerfil').exec();

    if (!actualizado) {
      throw new NotFoundException('El comentario ya no está disponible');
    }
    return actualizado;
  }

}
