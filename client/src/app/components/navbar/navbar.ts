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

  get esAdministrador(): boolean {
    return this.authService.esAdministrador();
  }

  cerrarSesion(): void {

    // Eliminar el JWT guardado.
    this.authService.cerrarSesion();

    // Volver a la pantalla de Login.
    this.router.navigate(['/login']);

  }

}
