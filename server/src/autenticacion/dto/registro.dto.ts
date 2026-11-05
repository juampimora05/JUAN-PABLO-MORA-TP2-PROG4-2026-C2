import {
  IsEmail,
  IsNotEmpty,
  IsString,
  IsDateString,
  Matches,
  MinLength
} from 'class-validator';

export class RegistroDto {

  @IsString()
  @IsNotEmpty()
  nombre: string;

  @IsString()
  @IsNotEmpty()
  apellido: string;

  @IsEmail()
  correo: string;

  @IsString()
  @IsNotEmpty()
  usuario: string;

  @IsString()
  @MinLength(8)
  @Matches(/^(?=.*[A-Z])(?=.*\d).{8,}$/, {
    message:
      'La contraseña debe tener una mayúscula y un número'
  })
  contrasena: string;

  @IsString()
  @IsNotEmpty()
  repetirContrasena: string;

  @IsDateString()
  fechaNacimiento: string;

  @IsString()
  @IsNotEmpty()
  descripcion: string;

}
