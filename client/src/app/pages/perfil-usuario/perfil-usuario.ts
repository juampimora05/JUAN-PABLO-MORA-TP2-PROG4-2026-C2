import { ChangeDetectorRef, Component, DestroyRef, OnInit, inject } from '@angular/core';
import { DatePipe } from '@angular/common';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';

import { Navbar } from '../../components/navbar/navbar';
import { AvisoExito } from '../../components/aviso-exito/aviso-exito';
import { ImagenRespaldoDirective } from '../../directives/imagen-respaldo.directive';
import { AuthService } from '../../services/auth';
import { PerfilesService, PerfilPublico } from '../../services/perfiles';
import { PublicacionesService, Publicacion } from '../../services/publicacion';

// Sprint 5: perfil de otro usuario con sus datos y sus últimas 3 publicaciones.
@Component({
  selector: 'app-perfil-usuario',
  imports: [Navbar, AvisoExito, DatePipe, RouterLink, ImagenRespaldoDirective],
  templateUrl: './perfil-usuario.html',
  styleUrls: ['../mi-perfil/mi-perfil.css', './perfil-usuario.css']
})
export class PerfilUsuario implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly cdr = inject(ChangeDetectorRef);
  private readonly destroyRef = inject(DestroyRef);
  private readonly authService = inject(AuthService);
  private readonly perfilesService = inject(PerfilesService);
  private readonly publicacionesService = inject(PublicacionesService);

  usuarioId = '';
  usuario: PerfilPublico | null = null;
  cargando = false;
  error = '';

  publicaciones: Publicacion[] = [];
  cargandoPublicaciones = false;
  errorPublicaciones = '';

  // Estado de la baja lógica que puede hacer el administrador.
  publicacionAEliminar = '';
  eliminando = false;
  errorEliminacion = '';
  avisoExito = '';

  get esAdministrador(): boolean {
    return this.authService.esAdministrador();
  }

  get nombreCompleto(): string {
    return this.usuario ? `${this.usuario.nombre} ${this.usuario.apellido}` : '';
  }

  get iniciales(): string {
    if (!this.usuario) return '';
    return (this.usuario.nombre.charAt(0) + this.usuario.apellido.charAt(0)).toUpperCase();
  }

  ngOnInit(): void {
    // Se escucha el parámetro para poder pasar de un perfil a otro sin recargar.
    this.route.paramMap
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe(parametros => {
        const id = parametros.get('id') ?? '';

        // Si el usuario abre su propio perfil, se lo lleva a Mi Perfil.
        if (id && id === this.authService.obtenerUsuarioId()) {
          this.router.navigate(['/mi-perfil'], { replaceUrl: true });
          return;
        }

        this.usuarioId = id;
        this.cargarPerfil();
        this.cargarPublicaciones();
      });
  }

  cargarPerfil(): void {
    this.cargando = true;
    this.error = '';
    this.usuario = null;

    this.perfilesService.obtener(this.usuarioId).subscribe({
      next: ({ usuario }) => {
        this.usuario = usuario;
        this.cargando = false;
        this.cdr.markForCheck();
      },
      error: (respuesta) => {
        this.cargando = false;
        this.error = respuesta.status === 404 || respuesta.status === 400
          ? 'El usuario que buscás no existe o fue deshabilitado.'
          : 'No se pudo cargar el perfil. Intentá nuevamente.';
        this.cdr.markForCheck();
      }
    });
  }

  cargarPublicaciones(): void {
    this.cargandoPublicaciones = true;
    this.errorPublicaciones = '';

    this.publicacionesService.listarDeUsuario(this.usuarioId, 3).subscribe({
      next: (respuesta) => {
        this.publicaciones = respuesta.publicaciones;
        this.cargandoPublicaciones = false;
        this.cdr.markForCheck();
      },
      error: () => {
        this.cargandoPublicaciones = false;
        this.errorPublicaciones = 'No se pudieron cargar las publicaciones.';
        this.cdr.markForCheck();
      }
    });
  }

  verDetalle(publicacionId: string): void {
    this.router.navigate(['/publicacion', publicacionId]);
  }

  solicitarEliminacion(publicacionId: string): void {
    this.publicacionAEliminar = publicacionId;
    this.errorEliminacion = '';
  }

  cancelarEliminacion(): void {
    if (this.eliminando) return;
    this.publicacionAEliminar = '';
    this.errorEliminacion = '';
  }

  eliminarPublicacion(publicacionId: string): void {
    if (this.eliminando) return;
    this.eliminando = true;
    this.errorEliminacion = '';

    this.publicacionesService.eliminar(publicacionId).subscribe({
      next: () => {
        this.eliminando = false;
        this.publicacionAEliminar = '';
        this.avisoExito = 'Publicación dada de baja correctamente.';
        // Se vuelve a pedir el listado para mostrar otra vez las 3 últimas.
        this.cargarPublicaciones();
        this.cdr.markForCheck();
      },
      error: (respuesta) => {
        this.eliminando = false;
        this.errorEliminacion = respuesta.status === 403
          ? 'No tenés permiso para eliminar esta publicación.'
          : 'No se pudo eliminar la publicación.';
        this.cdr.markForCheck();
      }
    });
  }
}
