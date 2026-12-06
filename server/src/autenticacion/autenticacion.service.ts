import {
  BadRequestException,
  ConflictException,
  Injectable, ForbiddenException,
  UnauthorizedException,
  NotFoundException
} from '@nestjs/common';

import { hash, compare } from 'bcryptjs';

import { UsuariosService } from '../usuarios/usuarios.service';
import { CloudinaryService } from '../cloudinary/cloudinary.service';
import { RegistroDto } from './dto/registro.dto';
import { LoginDto } from './dto/login.dto';
import { EditarPerfilDto } from './dto/editar-perfil.dto';
import { JwtService } from '@nestjs/jwt';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { Ingreso, IngresoDocument } from './schemas/ingreso.schema';

@Injectable()
export class AutenticacionService {

  constructor(
    private usuariosService: UsuariosService,
    private cloudinaryService: CloudinaryService,
    private jwtService: JwtService,
    @InjectModel(Ingreso.name)
    private ingresoModel: Model<IngresoDocument>
  ) {}

  async registrar(
    datos: RegistroDto,
    foto?: Express.Multer.File
  ) {

    // 1. Validar las contraseñas.
    if (datos.contrasena !== datos.repetirContrasena) {
      throw new BadRequestException(
        'Las contraseñas no coinciden'
      );
    }

    // 2. Validar la fecha de nacimiento.
    const fechaNacimiento = new Date(datos.fechaNacimiento);
    const hoy = new Date();

    if (
      Number.isNaN(fechaNacimiento.getTime()) ||
      fechaNacimiento > hoy
    ) {
      throw new BadRequestException(
        'La fecha de nacimiento no es válida'
      );
    }

    // 3. Normalizar los datos.
    const correo = datos.correo.trim().toLowerCase();
    const usuario = datos.usuario.trim().toLowerCase();

    if (!correo || !usuario) {
      throw new BadRequestException(
        'El correo y el usuario son obligatorios'
      );
    }

    // 4. Comprobar que no estén registrados.
    const correoExistente =
      await this.usuariosService.buscarPorCorreo(correo);

    if (correoExistente) {
      throw new ConflictException(
        'El correo ya se encuentra registrado'
      );
    }

    const usuarioExistente =
      await this.usuariosService.buscarPorUsuario(usuario);

    if (usuarioExistente) {
      throw new ConflictException(
        'El nombre de usuario ya existe'
      );
    }

    // 5. Proteger la contraseña.
    const contrasenaHash = await hash(datos.contrasena, 12);

    let fotoPerfil = '';
    let fotoPublicId = '';

    // 6. Subir la imagen a Cloudinary.
    if (foto) {
      const resultado =
        await this.cloudinaryService.subirImagen(foto);

      fotoPerfil = resultado.url;
      fotoPublicId = resultado.publicId;
    }

    try {

      // 7. Guardar el usuario en MongoDB.
      const nuevoUsuario = await this.usuariosService.crear({
        nombre: datos.nombre.trim(),
        apellido: datos.apellido.trim(),
        correo,
        usuario,
        contrasena: contrasenaHash,
        fechaNacimiento,
        descripcion: datos.descripcion.trim(),
        fotoPerfil,
        fotoPublicId,
        perfil: 'usuario',
        activo: true
      });

      // 8. Responder sin devolver la contraseña.
      return {
        mensaje: 'Usuario registrado correctamente',
        usuario: {
          id: nuevoUsuario.id,
          nombre: nuevoUsuario.nombre,
          apellido: nuevoUsuario.apellido,
          correo: nuevoUsuario.correo,
          usuario: nuevoUsuario.usuario,
          fechaNacimiento: nuevoUsuario.fechaNacimiento,
          descripcion: nuevoUsuario.descripcion,
          fotoPerfil: nuevoUsuario.fotoPerfil,
          perfil: nuevoUsuario.perfil
        }
      };

    } catch (error) {

      // Si falla MongoDB, intentamos borrar la
      // imagen que ya subimos a Cloudinary.
      if (fotoPublicId) {
        await this.cloudinaryService.eliminarImagen(
          fotoPublicId
        );
      }

      throw error;
    }
  }

  
  async login(datos: LoginDto) {

    // 1. Buscar por correo o nombre de usuario.
    const usuario = await this.usuariosService.buscarParaLogin(
      datos.usuario
    );

    // 2. Comprobar que exista el usuario.
    if (!usuario) {
      throw new UnauthorizedException(
        'Usuario o contraseña incorrectos'
      );
    }

    // 3. Comparar la contraseña con el hash de MongoDB.
    const contrasenaCorrecta = await compare(
      datos.contrasena,
      usuario.contrasena
    );

    if (!contrasenaCorrecta) {
      throw new UnauthorizedException(
        'Usuario o contraseña incorrectos'
      );
    }

    // 4. Comprobar si la cuenta está habilitada.
    if (!usuario.activo) {
      throw new ForbiddenException(
        'Tu cuenta está deshabilitada. No podés ingresar.'
      );
    }

    
    // 5. Generar el token JWT.
    const token = await this.jwtService.signAsync({
      sub: usuario.id,
      perfil: usuario.perfil
    });

    // Sprint 5: registrar el ingreso para las estadísticas.
    await this.ingresoModel.create({ usuario: usuario._id });

    // 6. Devolver el token y los datos públicos.
    return {
      mensaje: 'Credenciales correctas',
      access_token: token,
      usuario: {
        id: usuario.id,
        nombre: usuario.nombre,
        apellido: usuario.apellido,
        correo: usuario.correo,
        usuario: usuario.usuario,
        fechaNacimiento: usuario.fechaNacimiento,
        descripcion: usuario.descripcion,
        fotoPerfil: usuario.fotoPerfil,
        perfil: usuario.perfil
      }
    };

  }


  // Sprint 3: emitir un JWT nuevo a partir de un usuario validado.
  // Nunca aceptamos el ID ni el perfil desde el body del cliente.
  async refrescarToken(usuarioId: string) {
    const usuario = await this.usuariosService.buscarPorId(usuarioId);

    if (!usuario || !usuario.activo) {
      throw new UnauthorizedException('El usuario no está autorizado');
    }

    const access_token = await this.jwtService.signAsync({
      sub: usuario.id,
      perfil: usuario.perfil
    });

    return {
      mensaje: 'Sesión renovada correctamente',
      access_token
    };
  }


  async editarMiPerfil(usuarioId: string, datos: EditarPerfilDto, foto?: Express.Multer.File) {
    const actual = await this.usuariosService.buscarPorId(usuarioId);
    if (!actual || !actual.activo) {
      throw new NotFoundException('No se encontró el usuario activo');
    }

    const nombre = datos.nombre.trim();
    const apellido = datos.apellido.trim();
    const correo = datos.correo.trim().toLowerCase();
    const nombreUsuario = datos.usuario.trim().toLowerCase();
    const descripcion = datos.descripcion.trim();
    const fechaNacimiento = new Date(datos.fechaNacimiento);

    if (!nombre || !apellido || !correo || !nombreUsuario ||
        Number.isNaN(fechaNacimiento.getTime()) || fechaNacimiento > new Date()) {
      throw new BadRequestException('Revisá los datos del perfil y la fecha de nacimiento');
    }

    if (correo !== actual.correo) {
      const existente = await this.usuariosService.buscarPorCorreo(correo);
      if (existente && existente.id !== actual.id) {
        throw new ConflictException('Ese correo ya está registrado');
      }
    }
    if (nombreUsuario !== actual.usuario) {
      const existente = await this.usuariosService.buscarPorUsuario(nombreUsuario);
      if (existente && existente.id !== actual.id) {
        throw new ConflictException('Ese nombre de usuario ya existe');
      }
    }

    let fotoNueva: { url: string; publicId: string } | null = null;
    if (foto) {
      fotoNueva = await this.cloudinaryService.subirImagen(foto);
    }

    const fotoAnteriorPublicId = actual.fotoPublicId;
    try {
      actual.nombre = nombre;
      actual.apellido = apellido;
      actual.correo = correo;
      actual.usuario = nombreUsuario;
      actual.fechaNacimiento = fechaNacimiento;
      actual.descripcion = descripcion;
      if (fotoNueva) {
        actual.fotoPerfil = fotoNueva.url;
        actual.fotoPublicId = fotoNueva.publicId;
      }
      await actual.save();
    } catch (error: unknown) {
      if (fotoNueva) await this.cloudinaryService.eliminarImagen(fotoNueva.publicId);
      if (typeof error === 'object' && error !== null && 'code' in error && error.code === 11000) {
        throw new ConflictException('El correo o el nombre de usuario ya está registrado');
      }
      throw error;
    }
    if (fotoNueva && fotoAnteriorPublicId) {
      await this.cloudinaryService.eliminarImagen(fotoAnteriorPublicId);
    }
    // Devuelve el perfil sin exponer contrasena ni el publicId de Cloudinary.
    return this.obtenerMiPerfil(usuarioId);
  }

  async obtenerMiPerfil(usuarioId: string) {

    // Buscar al usuario autenticado en MongoDB.
    const usuario = await this.usuariosService.buscarPorId(
      usuarioId
    );

    if (!usuario || !usuario.activo) {
      throw new NotFoundException(
        'No se encontró el usuario'
      );
    }

    // Devolver solamente los datos públicos del perfil.
    return {
      id: usuario.id,
      nombre: usuario.nombre,
      apellido: usuario.apellido,
      correo: usuario.correo,
      usuario: usuario.usuario,
      fechaNacimiento: usuario.fechaNacimiento,
      descripcion: usuario.descripcion,
      fotoPerfil: usuario.fotoPerfil,
      perfil: usuario.perfil
    };
  }


}
