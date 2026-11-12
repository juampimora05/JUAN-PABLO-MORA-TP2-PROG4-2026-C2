import {
  Component,
  OnInit,
  ChangeDetectorRef,
  inject
} from '@angular/core';

import { DatePipe } from '@angular/common';
import { Router } from '@angular/router';

import { Navbar } from '../../components/navbar/navbar';

import {
  AuthService,
  UsuarioRegistrado
} from '../../services/auth';

@Component({
  selector: 'app-mi-perfil',
  imports: [Navbar, DatePipe],
  templateUrl: './mi-perfil.html',
  styleUrl: './mi-perfil.css'
})
export class MiPerfil implements OnInit {

  private authService = inject(AuthService);
  private router = inject(Router);
  private cdr = inject(ChangeDetectorRef);

  usuario: UsuarioRegistrado | null = null;

  cargando = false;
  error = '';

  ngOnInit(): void {
    this.cargarPerfil();
  }

  cargarPerfil(): void {

    this.cargando = true;
    this.error = '';

    this.authService.obtenerMiPerfil().subscribe({

      next: (respuesta) => {

        this.usuario = respuesta.usuario;
        this.cargando = false;

        this.cdr.markForCheck();
      },

      error: (error) => {

        console.error(
          'Error al obtener el perfil:',
          error
        );

        this.cargando = false;

        if (error.status === 401) {

          this.authService.cerrarSesion();
          this.router.navigate(['/login']);
          return;
        }

        this.error = 'No se pudo cargar tu perfil.';

        this.cdr.markForCheck();
      }

    });
  }

  get nombreCompleto(): string {

    if (!this.usuario) {
      return '';
    }

    return `${this.usuario.nombre} ${this.usuario.apellido}`;
  }

  get iniciales(): string {

    if (!this.usuario) {
      return '';
    }

    return (
      this.usuario.nombre.charAt(0) +
      this.usuario.apellido.charAt(0)
    ).toUpperCase();
  }

}
