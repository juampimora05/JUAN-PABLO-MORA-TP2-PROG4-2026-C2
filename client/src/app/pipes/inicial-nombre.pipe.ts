import { Pipe, PipeTransform } from '@angular/core';

// Mostramos una inicial cuando el perfil no tiene fotografía.
@Pipe({ name: 'inicialNombre', standalone: true, pure: true })
export class InicialNombrePipe implements PipeTransform {
  transform(nombre: string | null | undefined): string {
    const limpio = (nombre ?? '').trim();
    return limpio ? Array.from(limpio)[0].toLocaleUpperCase('es-AR') : '?';
  }
}
