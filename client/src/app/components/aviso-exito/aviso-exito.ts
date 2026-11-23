import { Component, EventEmitter, Input, Output } from '@angular/core';

@Component({
  selector: 'app-aviso-exito',
  standalone: true,
  template: `
    @if (mensaje) {
      <div class="aviso-exito" role="status" aria-live="polite">
        <span>{{ mensaje }}</span>
        <button type="button" (click)="cerrar.emit()" aria-label="Cerrar aviso de éxito">Cerrar</button>
      </div>
    }
  `,
  styles: [`
    .aviso-exito { position: fixed; right: 18px; bottom: 22px; z-index: 1100;
      max-width: min(400px, calc(100vw - 36px)); padding: 14px 18px;
      display: flex; align-items: center; justify-content: space-between; gap: 18px;
      color: #dcfff2; background: #123b38; border: 1px solid #62dab0;
      border-radius: 12px; box-shadow: 0 10px 32px rgba(0,0,0,.32); }
    button { color: #b6ffe0; font: inherit; border: 0; background: transparent;
      text-decoration: underline; cursor: pointer; }
  `]
})
export class AvisoExito {
  @Input() mensaje = '';
  @Output() cerrar = new EventEmitter<void>();
}
