import {
  Body, Controller, Delete, Get, HttpCode, Param, Post, Req,
  UploadedFile, UseGuards, UseInterceptors
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { JwtAuthGuard } from '../autenticacion/guards/jwt-auth.guard';
import type { RequestAutenticado } from '../autenticacion/guards/jwt-auth.guard';
import { AdministradorGuard } from './guards/administrador.guard';
import { CrearUsuarioAdminDto } from './dto/crear-usuario-admin.dto';
import { UsuariosService } from './usuarios.service';

@Controller('usuarios')
@UseGuards(JwtAuthGuard, AdministradorGuard)
export class UsuariosController {
  constructor(private readonly usuariosService: UsuariosService) {}

  @Get()
  listar() {
    return this.usuariosService.listarParaAdministrador();
  }

  @Post()
  @UseInterceptors(FileInterceptor('fotoPerfil'))
  crear(
    @Body() datos: CrearUsuarioAdminDto,
    @UploadedFile() foto?: Express.Multer.File
  ) {
    return this.usuariosService.crearDesdeAdministracion(datos, foto);
  }

  @Delete(':id')
  @HttpCode(200)
  deshabilitar(@Param('id') id: string, @Req() req: RequestAutenticado) {
    return this.usuariosService.cambiarEstadoDesdeAdministracion(
      id, false, req.usuarioActual!.id
    );
  }

  @Post(':id/habilitar')
  @HttpCode(200)
  habilitar(@Param('id') id: string, @Req() req: RequestAutenticado) {
    return this.usuariosService.cambiarEstadoDesdeAdministracion(
      id, true, req.usuarioActual!.id
    );
  }
}
