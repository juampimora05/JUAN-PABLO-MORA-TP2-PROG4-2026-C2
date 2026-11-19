import { Directive, ElementRef, HostListener, Input, Renderer2 } from '@angular/core';

// Evita un avatar roto si falla la URL alojada en Cloudinary.
@Directive({ selector: 'img[appImagenRespaldo]', standalone: true })
export class ImagenRespaldoDirective {
  @Input() appImagenRespaldo = 'Foto de perfil no disponible';
  private reemplazada = false;

  constructor(
    private readonly imagen: ElementRef<HTMLImageElement>,
    private readonly renderer: Renderer2
  ) {}

  @HostListener('error')
  alFallarCarga(): void {
    if (this.reemplazada) return; // Evita bucles si falla la imagen de respaldo.
    this.reemplazada = true;
    const svg = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 80 80">'
      + '<rect width="80" height="80" rx="40" fill="#163455"/>'
      + '<circle cx="40" cy="30" r="13" fill="#7bd7b7"/>'
      + '<path d="M15 70c1-17 12-26 25-26s24 9 25 26" fill="#7bd7b7"/>'
      + '</svg>';
    this.renderer.setAttribute(this.imagen.nativeElement, 'src',
      'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg));
    this.renderer.setAttribute(this.imagen.nativeElement, 'alt', this.appImagenRespaldo);
  }
}
