import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';

import { PerfilesController } from './perfiles.controller';
import { PerfilesService } from './perfiles.service';

import {
  VisitaPerfil,
  VisitaPerfilSchema
} from './schemas/visita-perfil.schema';

import { UsuariosModule } from '../usuarios/usuarios.module';
import { AutenticacionModule } from '../autenticacion/autenticacion.module';

@Module({
  imports: [
    MongooseModule.forFeature([
      {
        name: VisitaPerfil.name,
        schema: VisitaPerfilSchema
      }
    ]),
    UsuariosModule,
    AutenticacionModule
  ],
  controllers: [PerfilesController],
  providers: [PerfilesService]
})
export class PerfilesModule {}
