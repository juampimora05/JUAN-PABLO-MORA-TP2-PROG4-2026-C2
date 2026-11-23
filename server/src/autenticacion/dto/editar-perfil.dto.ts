import { IsDateString, IsEmail, IsNotEmpty, IsString, MaxLength } from 'class-validator';

// El usuario NO puede actualizar perfil, activo, contrasena o ID por esta ruta.
export class EditarPerfilDto {
  @IsString() @IsNotEmpty() @MaxLength(80)
  nombre: string;

  @IsString() @IsNotEmpty() @MaxLength(80)
  apellido: string;

  @IsEmail()
  correo: string;

  @IsString() @IsNotEmpty() @MaxLength(50)
  usuario: string;

  @IsDateString()
  fechaNacimiento: string;

  @IsString() @MaxLength(500)
  descripcion: string;
}
