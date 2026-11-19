import { Pipe, PipeTransform } from '@angular/core';

// 24 -> '24'; 1200 -> '1,2 mil'. No altera el contador real.
@Pipe({ name: 'cantidadCompacta', standalone: true, pure: true })
export class CantidadCompactaPipe implements PipeTransform {
  private readonly formateador = new Intl.NumberFormat('es-AR', {
    notation: 'compact',
    maximumFractionDigits: 1
  });

  transform(cantidad: number | null | undefined): string {
    if (typeof cantidad !== 'number' || !Number.isFinite(cantidad)) {
      return '0';
    }
    return this.formateador.format(Math.max(0, cantidad));
  }
}
