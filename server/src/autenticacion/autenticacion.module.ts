import { Module } from '@nestjs/common';
import { JwtModule } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';
import { MongooseModule } from '@nestjs/mongoose';

import { AutenticacionController } from './autenticacion.controller';
import { AutenticacionService } from './autenticacion.service';

import { UsuariosModule } from '../usuarios/usuarios.module';
import { CloudinaryModule } from '../cloudinary/cloudinary.module';
import { JwtAuthGuard } from './guards/jwt-auth.guard';
import { Ingreso, IngresoSchema } from './schemas/ingreso.schema';

@Module({
  imports: [
    UsuariosModule,
    CloudinaryModule,

    // Sprint 5: colección donde se registran los logins.
    MongooseModule.forFeature([
      { name: Ingreso.name, schema: IngresoSchema }
    ]),

    JwtModule.registerAsync({
      inject: [ConfigService],

      useFactory: (configService: ConfigService) => {

        const secret = configService.get<string>('JWT_SECRET');

        if (!secret) {
          throw new Error('Falta configurar JWT_SECRET');
        }

        return {
          secret,
          signOptions: {
            expiresIn: '15m' as const
          }
        };
      }
    })
  ],
  controllers: [AutenticacionController],
  providers: [AutenticacionService, JwtAuthGuard],
  exports: [JwtModule, JwtAuthGuard]
})
export class AutenticacionModule {}
