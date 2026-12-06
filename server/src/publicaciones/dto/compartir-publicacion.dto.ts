import { IsMongoId, IsNotEmpty } from 'class-validator';

// Sprint 6: el emisor sale del token; en el body solo viaja el receptor.
export class CompartirPublicacionDto {

  @IsNotEmpty({ message: 'Debés elegir un usuario' })
  @IsMongoId({ message: 'El usuario elegido no es válido' })
  receptorId: string;

}
