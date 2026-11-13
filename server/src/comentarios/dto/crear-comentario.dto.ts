import {
  IsNotEmpty,
  IsString,
  MaxLength
} from 'class-validator';

import { Transform } from 'class-transformer';

export class CrearComentarioDto {

  @Transform(({ value }) =>
    typeof value === 'string' ? value.trim() : value
  )
  @IsString()
  @IsNotEmpty()
  @MaxLength(1000)
  contenido: string;

}
