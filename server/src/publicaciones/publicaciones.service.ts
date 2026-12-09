import {
  BadRequestException,
  Injectable,
  NotFoundException,
  ForbiddenException,
  ConflictException
} from '@nestjs/common';

import type { PipelineStage } from 'mongoose';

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

import {
  Compartido,
  CompartidoDocument
} from './schemas/compartido.schema';

import { CrearPublicacionDto } from './dto/crear-publicacion.dto';
import { UsuariosService } from '../usuarios/usuarios.service';

@Injectable()
export class PublicacionesService {

  constructor(
    @InjectModel(Publicacion.name)
    private publicacionModel: Model<PublicacionDocument>,

    @InjectModel(MeGustaRegistro.name)
    private meGustaRegistroModel: Model<MeGustaRegistroDocument>,

    @InjectModel(Compartido.name)
    private compartidoModel: Model<CompartidoDocument>,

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
    orden: string = 'recientes',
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

    // 3. Ordenar por una cantidad (Me gusta, guardados o compartidos).
    // Sprint 6: $ifNull cubre publicaciones creadas antes de agregar los campos nuevos.
    const cantidadesPorOrden: Record<string, PipelineStage.AddFields['$addFields'][string]> = {
      'mas-gustados': { $size: { $ifNull: ['$meGusta', []] } },
      'mas-guardados': { $size: { $ifNull: ['$guardadoPor', []] } },
      'mas-compartidos': { $ifNull: ['$cantidadCompartidos', 0] }
    };

    if (cantidadesPorOrden[orden]) {

      const resultado = await this.publicacionModel.aggregate([
        {
          $match: filtro
        },
        {
          $addFields: {
            cantidadOrden: cantidadesPorOrden[orden],
            guardadoPor: { $ifNull: ['$guardadoPor', []] },
            cantidadCompartidos: { $ifNull: ['$cantidadCompartidos', 0] }
          }
        },
        {
          $sort: {
            cantidadOrden: -1,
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

    // Sprint 5: guardar la fecha del Me gusta; create() completa createdAt siempre.
    try {
      await this.meGustaRegistroModel.create({
        usuario: idUsuario,
        publicacion: actualizada._id
      });
    } catch (error) {
      // Si el registro ya existía (11000) se ignora; cualquier otro error se informa.
      if (!(error instanceof Error && 'code' in error && error.code === 11000)) {
        throw error;
      }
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


  // Sprint 6: agrega la publicación a los guardados del usuario del token.
  async guardar(publicacionId: string, usuarioId: string) {

    if (
      !Types.ObjectId.isValid(publicacionId) ||
      !Types.ObjectId.isValid(usuarioId)
    ) {
      throw new BadRequestException('Identificador no válido');
    }

    const idUsuario = new Types.ObjectId(usuarioId);

    const existe = await this.publicacionModel.exists({
      _id: publicacionId,
      activa: true
    });

    if (!existe) {
      throw new NotFoundException('No se encontró la publicación');
    }

    // Solo se actualiza si todavía no estaba guardada.
    const actualizada = await this.publicacionModel.findOneAndUpdate(
      {
        _id: publicacionId,
        activa: true,
        guardadoPor: { $ne: idUsuario }
      },
      {
        $addToSet: { guardadoPor: idUsuario }
      },
      { new: true }
    );

    if (!actualizada) {
      throw new ConflictException('La publicación ya está en tus guardados');
    }

    return {
      mensaje: 'Publicación guardada correctamente',
      guardada: true,
      cantidadGuardados: actualizada.guardadoPor.length
    };
  }


  // Sprint 6: quita la publicación de los guardados del usuario del token.
  async quitarGuardado(publicacionId: string, usuarioId: string) {

    if (
      !Types.ObjectId.isValid(publicacionId) ||
      !Types.ObjectId.isValid(usuarioId)
    ) {
      throw new BadRequestException('Identificador no válido');
    }

    const idUsuario = new Types.ObjectId(usuarioId);

    const existe = await this.publicacionModel.exists({
      _id: publicacionId,
      activa: true
    });

    if (!existe) {
      throw new NotFoundException('No se encontró la publicación');
    }

    // Solo se actualiza si el usuario la tenía guardada.
    const actualizada = await this.publicacionModel.findOneAndUpdate(
      {
        _id: publicacionId,
        activa: true,
        guardadoPor: idUsuario
      },
      {
        $pull: { guardadoPor: idUsuario }
      },
      { new: true }
    );

    if (!actualizada) {
      throw new ConflictException('La publicación no está en tus guardados');
    }

    return {
      mensaje: 'Publicación quitada de tus guardados',
      guardada: false,
      cantidadGuardados: actualizada.guardadoPor.length
    };
  }


  // Sprint 6: publicaciones activas que guardó el usuario del token.
  async listarGuardadas(usuarioId: string) {

    if (!Types.ObjectId.isValid(usuarioId)) {
      throw new BadRequestException('Identificador de usuario no válido');
    }

    return this.publicacionModel
      .find({
        activa: true,
        guardadoPor: new Types.ObjectId(usuarioId)
      })
      .populate('autor', 'nombre apellido usuario fotoPerfil')
      .sort({ createdAt: -1, _id: -1 })
      .exec();
  }


  // Sprint 6: el emisor (token) le comparte una publicación al receptor (body).
  async compartir(
    publicacionId: string,
    emisorId: string,
    receptorId: string
  ) {

    // 1. Validar los identificadores.
    if (
      !Types.ObjectId.isValid(publicacionId) ||
      !Types.ObjectId.isValid(emisorId) ||
      !Types.ObjectId.isValid(receptorId)
    ) {
      throw new BadRequestException('Identificador no válido');
    }

    // 2. No tiene sentido compartirse algo a uno mismo.
    if (emisorId === receptorId) {
      throw new BadRequestException('No podés compartirte una publicación a vos mismo');
    }

    // 3. Comprobar que la publicación y el receptor estén disponibles.
    const publicacion = await this.publicacionModel.exists({
      _id: publicacionId,
      activa: true
    });

    if (!publicacion) {
      throw new NotFoundException('No se encontró la publicación');
    }

    const receptor = await this.usuariosService.buscarPorId(receptorId);

    if (!receptor || !receptor.activo) {
      throw new NotFoundException('El usuario elegido no existe o está deshabilitado');
    }

    // 4. Guardar el registro; el índice único evita repetir el mismo envío.
    try {
      await this.compartidoModel.create({
        publicacion: new Types.ObjectId(publicacionId),
        emisor: new Types.ObjectId(emisorId),
        receptor: new Types.ObjectId(receptorId)
      });
    } catch (error) {
      if (
        error instanceof Error &&
        'code' in error &&
        error.code === 11000
      ) {
        throw new ConflictException('Ya compartiste esta publicación con ese usuario');
      }
      throw error;
    }

    // 5. Sumar uno al contador usado para el ordenamiento.
    const actualizada = await this.publicacionModel.findByIdAndUpdate(
      publicacionId,
      { $inc: { cantidadCompartidos: 1 } },
      { new: true }
    );

    return {
      mensaje: `Publicación compartida con ${receptor.nombre} ${receptor.apellido}`,
      cantidadCompartidos: actualizada?.cantidadCompartidos ?? 0
    };
  }


  // Sprint 6: publicaciones que otros usuarios le compartieron al usuario del token.
  async listarCompartidasConmigo(usuarioId: string) {

    if (!Types.ObjectId.isValid(usuarioId)) {
      throw new BadRequestException('Identificador de usuario no válido');
    }

    const compartidos = await this.compartidoModel
      .find({ receptor: new Types.ObjectId(usuarioId) })
      .sort({ createdAt: -1, _id: -1 })
      .populate('emisor', 'nombre apellido usuario fotoPerfil')
      .populate({
        path: 'publicacion',
        match: { activa: true },
        populate: {
          path: 'autor',
          select: 'nombre apellido usuario fotoPerfil'
        }
      })
      .exec();

    // Se descartan las publicaciones que fueron dadas de baja.
    return compartidos
      .filter(compartido => compartido.publicacion !== null)
      .map(compartido => ({
        _id: compartido.id,
        compartidoPor: compartido.emisor,
        publicacion: compartido.publicacion,
        fecha: compartido.get('createdAt') as Date
      }));
  }

}
