import { Directive, ElementRef, EventEmitter, OnDestroy, OnInit, Output, inject } from '@angular/core';

// Sprint 5: emite un evento cuando el elemento centinela entra en pantalla.
@Directive({ selector: '[appScrollInfinito]', standalone: true })
export class ScrollInfinitoDirective implements OnInit, OnDestroy {
  private readonly elemento = inject(ElementRef<HTMLElement>);
  private observador: IntersectionObserver | null = null;

  @Output() alcanzado = new EventEmitter<void>();

  ngOnInit(): void {
    // rootMargin adelanta la carga 300px antes de llegar al final.
    this.observador = new IntersectionObserver(entradas => {
      if (entradas.some(entrada => entrada.isIntersecting)) {
        this.alcanzado.emit();
      }
    }, { rootMargin: '300px 0px' });

    this.observador.observe(this.elemento.nativeElement);
  }

  ngOnDestroy(): void {
    // Se libera el observador al quitar el centinela del DOM.
    this.observador?.disconnect();
  }
}
