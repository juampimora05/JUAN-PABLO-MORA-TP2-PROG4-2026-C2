import {
  Injectable,
  ConflictException, BadRequestException, ForbiddenException, NotFoundException
} from '@nestjs/common';

import { InjectModel } from '@nestjs/mongoose';
import { Model, isValidObjectId } from 'mongoose';
import { hash } from 'bcryptjs';
import { CloudinaryService } from '../cloudinary/cloudinary.service';
import { CrearUsuarioAdminDto } from './dto/crear-usuario-admin.dto';

import {
  Usuario,
  UsuarioDocument
} from './schemas/usuario.schema';

@Injectable()
export class UsuariosService {

  constructor(
    @InjectModel(Usuario.name)
    private usuarioModel: Model<UsuarioDocument>,
    private cloudinaryService: CloudinaryService
  ) {}

  async buscarPorCorreo(correo: string) {
    return this.usuarioModel.findOne({
      correo: correo.trim().toLowerCase()
    });
  }

  async buscarPorUsuario(usuario: string) {
    return this.usuarioModel.findOne({
      usuario: usuario.trim().toLowerCase()
    });
  }

  async crear(datos: Partial<Usuario>) {
    try {
      const nuevoUsuario = new this.usuarioModel(datos);
      return await nuevoUsuario.save();

    } catch (error) {

      if (
        error instanceof Error &&
        'code' in error &&
        error.code === 11000
      ) {
        throw new ConflictException(
          'El correo o el nombre de usuario ya está registrado'
        );
      }

      throw error;
    }
  }


  async buscarParaLogin(identificador: string) {

    const valor = identificador.trim().toLowerCase();

    return this.usuarioModel.findOne({
      $or: [
        { correo: valor },
        { usuario: valor }
      ]
    }).select('+contrasena');

  }


  async buscarPorId(id: string) {
    return this.usuarioModel.findById(id);
  }




  // Sprint 6: usuarios activos con datos mínimos, para elegir a quién compartir.
  async listarActivosPublicos(excluirId: string) {
    const usuarios = await this.usuarioModel.find({ activo: true, _id: { $ne: excluirId } })
      .select('nombre apellido usuario fotoPerfil')
      .sort({ nombre: 1, apellido: 1 });

    return usuarios.map(u => ({
      id: u.id,
      nombre: u.nombre,
      apellido: u.apellido,
      usuario: u.usuario,
      fotoPerfil: u.fotoPerfil
    }));
  }

  /** Listado administrativo: nunca enviamos el hash de contraseña ni los IDs de Cloudinary. */
  async listarParaAdministrador() {
    const usuarios = await this.usuarioModel.find()
      .select('nombre apellido correo usuario fechaNacimiento descripcion fotoPerfil perfil activo createdAt')
      .sort({ createdAt: -1 });

    return {
      usuarios: usuarios.map(u => ({
        id: u.id,
        nombre: u.nombre,
        apellido: u.apellido,
        correo: u.correo,
        usuario: u.usuario,
        fechaNacimiento: u.fechaNacimiento,
        descripcion: u.descripcion,
        fotoPerfil: u.fotoPerfil,
        perfil: u.perfil,
        activo: u.activo,
      })),
      total: usuarios.length,
    };
  }

  /** Alta administrativa: mismas validaciones y hash que el registro público. */
  async crearDesdeAdministracion(datos: CrearUsuarioAdminDto, foto?: Express.Multer.File) {
    if (datos.contrasena !== datos.repetirContrasena) {
      throw new BadRequestException('Las contraseñas no coinciden');
    }
    const fechaNacimiento = new Date(datos.fechaNacimiento);
    if (Number.isNaN(fechaNacimiento.getTime()) || fechaNacimiento > new Date()) {
      throw new BadRequestException('La fecha de nacimiento no es válida');
    }
    const correo = datos.correo.trim().toLowerCase();
    const usuario = datos.usuario.trim().toLowerCase();
    if (!correo || !usuario) {
      throw new BadRequestException('El correo y el usuario son obligatorios');
    }
    if (await this.buscarPorCorreo(correo)) {
      throw new ConflictException('El correo ya se encuentra registrado');
    }
    if (await this.buscarPorUsuario(usuario)) {
      throw new ConflictException('El nombre de usuario ya existe');
    }

    const contrasena = await hash(datos.contrasena, 12);
    let fotoPerfil = '';
    let fotoPublicId = '';
    if (foto) {
      const resultado = await this.cloudinaryService.subirImagen(foto);
      fotoPerfil = resultado.url;
      fotoPublicId = resultado.publicId;
    }
    try {
      const nuevo = await this.crear({
        nombre: datos.nombre.trim(),
        apellido: datos.apellido.trim(),
        correo, usuario, contrasena, fechaNacimiento,
        descripcion: datos.descripcion.trim(),
        fotoPerfil, fotoPublicId,
        perfil: datos.perfil,
        activo: true,
      });
      return {
        mensaje: 'Usuario creado correctamente',
        usuario: {
          id: nuevo.id, nombre: nuevo.nombre, apellido: nuevo.apellido,
          correo: nuevo.correo, usuario: nuevo.usuario,
          fechaNacimiento: nuevo.fechaNacimiento,
          descripcion: nuevo.descripcion, fotoPerfil: nuevo.fotoPerfil,
          perfil: nuevo.perfil, activo: nuevo.activo,
        }
      };
    } catch (error) {
      if (fotoPublicId) await this.cloudinaryService.eliminarImagen(fotoPublicId);
      throw error;
    }
  }

  /** Baja / alta lógica: conserva el documento en MongoDB. */
  async cambiarEstadoDesdeAdministracion(id: string, activo: boolean, administradorId: string) {
    if (!isValidObjectId(id)) {
      throw new BadRequestException('El ID de usuario no es válido');
    }
    if (!activo && id === administradorId) {
      throw new ForbiddenException('No podés deshabilitar tu propia cuenta');
    }
    const existente = await this.usuarioModel.findById(id);
    if (!existente) throw new NotFoundException('El usuario no existe');
    if (!activo && existente.perfil === 'administrador' && existente.activo) {
      const administradoresActivos = await this.usuarioModel.countDocuments({
        perfil: 'administrador', activo: true
      });
      if (administradoresActivos <= 1) {
        throw new ForbiddenException('No podés deshabilitar al último administrador activo');
      }
    }
    existente.activo = activo;
    await existente.save();
    return {
      mensaje: activo ? 'Usuario habilitado correctamente' : 'Usuario deshabilitado correctamente',
      usuario: { id: existente.id, activo: existente.activo }
    };
  }

}
