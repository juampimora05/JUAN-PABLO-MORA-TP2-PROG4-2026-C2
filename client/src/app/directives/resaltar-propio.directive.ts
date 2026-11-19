import { Directive, Input } from '@angular/core';

// Agrega una clase al comentario si pertenece al usuario autenticado.
@Directive({
  selector: '[appResaltarPropio]',
  standalone: true,
  host: { '[class.comentario-propio]': 'esPropio' }
})
export class ResaltarPropioDirective {
  @Input('appResaltarPropio') esPropio = false;
}
