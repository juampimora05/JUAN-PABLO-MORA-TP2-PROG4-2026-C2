import {
  Injectable,
  ConflictException
} from '@nestjs/common';

import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';

import {
  Usuario,
  UsuarioDocument
} from './schemas/usuario.schema';

@Injectable()
export class UsuariosService {

  constructor(
    @InjectModel(Usuario.name)
    private usuarioModel: Model<UsuarioDocument>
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



}
