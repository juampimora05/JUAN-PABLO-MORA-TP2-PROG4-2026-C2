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
import { JwtService } from '@nestjs/jwt';

@Injectable()
export class AutenticacionService {

  constructor(
    private usuariosService: UsuariosService,
    private cloudinaryService: CloudinaryService,
    private jwtService: JwtService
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

    console.log('ENTRÓ AL LOGIN DEL BACKEND LOCAL');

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

    const datosToken = this.jwtService.decode(token);

    console.log('JWT generado por NestJS:', datosToken);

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
