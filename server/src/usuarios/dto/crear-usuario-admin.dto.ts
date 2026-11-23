import { IsIn } from 'class-validator';
import { RegistroDto } from '../../autenticacion/dto/registro.dto';

/** Contiene los mismos campos y validaciones del registro público más el rol. */
export class CrearUsuarioAdminDto extends RegistroDto {
  @IsIn(['usuario', 'administrador'])
  perfil: 'usuario' | 'administrador';
}
