import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { Publicacion, PublicacionSchema } from '../publicaciones/schemas/publicacion.schema';
import { Comentario, ComentarioSchema } from '../comentarios/schemas/comentario.schema';
import { Ingreso, IngresoSchema } from '../autenticacion/schemas/ingreso.schema';
import { VisitaPerfil, VisitaPerfilSchema } from '../perfiles/schemas/visita-perfil.schema';
import { MeGustaRegistro, MeGustaRegistroSchema } from '../publicaciones/schemas/me-gusta-registro.schema';
import { AutenticacionModule } from '../autenticacion/autenticacion.module';
import { UsuariosModule } from '../usuarios/usuarios.module';
import { EstadisticasService } from './estadisticas.service';
import { EstadisticasController } from './estadisticas.controller';

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: Publicacion.name, schema: PublicacionSchema },
      { name: Comentario.name, schema: ComentarioSchema },
      { name: Ingreso.name, schema: IngresoSchema },
      { name: VisitaPerfil.name, schema: VisitaPerfilSchema },
      { name: MeGustaRegistro.name, schema: MeGustaRegistroSchema }
    ]),
    AutenticacionModule,
    UsuariosModule
  ],
  providers: [EstadisticasService],
  controllers: [EstadisticasController]
})
export class EstadisticasModule {}
