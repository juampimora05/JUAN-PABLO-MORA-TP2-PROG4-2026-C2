
import {
  Body,
  Controller,
  HttpCode,
  Post,
  Put,
  UploadedFile,
  UseInterceptors,
  Get,
  Req,
  UseGuards
} from '@nestjs/common';

import { FileInterceptor } from '@nestjs/platform-express';

import { AutenticacionService } from './autenticacion.service';
import { RegistroDto } from './dto/registro.dto';
import { LoginDto } from './dto/login.dto';
import { EditarPerfilDto } from './dto/editar-perfil.dto';

import { JwtAuthGuard } from './guards/jwt-auth.guard';
import type { RequestAutenticado } from './guards/jwt-auth.guard';

@Controller('autenticacion')
export class AutenticacionController {

  constructor(
    private autenticacionService: AutenticacionService
  ) {}

  @Post('registro')
  @UseInterceptors(
    FileInterceptor('fotoPerfil', {
      limits: {
        fileSize: 2 * 1024 * 1024,
        files: 1
      }
    })
  )
  registrar(
    @Body() datos: RegistroDto,
    @UploadedFile() foto?: Express.Multer.File
  ) {
    return this.autenticacionService.registrar(datos, foto);
  }

  
  @Post('login')
  @HttpCode(200)
  login(@Body() datos: LoginDto) {
    return this.autenticacionService.login(datos);
  }


  @Get('mi-sesion')
  @UseGuards(JwtAuthGuard)
  miSesion(@Req() request: RequestAutenticado) {

    return {
      mensaje: 'Token válido',
      usuario: request.usuarioActual
    };

  }


  // Sprint 3: comprobar que el JWT recibido sigue siendo válido.
  @Post('autorizar')
  @HttpCode(200)
  @UseGuards(JwtAuthGuard)
  async autorizar(@Req() request: RequestAutenticado) {
    // El guard verifica firma, vencimiento y usuario activo.
    const usuarioId = request.usuarioActual!.id;
    const usuario = await this.autenticacionService.obtenerMiPerfil(usuarioId);

    return {
      mensaje: 'Token válido',
      usuario
    };
  }

  // Sprint 3: generar otro JWT de 15 minutos mientras el actual siga vigente.
  @Post('refrescar')
  @HttpCode(200)
  @UseGuards(JwtAuthGuard)
  async refrescar(@Req() request: RequestAutenticado) {
    const usuarioId = request.usuarioActual!.id;
    return this.autenticacionService.refrescarToken(usuarioId);
  }


  @Put('mi-perfil')
  @UseGuards(JwtAuthGuard)
  @UseInterceptors(FileInterceptor('fotoPerfil', {
    limits: { fileSize: 2 * 1024 * 1024, files: 1 }
  }))
  async editarMiPerfil(
    @Req() request: RequestAutenticado,
    @Body() datos: EditarPerfilDto,
    @UploadedFile() foto?: Express.Multer.File
  ) {
    const usuarioId = request.usuarioActual!.id;
    const usuario = await this.autenticacionService.editarMiPerfil(usuarioId, datos, foto);
    return { mensaje: 'Perfil actualizado correctamente', usuario };
  }

  @Get('mi-perfil')
  @UseGuards(JwtAuthGuard)
  async obtenerMiPerfil(
    @Req() request: RequestAutenticado
  ) {

    const usuarioId = request.usuarioActual!.id;

    const usuario = await this.autenticacionService.obtenerMiPerfil(
      usuarioId
    );

    return {
      mensaje: 'Perfil obtenido correctamente',
      usuario
    };
  }




}
