import { Component, OnInit, ChangeDetectorRef, inject } from '@angular/core';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { Navbar } from '../../components/navbar/navbar';
import { PublicacionCard } from '../../components/publicacion-card/publicacion-card';
import { AuthService } from '../../services/auth';
import { Publicacion, Comentario, PublicacionesService } from '../../services/publicacion';

@Component({
  selector: 'app-publicacion-detalle',
  standalone: true,
  imports: [Navbar, PublicacionCard, RouterLink],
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
  comentariosCargados = false;
  comentariosEnviando = false;
  textoComentario = '';
  errorComentarios = '';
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
    this.errorComentarios = '';
    this.publicacionesService.listarComentarios(this.publicacion._id).subscribe({
      next: ({ comentarios }) => {
        this.comentarios = comentarios;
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
        this.comentarios = [...this.comentarios, comentario];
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
