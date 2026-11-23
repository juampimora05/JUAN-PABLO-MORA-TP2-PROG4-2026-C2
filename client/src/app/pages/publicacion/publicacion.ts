import { Component, OnInit, ChangeDetectorRef, inject } from '@angular/core';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { Navbar } from '../../components/navbar/navbar';
import { AvisoExito } from '../../components/aviso-exito/aviso-exito';
import { PublicacionCard } from '../../components/publicacion-card/publicacion-card';
import { AuthService } from '../../services/auth';
import { Publicacion, Comentario, PublicacionesService } from '../../services/publicacion';

@Component({
  selector: 'app-publicacion-detalle',
  standalone: true,
  imports: [Navbar, PublicacionCard, RouterLink, AvisoExito],
  templateUrl: './publicacion.html',
  styleUrl: './publicacion.css'
})
export class PublicacionDetalle implements OnInit {
  private route = inject(ActivatedRoute);
  private router = inject(Router);
  private cdr = inject(ChangeDetectorRef);
  private publicacionesService = inject(PublicacionesService);
  private authService = inject(AuthService);

  publicacion: Publicacion | null = null;
  cargando = true;
  error = '';
  actualizandoMeGusta = false;
  comentarios: Comentario[] = [];
  comentariosCargando = false;
  cargandoMasComentarios = false;
  hayMasComentarios = false;
  readonly comentariosPorPagina = 5;
  // Registros recibidos del GET; no incluye el comentario recién creado localmente.
  offsetComentariosServidor = 0;
  comentariosCargados = false;
  comentariosEnviando = false;
  textoComentario = '';
  errorComentarios = '';
  comentarioEnEdicionId = '';
  textoEdicionComentario = '';
  guardandoEdicionComentario = false;
  errorEdicionComentario = '';
  avisoEdicionComentario = '';

  get usuarioActualId(): string { return this.authService.obtenerUsuarioId() ?? ''; }

  iniciarEdicionComentario(comentario: Comentario): void {
    if (!this.usuarioActualId || comentario.autor?._id !== this.usuarioActualId) return;
    this.comentarioEnEdicionId = comentario._id;
    this.textoEdicionComentario = comentario.contenido;
    this.errorEdicionComentario = '';
  }

  cancelarEdicionComentario(): void {
    if (this.guardandoEdicionComentario) return;
    this.comentarioEnEdicionId = '';
    this.textoEdicionComentario = '';
    this.errorEdicionComentario = '';
  }

  guardarEdicionComentario(): void {
    if (!this.publicacion || !this.comentarioEnEdicionId || this.guardandoEdicionComentario) return;
    const contenido = this.textoEdicionComentario.trim();
    if (!contenido || contenido.length > 1000) {
      this.errorEdicionComentario = 'Escribí entre 1 y 1000 caracteres.';
      return;
    }
    const comentarioId = this.comentarioEnEdicionId;
    this.guardandoEdicionComentario = true;
    this.errorEdicionComentario = '';
    this.publicacionesService.editarComentario(this.publicacion._id, comentarioId, contenido).subscribe({
      next: ({ comentario }) => {
        this.comentarios = this.comentarios.map(c => c._id === comentarioId ? comentario : c);
        this.guardandoEdicionComentario = false;
        this.cancelarEdicionComentario();
        this.avisoEdicionComentario = 'Comentario editado correctamente.';
        this.cdr.markForCheck();
      },
      error: (respuesta) => {
        this.guardandoEdicionComentario = false;
        this.errorEdicionComentario = respuesta.status === 403
          ? 'Solo podés editar tus propios comentarios.'
          : 'No se pudo guardar la edición. Intentá nuevamente.';
        this.manejarSesionVencida(respuesta);
        this.cdr.markForCheck();
      }
    });
  }

  confirmandoEliminacion = false;
  eliminando = false;
  errorEliminacion = '';

  ngOnInit(): void {
    const id = this.route.snapshot.paramMap.get('id');
    if (!id) {
      this.error = 'No se indicó ninguna publicación.';
      this.cargando = false;
      return;
    }
    this.cargarPublicacion(id);
  }

  cargarPublicacion(id: string): void {
    this.cargando = true;
    this.error = '';
    this.comentarios = [];
    this.offsetComentariosServidor = 0;
    this.hayMasComentarios = false;
    this.publicacionesService.obtenerPorId(id).subscribe({
      next: ({ publicacion }) => {
        this.publicacion = publicacion;
        this.cargando = false;
        this.cdr.markForCheck();
        this.cargarComentarios();
      },
      error: (respuesta) => {
        this.cargando = false;
        this.error = respuesta.status === 404
          ? 'La publicación no existe o ya no está disponible.'
          : 'No pudimos cargar esta publicación.';
        this.cdr.markForCheck();
      }
    });
  }

  get leGusta(): boolean {
    const id = this.authService.obtenerUsuarioId();
    return !!id && !!this.publicacion?.meGusta.includes(id);
  }

  get esPropia(): boolean {
    // Se utiliza para habilitar el botón Eliminar en PublicacionCard.
    if (this.authService.esAdministrador()) return true;

    const id = this.authService.obtenerUsuarioId();
    return !!id && this.publicacion?.autor?._id === id;
  }

  alternarMeGusta(): void {
    const p = this.publicacion;
    if (!p || this.actualizandoMeGusta) return;
    const usuarioId = this.authService.obtenerUsuarioId();
    if (!usuarioId) {
      this.router.navigate(['/login']);
      return;
    }
    const yaLeGusta = this.leGusta;
    this.actualizandoMeGusta = true;
    this.publicacionesService.alternarMeGusta(p._id, yaLeGusta).subscribe({
      next: () => {
        p.meGusta = yaLeGusta
          ? p.meGusta.filter(id => id !== usuarioId)
          : [...p.meGusta.filter(id => id !== usuarioId), usuarioId];
        this.actualizandoMeGusta = false;
        this.cdr.markForCheck();
      },
      error: (respuesta) => {
        this.actualizandoMeGusta = false;
        this.manejarSesionVencida(respuesta);
        this.cdr.markForCheck();
      }
    });
  }

  cargarComentarios(): void {
    if (!this.publicacion || this.comentariosCargando) return;
    this.comentariosCargando = true;
    this.comentariosCargados = false;
    this.errorComentarios = '';
    this.publicacionesService
      .listarComentarios(this.publicacion._id, 0, this.comentariosPorPagina)
      .subscribe({
        next: (respuesta) => {
          this.comentarios = respuesta.comentarios;
          this.offsetComentariosServidor = respuesta.comentarios.length;
          this.hayMasComentarios = respuesta.hayMas;
          this.comentariosCargados = true;
          this.comentariosCargando = false;
          this.cdr.markForCheck();
        },
        error: () => {
          this.errorComentarios = 'No pudimos cargar los comentarios.';
          this.comentariosCargando = false;
          this.cdr.markForCheck();
        }
      });
  }

  cargarMasComentarios(): void {
    if (!this.publicacion || !this.hayMasComentarios ||
        this.comentariosCargando || this.cargandoMasComentarios) return;

    this.cargandoMasComentarios = true;
    this.errorComentarios = '';
    const offset = this.offsetComentariosServidor;

    this.publicacionesService
      .listarComentarios(this.publicacion._id, offset, this.comentariosPorPagina)
      .subscribe({
        next: (respuesta) => {
          // Evitar duplicados si una página comparte IDs con otra.
          const idsCargados = new Set(this.comentarios.map(c => c._id));
          const nuevos = respuesta.comentarios.filter(c => !idsCargados.has(c._id));
          this.comentarios = [...this.comentarios, ...nuevos];
          this.offsetComentariosServidor += respuesta.comentarios.length;
          this.hayMasComentarios = respuesta.hayMas;
          this.cargandoMasComentarios = false;
          this.cdr.markForCheck();
        },
        error: () => {
          this.errorComentarios = 'No pudimos cargar más comentarios. Intentá nuevamente.';
          this.cargandoMasComentarios = false;
          this.cdr.markForCheck();
        }
      });
  }

  enviarComentario(): void {
    if (!this.publicacion || this.comentariosEnviando) return;
    const contenido = this.textoComentario.trim();
    if (!contenido || contenido.length > 1000) {
      this.errorComentarios = 'Escribí entre 1 y 1000 caracteres.';
      return;
    }
    this.comentariosEnviando = true;
    this.errorComentarios = '';
    this.publicacionesService.crearComentario(this.publicacion._id, contenido).subscribe({
      next: ({ comentario }) => {
        this.comentarios = [comentario, ...this.comentarios];
        this.textoComentario = '';
        this.comentariosCargados = true;
        this.comentariosEnviando = false;
        this.cdr.markForCheck();
      },
      error: (respuesta) => {
        this.comentariosEnviando = false;
        this.errorComentarios = 'No se pudo enviar el comentario.';
        this.manejarSesionVencida(respuesta);
        this.cdr.markForCheck();
      }
    });
  }

  eliminarPublicacion(): void {
    if (!this.publicacion || this.eliminando) return;
    this.eliminando = true;
    this.errorEliminacion = '';
    this.publicacionesService.eliminar(this.publicacion._id).subscribe({
      next: () => this.router.navigate(['/publicaciones']),
      error: (respuesta) => {
        this.eliminando = false;
        this.errorEliminacion = respuesta.status === 403
          ? 'No tenés permiso para eliminar esta publicación.'
          : 'No se pudo eliminar la publicación.';
        this.manejarSesionVencida(respuesta);
        this.cdr.markForCheck();
      }
    });
  }

  private manejarSesionVencida(respuesta: { status?: number }): void {
    if (respuesta.status === 401) {
      this.authService.cerrarSesion();
      this.router.navigate(['/login']);
    }
  }
}
