import {
  BadRequestException,
  ConflictException,
  Injectable
} from '@nestjs/common';

import { hash } from 'bcryptjs';

import { UsuariosService } from '../usuarios/usuarios.service';
import { CloudinaryService } from '../cloudinary/cloudinary.service';
import { RegistroDto } from './dto/registro.dto';

@Injectable()
export class AutenticacionService {

  constructor(
    private usuariosService: UsuariosService,
    private cloudinaryService: CloudinaryService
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
}
