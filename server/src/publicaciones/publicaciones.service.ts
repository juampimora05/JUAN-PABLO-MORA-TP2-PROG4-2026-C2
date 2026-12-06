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

import {
  MeGustaRegistro,
  MeGustaRegistroDocument
} from './schemas/me-gusta-registro.schema';

import { CrearPublicacionDto } from './dto/crear-publicacion.dto';
import { UsuariosService } from '../usuarios/usuarios.service';

@Injectable()
export class PublicacionesService {

  constructor(
    @InjectModel(Publicacion.name)
    private publicacionModel: Model<PublicacionDocument>,

    @InjectModel(MeGustaRegistro.name)
    private meGustaRegistroModel: Model<MeGustaRegistroDocument>,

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
    orden: 'recientes' | 'antiguas' | 'mas-gustados' = 'recientes',
    usuarioId?: string
  ) {

    // 1. Filtrar siempre publicaciones activas.
    const filtro: {
      activa: boolean;
      autor?: Types.ObjectId;
    } = {
      activa: true
    };

    // 2. Si se envió usuarioId, agregar el filtro por autor.
    if (usuarioId) {

      if (!Types.ObjectId.isValid(usuarioId)) {
        throw new BadRequestException(
          'El identificador del usuario no es válido'
        );
      }

      filtro.autor = new Types.ObjectId(usuarioId);
    }

    let publicaciones;

    // 3. Ordenar por cantidad de Me gusta.
    if (orden === 'mas-gustados') {

      const resultado = await this.publicacionModel.aggregate([
        {
          $match: filtro
        },
        {
          $addFields: {
            cantidadMeGusta: {
              $size: {
                $ifNull: ['$meGusta', []]
              }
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
        {
          $skip: offset
        },
        {
          $limit: limit
        }
      ]);

      publicaciones = await this.publicacionModel.populate(
        resultado,
        {
          path: 'autor',
          select: 'nombre apellido usuario fotoPerfil'
        }
      );

    } else {

      // 4. Ordenar por fecha.
      const direccion: 1 | -1 =
        orden === 'antiguas' ? 1 : -1;

      publicaciones = await this.publicacionModel
        .find(filtro)
        .populate(
          'autor',
          'nombre apellido usuario fotoPerfil'
        )
        .sort({
          createdAt: direccion,
          _id: direccion
        })
        .skip(offset)
        .limit(limit)
        .exec();
    }

    // 5. Contar las publicaciones que cumplen el filtro.
    const total = await this.publicacionModel.countDocuments(
      filtro
    );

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

    // Sprint 5: guardar la fecha del Me gusta para las estadísticas.
    await this.meGustaRegistroModel.updateOne(
      { usuario: idUsuario, publicacion: actualizada._id },
      { $setOnInsert: { usuario: idUsuario, publicacion: actualizada._id } },
      { upsert: true }
    );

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

    // Sprint 5: si se quita el Me gusta, deja de contar en las estadísticas.
    await this.meGustaRegistroModel.deleteOne({
      usuario: idUsuario,
      publicacion: actualizada._id
    });

    return {
      mensaje: 'Me gusta eliminado correctamente',
      meGusta: false,
      cantidadMeGusta: actualizada.meGusta.length
    };
  }



  
  async eliminar(
    publicacionId: string,
    usuarioId: string,
    perfil: string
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

    // 3. Verificar los permisos.
    const esAutor =
      publicacion.autor.toString() === usuarioId;

    const esAdministrador =
      perfil === 'administrador';

    if (!esAutor && !esAdministrador) {
      throw new ForbiddenException(
        'No tenés permiso para eliminar esta publicación'
      );
    }

    // 4. Preparar el filtro de eliminación.
    const filtroEliminacion: {
      _id: Types.ObjectId;
      activa: boolean;
      autor?: Types.ObjectId;
    } = {
      _id: new Types.ObjectId(publicacionId),
      activa: true
    };

    // Los usuarios comunes solo pueden eliminar lo propio.
    if (!esAdministrador) {
      filtroEliminacion.autor =
        new Types.ObjectId(usuarioId);
    }

    // 5. Realizar la baja lógica.
    const eliminada =
      await this.publicacionModel.findOneAndUpdate(
        filtroEliminacion,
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

  // Sprint 3: recuperar una publicación activa por su identificador.
  async obtenerPorId(publicacionId: string) {
    if (!Types.ObjectId.isValid(publicacionId)) {
      throw new BadRequestException(
        'El identificador de la publicación no es válido'
      );
    }

    const publicacion = await this.publicacionModel
      .findOne({
        _id: new Types.ObjectId(publicacionId),
        activa: true
      })
      .populate('autor', 'nombre apellido usuario fotoPerfil')
      .exec();

    if (!publicacion) {
      throw new NotFoundException('No se encontró la publicación');
    }

    return publicacion;
  }

}
