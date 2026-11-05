
import {
  Body,
  Controller,
  HttpCode,
  Post,
  UploadedFile,
  UseInterceptors
} from '@nestjs/common';

import { FileInterceptor } from '@nestjs/platform-express';

import { AutenticacionService } from './autenticacion.service';
import { RegistroDto } from './dto/registro.dto';
import { LoginDto } from './dto/login.dto';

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


}
