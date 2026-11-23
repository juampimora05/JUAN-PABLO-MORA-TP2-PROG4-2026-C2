import {
  Component,
  OnInit,
  ChangeDetectorRef,
  inject
} from '@angular/core';

import { DatePipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { PerfilEdicionService } from '../../services/perfil-edicion';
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
  imports: [Navbar, DatePipe, FormsModule],
  templateUrl: './mi-perfil.html',
  styleUrl: './mi-perfil.css'
})
export class MiPerfil implements OnInit {

  private authService = inject(AuthService);
  private router = inject(Router);
  private cdr = inject(ChangeDetectorRef);
  private publicacionesService = inject(PublicacionesService);
  private perfilEdicionService = inject(PerfilEdicionService);

  misPublicaciones: Publicacion[] = [];

  cargandoPublicaciones = false;
  errorPublicaciones = '';


  usuario: UsuarioRegistrado | null = null;

  cargando = false;
  error = '';

  editandoPerfil = false;
  guardandoPerfil = false;
  exitoPerfil = '';
  errorEdicionPerfil = '';
  formularioPerfil = {
    nombre: '', apellido: '', correo: '', usuario: '',
    fechaNacimiento: '', descripcion: ''
  };
  nuevaFoto: File | null = null;

  abrirEdicionPerfil(): void {
    if (!this.usuario) return;
    this.formularioPerfil = {
      nombre: this.usuario.nombre,
      apellido: this.usuario.apellido,
      correo: this.usuario.correo,
      usuario: this.usuario.usuario,
      fechaNacimiento: this.usuario.fechaNacimiento?.slice(0, 10) ?? '',
      descripcion: this.usuario.descripcion ?? ''
    };
    this.nuevaFoto = null;
    this.errorEdicionPerfil = '';
    this.exitoPerfil = '';
    this.editandoPerfil = true;
  }

  cancelarEdicionPerfil(): void {
    if (this.guardandoPerfil) return;
    this.editandoPerfil = false;
    this.nuevaFoto = null;
    this.errorEdicionPerfil = '';
  }

  seleccionarFotoPerfil(evento: Event): void {
    const entrada = evento.target as HTMLInputElement;
    const foto = entrada.files?.[0] ?? null;
    if (!foto) { this.nuevaFoto = null; return; }
    const permitidos = ['image/jpeg', 'image/png', 'image/webp'];
    if (!permitidos.includes(foto.type) || foto.size > 2 * 1024 * 1024) {
      this.errorEdicionPerfil = 'Elegí una imagen JPG, PNG o WebP de hasta 2 MB.';
      entrada.value = '';
      this.nuevaFoto = null;
      return;
    }
    this.errorEdicionPerfil = '';
    this.nuevaFoto = foto;
  }

  guardarPerfil(): void {
    if (this.guardandoPerfil || !this.usuario) return;
    const f = this.formularioPerfil;
    if (!f.nombre.trim() || !f.apellido.trim() || !f.correo.trim() ||
        !f.usuario.trim() || !f.fechaNacimiento) {
      this.errorEdicionPerfil = 'Completá los campos obligatorios.';
      return;
    }
    const datos = new FormData();
    datos.append('nombre', f.nombre.trim());
    datos.append('apellido', f.apellido.trim());
    datos.append('correo', f.correo.trim());
    datos.append('usuario', f.usuario.trim());
    datos.append('fechaNacimiento', f.fechaNacimiento);
    datos.append('descripcion', f.descripcion.trim());
    if (this.nuevaFoto) datos.append('fotoPerfil', this.nuevaFoto);

    this.guardandoPerfil = true;
    this.errorEdicionPerfil = '';
    this.perfilEdicionService.actualizar(datos).subscribe({
      next: ({ usuario }) => {
        this.usuario = usuario;
        this.editandoPerfil = false;
        this.nuevaFoto = null;
        this.guardandoPerfil = false;
        this.exitoPerfil = 'Tu perfil se actualizó correctamente.';
        this.cdr.markForCheck();
      },
      error: (error) => {
        this.guardandoPerfil = false;
        this.errorEdicionPerfil = error.status === 409
          ? 'El correo o el nombre de usuario ya está en uso.'
          : (typeof error.error?.message === 'string'
            ? error.error.message
            : 'No se pudo actualizar el perfil. Intentá nuevamente.');
        this.cdr.markForCheck();
      }
    });
  }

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
