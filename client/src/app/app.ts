import { Component, inject } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { AuthService } from './services/auth';

@Component({
  selector: 'app-root',
  imports: [RouterOutlet],
  templateUrl: './app.html',
  styleUrl: './app.css'
})
export class App {
  // Se lee directamente desde la plantilla: signals mantienen el modal actualizado.
  readonly auth = inject(AuthService);

  constructor() {
    // Al recargar la aplicación, reconstruimos los tiempos del JWT almacenado.
    this.auth.iniciarMonitorSesion();
  }
}
