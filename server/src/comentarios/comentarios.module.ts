
import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';

import {
  Comentario,
  ComentarioSchema
} from './schemas/comentario.schema';

import {
  Publicacion,
  PublicacionSchema
} from '../publicaciones/schemas/publicacion.schema';

import { AutenticacionModule } from '../autenticacion/autenticacion.module';
import { UsuariosModule } from '../usuarios/usuarios.module';

import { ComentariosController } from './comentarios.controller';
import { ComentariosService } from './comentarios.service';

@Module({
  imports: [
    MongooseModule.forFeature([
      {
        name: Comentario.name,
        schema: ComentarioSchema
      },
      {
        name: Publicacion.name,
        schema: PublicacionSchema
      }
    ]),
    AutenticacionModule,
    UsuariosModule
  ],
  controllers: [ComentariosController],
  providers: [ComentariosService]
})
export class ComentariosModule {}
