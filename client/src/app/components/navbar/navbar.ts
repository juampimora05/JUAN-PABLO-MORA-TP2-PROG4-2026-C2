import { Component, inject } from '@angular/core';
import {
  Router,
  RouterLink,
  RouterLinkActive
} from '@angular/router';

import { AuthService } from '../../services/auth';

@Component({
  selector: 'app-navbar',
  imports: [RouterLink, RouterLinkActive],
  templateUrl: './navbar.html',
  styleUrl: './navbar.css'
})
export class Navbar {

  private authService = inject(AuthService);
  private router = inject(Router);

  cerrarSesion(): void {

    // Eliminar el JWT guardado.
    this.authService.cerrarSesion();

    // Volver a la ruta principal para mostrar la pantalla de carga antes del Login.
    void this.router.navigateByUrl('/', { replaceUrl: true });

  }

}
