import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { MongooseModule } from '@nestjs/mongoose';

import { AppController } from './app.controller';
import { AppService } from './app.service';

import { UsuariosModule } from './usuarios/usuarios.module';
import { AutenticacionModule } from './autenticacion/autenticacion.module';
import { PublicacionesModule } from './publicaciones/publicaciones.module';
import { CloudinaryModule } from './cloudinary/cloudinary.module';
import { ComentariosModule } from './comentarios/comentarios.module';
import { EstadisticasModule } from './estadisticas/estadisticas.module';
import { PerfilesModule } from './perfiles/perfiles.module';


@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true
    }),

    MongooseModule.forRootAsync({
      inject: [ConfigService],
      useFactory: (config: ConfigService) => {
        const uri = config.get<string>('MONGODB_URI');

        if (!uri) {
          throw new Error('Falta configurar MONGODB_URI');
        }

        return { uri };
      }
    }),

    UsuariosModule,
    AutenticacionModule,
    PublicacionesModule,
    CloudinaryModule,
    ComentariosModule,
    EstadisticasModule,
    PerfilesModule
  ],
  controllers: [AppController],
  providers: [AppService]
})
export class AppModule {}
