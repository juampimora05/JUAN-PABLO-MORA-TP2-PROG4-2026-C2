import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';

import { PublicacionesController } from './publicaciones.controller';
import { PublicacionesService } from './publicaciones.service';

import {
  Publicacion,
  PublicacionSchema
} from './schemas/publicacion.schema';
import {
  MeGustaRegistro,
  MeGustaRegistroSchema
} from './schemas/me-gusta-registro.schema';

import { UsuariosModule } from '../usuarios/usuarios.module';
import { AutenticacionModule } from '../autenticacion/autenticacion.module';

import { CloudinaryModule } from '../cloudinary/cloudinary.module';

@Module({
  imports: [
    MongooseModule.forFeature([
      {
        name: Publicacion.name,
        schema: PublicacionSchema
      },
      {
        name: MeGustaRegistro.name,
        schema: MeGustaRegistroSchema
      }
    ]),
    UsuariosModule,
    AutenticacionModule,
    CloudinaryModule
  ],
  controllers: [PublicacionesController],
  providers: [PublicacionesService]
})
export class PublicacionesModule {}
