import { AfterViewInit, Directive, ElementRef } from '@angular/core';

// Se aplica al textarea de edición que se crea mediante @if.
@Directive({ selector: '[appAutoFoco]', standalone: true })
export class AutoFocoDirective implements AfterViewInit {
  constructor(private readonly elemento: ElementRef<HTMLTextAreaElement>) {}

  ngAfterViewInit(): void {
    // Aplazamos el foco hasta terminar el renderizado del nuevo control.
    queueMicrotask(() => this.elemento.nativeElement.focus());
  }
}
