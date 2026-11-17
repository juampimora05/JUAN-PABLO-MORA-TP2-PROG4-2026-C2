import {
  BadRequestException,
  Injectable,
  NotFoundException,
  ForbiddenException,
  ConflictException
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

  
  async listar(
    offset = 0,
    limit = 10,
    orden: 'recientes' | 'antiguas' | 'mas-gustados' = 'recientes'
  ) {

    const filtro = { activa: true };

    let publicaciones;

    if (orden === 'mas-gustados') {

      // Calcular los likes y ordenar antes de paginar.
      const resultado = await this.publicacionModel.aggregate([
        { $match: filtro },

        {
          $addFields: {
            cantidadMeGusta: {
              $size: { $ifNull: ['$meGusta', []] }
            }
          }
        },

        {
          $sort: {
            cantidadMeGusta: -1,
            createdAt: -1,
            _id: -1
          }
        },

        { $skip: offset },
        { $limit: limit }
      ]);

      // Recuperar los datos públicos de los autores.
      publicaciones = await this.publicacionModel.populate(
        resultado,
        {
          path: 'autor',
          select: 'nombre apellido usuario fotoPerfil'
        }
      );

    } else {

      // Conservar el ordenamiento por fecha.
      const direccion: 1 | -1 =
        orden === 'antiguas' ? 1 : -1;

      publicaciones = await this.publicacionModel
        .find(filtro)
        .populate('autor', 'nombre apellido usuario fotoPerfil')
        .sort({
          createdAt: direccion,
          _id: direccion
        })
        .skip(offset)
        .limit(limit)
        .exec();
    }

    const total = await this.publicacionModel.countDocuments(filtro);

    return {
      publicaciones,
      total,
      offset,
      limit,
      orden
    };
  }

  async darMeGusta(
    publicacionId: string,
    usuarioId: string
  ) {

    if (
      !Types.ObjectId.isValid(publicacionId) ||
      !Types.ObjectId.isValid(usuarioId)
    ) {
      throw new BadRequestException('Identificador no válido');
    }

    const idUsuario = new Types.ObjectId(usuarioId);

    // Verificar que la publicación esté disponible.
    const publicacion = await this.publicacionModel.exists({
      _id: publicacionId,
      activa: true
    });

    if (!publicacion) {
      throw new NotFoundException(
        'No se encontró la publicación'
      );
    }

    // Agregar solamente si todavía no dio Me gusta.
    const actualizada = await this.publicacionModel.findOneAndUpdate(
      {
        _id: publicacionId,
        activa: true,
        meGusta: { $ne: idUsuario }
      },
      {
        $addToSet: { meGusta: idUsuario }
      },
      { new: true }
    );

    if (!actualizada) {
      throw new ConflictException(
        'Ya le diste Me gusta a esta publicación'
      );
    }

    return {
      mensaje: 'Me gusta agregado correctamente',
      meGusta: true,
      cantidadMeGusta: actualizada.meGusta.length
    };
  }


  async quitarMeGusta(
    publicacionId: string,
    usuarioId: string
  ) {

    if (
      !Types.ObjectId.isValid(publicacionId) ||
      !Types.ObjectId.isValid(usuarioId)
    ) {
      throw new BadRequestException('Identificador no válido');
    }

    const idUsuario = new Types.ObjectId(usuarioId);

    const publicacion = await this.publicacionModel.exists({
      _id: publicacionId,
      activa: true
    });

    if (!publicacion) {
      throw new NotFoundException(
        'No se encontró la publicación'
      );
    }

    // Eliminar solamente si el usuario ya dio Me gusta.
    const actualizada = await this.publicacionModel.findOneAndUpdate(
      {
        _id: publicacionId,
        activa: true,
        meGusta: idUsuario
      },
      {
        $pull: { meGusta: idUsuario }
      },
      { new: true }
    );

    if (!actualizada) {
      throw new ConflictException(
        'Todavía no le diste Me gusta a esta publicación'
      );
    }

    return {
      mensaje: 'Me gusta eliminado correctamente',
      meGusta: false,
      cantidadMeGusta: actualizada.meGusta.length
    };
  }



  async eliminar(
    publicacionId: string,
    usuarioId: string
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

    // 2. Buscar la publicación activa.
    const publicacion = await this.publicacionModel.findOne({
      _id: publicacionId,
      activa: true
    });

    if (!publicacion) {
      throw new NotFoundException(
        'No se encontró la publicación'
      );
    }

    // 3. Comprobar que el usuario sea el autor.
    if (publicacion.autor.toString() !== usuarioId) {
      throw new ForbiddenException(
        'No tenés permiso para eliminar esta publicación'
      );
    }

    // 4. Realizar la baja lógica.
    const eliminada = await this.publicacionModel.findOneAndUpdate(
      {
        _id: publicacionId,
        autor: new Types.ObjectId(usuarioId),
        activa: true
      },
      {
        $set: { activa: false }
      },
      { new: true }
    );

    if (!eliminada) {
      throw new NotFoundException(
        'La publicación ya no está disponible'
      );
    }

    return {
      mensaje: 'Publicación eliminada correctamente'
    };
  }

  async listarMisUltimas(usuarioId: string) {

    // 1. Validar el identificador del usuario.
    if (!Types.ObjectId.isValid(usuarioId)) {
      throw new BadRequestException(
        'Identificador de usuario no válido'
      );
    }

    // 2. Buscar sus últimas tres publicaciones activas.
    const publicaciones = await this.publicacionModel
      .find({
        autor: new Types.ObjectId(usuarioId),
        activa: true
      })
      .sort({
        createdAt: -1,
        _id: -1
      })
      .limit(3)
      .populate(
        'autor',
        'nombre apellido usuario fotoPerfil'
      )
      .exec();

    return publicaciones;
  }

}
