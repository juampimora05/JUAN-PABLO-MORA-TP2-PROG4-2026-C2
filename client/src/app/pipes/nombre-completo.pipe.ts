import { Pipe, PipeTransform } from '@angular/core';

// Convertimos los datos del autor en un nombre legible y seguro ante datos faltantes.
interface PersonaConNombre {
  nombre?: string | null;
  apellido?: string | null;
}

@Pipe({ name: 'nombreCompleto', standalone: true, pure: true })
export class NombreCompletoPipe implements PipeTransform {
  transform(persona: PersonaConNombre | null | undefined): string {
    const nombre = persona?.nombre?.trim() ?? '';
    const apellido = persona?.apellido?.trim() ?? '';
    return [nombre, apellido].filter(Boolean).join(' ') || 'Usuario de Picala';
  }
}
