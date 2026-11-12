
import {
  Body,
  Controller,
  HttpCode,
  Post,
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
