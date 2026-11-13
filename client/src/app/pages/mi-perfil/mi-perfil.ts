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


import {
  PublicacionesService,
  Publicacion,
  Comentario
} from '../../services/publicacion';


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
  private publicacionesService = inject(PublicacionesService);

  misPublicaciones: Publicacion[] = [];

  cargandoPublicaciones = false;
  errorPublicaciones = '';


  usuario: UsuarioRegistrado | null = null;

  cargando = false;
  error = '';

  comentariosPorPublicacion: Record<string, Comentario[]> = {};
  erroresComentarios: Record<string, string> = {};
  comentariosCargando = new Set<string>();


  ngOnInit(): void {
    this.cargarPerfil();
    this.cargarMisPublicaciones();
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


  cargarMisPublicaciones(): void {

    this.cargandoPublicaciones = true;
    this.errorPublicaciones = '';

    this.publicacionesService.listarMisUltimas().subscribe({

      next: (respuesta) => {

        this.misPublicaciones = respuesta.publicaciones;

        this.cargandoPublicaciones = false;

        // Consultar los comentarios de las tres publicaciones.
        for (const publicacion of this.misPublicaciones) {
          this.cargarComentariosPerfil(publicacion._id);
        }

        this.cdr.markForCheck();
      },

      error: (error) => {

        console.error(
          'Error al cargar mis publicaciones:',
          error
        );

        this.cargandoPublicaciones = false;

        if (error.status === 401) {

          this.authService.cerrarSesion();
          this.router.navigate(['/login']);

          return;
        }

        this.errorPublicaciones =
          'No se pudieron cargar tus publicaciones.';

        this.cdr.markForCheck();
      }
    });
  }

  cargarComentariosPerfil(publicacionId: string): void {

    this.comentariosCargando.add(publicacionId);
    this.erroresComentarios[publicacionId] = '';

    this.publicacionesService
      .listarComentarios(publicacionId)
      .subscribe({

        next: (respuesta) => {

          this.comentariosPorPublicacion[publicacionId] =
            respuesta.comentarios;

          this.comentariosCargando.delete(publicacionId);
          this.cdr.markForCheck();
        },

        error: (error) => {

          console.error(
            'Error al cargar comentarios del perfil:',
            error
          );

          this.erroresComentarios[publicacionId] =
            'No se pudieron cargar los comentarios.';

          this.comentariosCargando.delete(publicacionId);
          this.cdr.markForCheck();
        }
      });
  }


}
