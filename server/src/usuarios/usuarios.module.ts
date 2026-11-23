import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { JwtModule } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';
import { CloudinaryModule } from '../cloudinary/cloudinary.module';
import { JwtAuthGuard } from '../autenticacion/guards/jwt-auth.guard';
import { AdministradorGuard } from './guards/administrador.guard';

import { UsuariosController } from './usuarios.controller';
import { UsuariosService } from './usuarios.service';
import { Usuario, UsuarioSchema } from './schemas/usuario.schema';

@Module({
  imports: [
    CloudinaryModule,
    // Configuración JWT idéntica a la usada en AutenticacionModule.
    // La importamos aquí para evitar una dependencia circular entre módulos.
    JwtModule.registerAsync({
      inject: [ConfigService],
      useFactory: (config: ConfigService) => {
        const secret = config.get<string>('JWT_SECRET');
        if (!secret) throw new Error('Falta configurar JWT_SECRET');
        return { secret };
      }
    }),
    MongooseModule.forFeature([
      {
        name: Usuario.name,
        schema: UsuarioSchema
      }
    ])
  ],
  controllers: [UsuariosController],
  providers: [UsuariosService, JwtAuthGuard, AdministradorGuard],
  exports: [UsuariosService]
})
export class UsuariosModule {}
