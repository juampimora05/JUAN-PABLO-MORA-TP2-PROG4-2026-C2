import {
  BadRequestException,
  Injectable,
  NotFoundException
} from '@nestjs/common';

import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';

import { UsuariosService } from '../usuarios/usuarios.service';
import {
  VisitaPerfil,
  VisitaPerfilDocument
} from './schemas/visita-perfil.schema';

@Injectable()
export class PerfilesService {

  constructor(
    @InjectModel(VisitaPerfil.name)
    private visitaPerfilModel: Model<VisitaPerfilDocument>,

    private usuariosService: UsuariosService
  ) {}

  // Sprint 6: lista de usuarios para el modal de compartir (sin incluir al que consulta).
  async listarUsuarios(usuarioActualId: string) {
    return this.usuariosService.listarActivosPublicos(usuarioActualId);
  }

  // Sprint 5: devuelve los datos públicos de un usuario y registra la visita.
  async obtenerPerfil(perfilId: string, visitanteId: string) {

    // 1. Validar el identificador recibido.
    if (!Types.ObjectId.isValid(perfilId)) {
      throw new BadRequestException(
        'El identificador del usuario no es válido'
      );
    }

    // 2. Buscar al usuario y comprobar que esté habilitado.
    const usuario = await this.usuariosService.buscarPorId(perfilId);

    if (!usuario || !usuario.activo) {
      throw new NotFoundException('No se encontró el usuario');
    }

    // 3. Registrar la visita solo si la hace otra persona.
    if (usuario.id !== visitanteId) {
      await this.visitaPerfilModel.create({
        perfil: usuario._id,
        visitante: new Types.ObjectId(visitanteId)
      });
    }

    // 4. Devolver los datos públicos, sin correo ni contraseña.
    return {
      id: usuario.id,
      nombre: usuario.nombre,
      apellido: usuario.apellido,
      usuario: usuario.usuario,
      fechaNacimiento: usuario.fechaNacimiento,
      descripcion: usuario.descripcion,
      fotoPerfil: usuario.fotoPerfil,
      perfil: usuario.perfil
    };
  }

}
