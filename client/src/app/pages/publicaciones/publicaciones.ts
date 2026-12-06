import { FormsModule } from '@angular/forms';
import { AuthService } from '../../services/auth';
import { Component, OnInit, inject, ChangeDetectorRef } from '@angular/core';
import { DatePipe } from '@angular/common';

import { Router } from '@angular/router';
import { Navbar } from '../../components/navbar/navbar';
import { AvisoExito } from '../../components/aviso-exito/aviso-exito';
import { PublicacionCard } from '../../components/publicacion-card/publicacion-card';
import { ScrollInfinitoDirective } from '../../directives/scroll-infinito.directive';

import {
  PublicacionesService,
  Publicacion,
  Comentario
} from '../../services/publicacion';

@Component({
  selector: 'app-publicaciones',
  imports: [Navbar, DatePipe, FormsModule, PublicacionCard, AvisoExito, ScrollInfinitoDirective],
  templateUrl: './publicaciones.html',
  styleUrl: './publicaciones.css'
})
export class Publicaciones implements OnInit {

  private cdr = inject(ChangeDetectorRef);

  private router = inject(Router);

  private publicacionesService = inject(PublicacionesService);

  publicacionesActualizando = new Set<string>();

  publicaciones: Publicacion[] = [];

  cargando = false;
  error = '';


  private authService = inject(AuthService);

  // El formulario empieza oculto y puede abrirse o cerrarse sin perder el borrador.
  formularioPublicacionAbierto = false;

  alternarFormularioPublicacion(): void {
    if (this.publicando) {
      return;
    }

    this.formularioPublicacionAbierto = !this.formularioPublicacionAbierto;
    this.exitoPublicacion = '';
  }

  // Datos del formulario.
  titulo = '';
  mensaje = '';
  imagenSeleccionada: File | null = null;

  // Estados del formulario.
  publicando = false;
  errorPublicacion = '';
  exitoPublicacion = '';

  publicacionAEliminar: string | null = null;

  eliminandoPublicacion = false;

  errorEliminacion = '';


  ordenSeleccionado: 'recientes' | 'antiguas' | 'mas-gustados' | 'mas-guardados' | 'mas-compartidos' = 'recientes';

  // Sprint 5: scroll infinito en lugar de paginación tradicional.
  readonly publicacionesPorBloque = 10;
  totalPublicaciones = 0;
  hayMasPublicaciones = false;
  cargandoMas = false;
  errorCargarMas = '';


  comentariosPorPublicacion: Record<string, Comentario[]> = {};

  // Estado de paginación independiente para cada publicación del feed.
  readonly comentariosPorPagina = 5;
  offsetComentariosPorPublicacion: Record<string, number> = {};
  hayMasComentariosPorPublicacion: Record<string, boolean> = {};
  cargandoMasComentarios = new Set<string>();


  comentariosAbiertos = new Set<string>();
  comentariosCargando = new Set<string>();
  comentariosEnviando = new Set<string>();

  textosComentarios: Record<string, string> = {};
  erroresComentarios: Record<string, string> = {};

  comentarioEnEdicionId = '';
  comentarioPublicacionEnEdicionId = '';
  textoEdicionComentario = '';
  guardandoEdicionComentario = false;
  errorEdicionComentario = '';
  avisoEdicionComentario = '';

  get usuarioActualId(): string { return this.authService.obtenerUsuarioId() ?? ''; }

  iniciarEdicionComentario(publicacionId: string, comentario: Comentario): void {
    if (!this.usuarioActualId || comentario.autor?._id !== this.usuarioActualId) return;
    this.comentarioPublicacionEnEdicionId = publicacionId;
    this.comentarioEnEdicionId = comentario._id;
    this.textoEdicionComentario = comentario.contenido;
    this.errorEdicionComentario = '';
  }

  cancelarEdicionComentario(): void {
    if (this.guardandoEdicionComentario) return;
    this.comentarioEnEdicionId = '';
    this.comentarioPublicacionEnEdicionId = '';
    this.textoEdicionComentario = '';
    this.errorEdicionComentario = '';
  }

  guardarEdicionComentario(): void {
    const publicacionId = this.comentarioPublicacionEnEdicionId;
    const comentarioId = this.comentarioEnEdicionId;
    const contenido = this.textoEdicionComentario.trim();
    if (this.guardandoEdicionComentario || !publicacionId || !comentarioId) return;
    if (!contenido || contenido.length > 1000) {
      this.errorEdicionComentario = 'Escribí entre 1 y 1000 caracteres.';
      return;
    }
    this.guardandoEdicionComentario = true;
    this.errorEdicionComentario = '';
    this.publicacionesService.editarComentario(publicacionId, comentarioId, contenido).subscribe({
      next: ({ comentario }) => {
        this.comentariosPorPublicacion[publicacionId] =
          (this.comentariosPorPublicacion[publicacionId] ?? []).map(c =>
            c._id === comentarioId ? comentario : c
          );
        this.guardandoEdicionComentario = false;
        this.cancelarEdicionComentario();
        this.avisoEdicionComentario = 'Comentario editado correctamente.';
        this.cdr.markForCheck();
      },
      error: (error) => {
        this.guardandoEdicionComentario = false;
        if (error.status === 401) {
          this.authService.cerrarSesion();
          this.router.navigate(['/login']);
          return;
        }
        this.errorEdicionComentario = error.status === 403
          ? 'Solo podés editar tus propios comentarios.'
          : 'No se pudo guardar la edición. Intentá nuevamente.';
        this.cdr.markForCheck();
      }
    });
  }




  verDetalle(publicacionId: string): void {
    this.router.navigate(['/publicacion', publicacionId]);
  }

  ngOnInit(): void {
    this.cargarPublicaciones();
  }

  
  
  // Carga el primer bloque y reinicia el feed (al entrar, ordenar o publicar).
  cargarPublicaciones(): void {

    this.cargando = true;
    this.error = '';
    this.errorCargarMas = '';

    this.publicacionesService.listar(
      0,
      this.publicacionesPorBloque,
      this.ordenSeleccionado
    ).subscribe({

      next: (respuesta) => {

        this.publicaciones = respuesta.publicaciones;
        this.totalPublicaciones = respuesta.total;
        this.hayMasPublicaciones = this.publicaciones.length < respuesta.total;
        this.cargando = false;

        this.cdr.markForCheck();
      },

      error: (error) => {

        console.error(
          'Error al cargar publicaciones:',
          error
        );

        this.error = 'No se pudieron cargar las publicaciones.';
        this.cargando = false;

        this.cdr.markForCheck();
      }

    });
  }


  // Sprint 5: trae el siguiente bloque cuando el centinela aparece en pantalla.
  cargarMasPublicaciones(): void {

    if (this.cargando || this.cargandoMas || !this.hayMasPublicaciones) {
      return;
    }

    this.cargandoMas = true;
    this.errorCargarMas = '';

    // El offset es la cantidad ya mostrada, así no se repiten publicaciones.
    const offset = this.publicaciones.length;

    this.publicacionesService.listar(
      offset,
      this.publicacionesPorBloque,
      this.ordenSeleccionado
    ).subscribe({

      next: (respuesta) => {

        // Se descartan repetidas por si alguien publicó mientras scrolleábamos.
        const idsActuales = new Set(this.publicaciones.map(p => p._id));
        const nuevas = respuesta.publicaciones.filter(p => !idsActuales.has(p._id));

        this.publicaciones = [...this.publicaciones, ...nuevas];
        this.totalPublicaciones = respuesta.total;
        this.hayMasPublicaciones =
          respuesta.publicaciones.length > 0 &&
          offset + respuesta.publicaciones.length < respuesta.total;
        this.cargandoMas = false;

        this.cdr.markForCheck();
      },

      error: () => {

        this.errorCargarMas = 'No se pudieron cargar más publicaciones.';
        this.cargandoMas = false;

        this.cdr.markForCheck();
      }

    });
  }


  cambiarOrden(): void {
    this.cargarPublicaciones();
  }

  seleccionarImagen(evento: Event): void {

    const input = evento.target as HTMLInputElement;

    const archivo = input.files?.[0] ?? null;

    this.errorPublicacion = '';

    if (!archivo) {
      this.imagenSeleccionada = null;
      return;
    }

    const tiposPermitidos = [
      'image/jpeg',
      'image/png',
      'image/webp'
    ];

    if (!tiposPermitidos.includes(archivo.type)) {
      this.errorPublicacion =
        'La imagen debe ser JPG, PNG o WebP';

      input.value = '';
      this.imagenSeleccionada = null;
      return;
    }

    if (archivo.size > 2 * 1024 * 1024) {
      this.errorPublicacion =
        'La imagen no puede superar los 2 MB';

      input.value = '';
      this.imagenSeleccionada = null;
      return;
    }

    this.imagenSeleccionada = archivo;
  }


  crearPublicacion(): void {

    if (this.publicando) {
      return;
    }

    this.errorPublicacion = '';
    this.exitoPublicacion = '';

    if (!this.titulo.trim() || !this.mensaje.trim()) {
      this.errorPublicacion =
        'Debés completar el título y el mensaje';
      return;
    }

    if (
      this.titulo.trim().length > 100 ||
      this.mensaje.trim().length > 2000
    ) {
      this.errorPublicacion =
        'El título o el mensaje superan el límite permitido';
      return;
    }

    const datos = new FormData();

    datos.append('titulo', this.titulo.trim());
    datos.append('mensaje', this.mensaje.trim());

    if (this.imagenSeleccionada) {
      datos.append('imagen', this.imagenSeleccionada);
    }

    this.publicando = true;

    this.publicacionesService.crear(datos).subscribe({

      next: () => {

        this.publicando = false;

        this.titulo = '';
        this.mensaje = '';
        this.imagenSeleccionada = null;

        // Limpiar el input de archivo.
        const inputImagen = document.getElementById(
          'imagen-publicacion'
        ) as HTMLInputElement | null;

        if (inputImagen) {
          inputImagen.value = '';
        }

        this.exitoPublicacion =
          '¡Publicación creada correctamente!';

        // Cerrar el formulario tras una publicación exitosa.
        this.formularioPublicacionAbierto = false;

        // Actualizar el feed.
        this.cargarPublicaciones();

        this.cdr.markForCheck();
      },

      error: (error) => {

        console.error(
          'Error al crear publicación:',
          error
        );

        this.publicando = false;

        this.errorPublicacion =
          error.status === 401
            ? 'Tu sesión venció. Volvé a iniciar sesión.'
            : 'No se pudo crear la publicación.';

        this.cdr.markForCheck();
      }

    });
  }


  leGusta(publicacion: Publicacion): boolean {

    const usuarioId = this.authService.obtenerUsuarioId();

    if (!usuarioId) {
      return false;
    }

    return publicacion.meGusta.includes(usuarioId);
  }


  alternarMeGusta(publicacion: Publicacion): void {

    // Evitar múltiples peticiones simultáneas.
    if (this.publicacionesActualizando.has(publicacion._id)) {
      return;
    }

    const usuarioId = this.authService.obtenerUsuarioId();

    if (!usuarioId) {
      this.router.navigate(['/login']);
      return;
    }

    this.publicacionesActualizando.add(publicacion._id);

    this.publicacionesService.alternarMeGusta(
      publicacion._id,
      this.leGusta(publicacion)
    ).subscribe({

      next: (respuesta) => {

        if (respuesta.meGusta) {

          // Agregar nuestro ID si todavía no está.
          if (!publicacion.meGusta.includes(usuarioId)) {
            publicacion.meGusta = [
              ...publicacion.meGusta,
              usuarioId
            ];
          }

        } else {

          // Quitar nuestro ID.
          publicacion.meGusta = publicacion.meGusta.filter(
            id => id !== usuarioId
          );
        }

        this.publicacionesActualizando.delete(
          publicacion._id
        );

        this.cdr.markForCheck();
      },

      error: (error) => {

        console.error(
          'Error al actualizar Me gusta:',
          error
        );

        this.publicacionesActualizando.delete(
          publicacion._id
        );

        if (error.status === 401) {
          this.authService.cerrarSesion();
          this.router.navigate(['/login']);
        }

        this.cdr.markForCheck();
      }
    });
  }

  esMiPublicacion(publicacion: Publicacion): boolean {
    // La tarjeta usa esta propiedad para mostrar la acción Eliminar.
    // Un administrador también puede eliminar publicaciones ajenas.
    if (this.authService.esAdministrador()) return true;

    const usuarioId = this.authService.obtenerUsuarioId();
    return !!usuarioId && publicacion.autor?._id === usuarioId;
  }


  solicitarEliminacion(publicacionId: string): void {

    this.publicacionAEliminar = publicacionId;
    this.errorEliminacion = '';
  }

  cancelarEliminacion(): void {

    this.publicacionAEliminar = null;
    this.errorEliminacion = '';
  }


  eliminarPublicacion(publicacionId: string): void {

    if (this.eliminandoPublicacion) {
      return;
    }

    this.eliminandoPublicacion = true;
    this.errorEliminacion = '';

    this.publicacionesService.eliminar(
      publicacionId
    ).subscribe({

      next: () => {

        // Quitar la publicación del feed.
        this.publicaciones = this.publicaciones.filter(
          publicacion => publicacion._id !== publicacionId
        );

        this.publicacionAEliminar = null;
        this.eliminandoPublicacion = false;

        // El servidor también tiene una menos, así que el offset sigue siendo correcto.
        this.totalPublicaciones = Math.max(0, this.totalPublicaciones - 1);

        this.cdr.markForCheck();
      },

      error: (error) => {

        console.error(
          'Error al eliminar publicación:',
          error
        );

        this.eliminandoPublicacion = false;

        if (error.status === 401) {

          this.authService.cerrarSesion();
          this.router.navigate(['/login']);
          return;
        }

        this.errorEliminacion =
          error.status === 403
            ? 'No tenés permiso para eliminar esta publicación.'
            : 'No se pudo eliminar la publicación.';

        this.cdr.markForCheck();
      }

    });
  }

  alternarComentarios(publicacionId: string): void {

    if (this.comentariosAbiertos.has(publicacionId)) {
      this.comentariosAbiertos.delete(publicacionId);
      return;
    }

    this.comentariosAbiertos.add(publicacionId);

    // Si ya están cargados, no volver a consultarlos.
    if (this.comentariosPorPublicacion[publicacionId]) {
      return;
    }

    this.cargarComentarios(publicacionId);
  }

  cargarComentarios(publicacionId: string): void {

    if (this.comentariosCargando.has(publicacionId)) return;

    this.comentariosCargando.add(publicacionId);
    this.erroresComentarios[publicacionId] = '';

    // Primera página: solo cinco, no todos.
    this.publicacionesService
      .listarComentarios(publicacionId, 0, this.comentariosPorPagina)
      .subscribe({
        next: (respuesta) => {
          this.comentariosPorPublicacion[publicacionId] = respuesta.comentarios;
          this.offsetComentariosPorPublicacion[publicacionId] = respuesta.comentarios.length;
          this.hayMasComentariosPorPublicacion[publicacionId] = respuesta.hayMas;
          this.comentariosCargando.delete(publicacionId);
          this.cdr.markForCheck();
        },
        error: (error) => {
          console.error('Error al cargar comentarios:', error);
          this.erroresComentarios[publicacionId] =
            'No se pudieron cargar los comentarios.';
          this.comentariosCargando.delete(publicacionId);
          this.cdr.markForCheck();
        }
      });
  }

  cargarMasComentarios(publicacionId: string): void {
    if (!this.hayMasComentariosPorPublicacion[publicacionId] ||
        this.comentariosCargando.has(publicacionId) ||
        this.cargandoMasComentarios.has(publicacionId)) return;

    this.cargandoMasComentarios.add(publicacionId);
    this.erroresComentarios[publicacionId] = '';
    const offset = this.offsetComentariosPorPublicacion[publicacionId] ?? 0;

    this.publicacionesService
      .listarComentarios(publicacionId, offset, this.comentariosPorPagina)
      .subscribe({
        next: (respuesta) => {
          const anteriores = this.comentariosPorPublicacion[publicacionId] ?? [];
          const idsExistentes = new Set(anteriores.map(c => c._id));
          const nuevos = respuesta.comentarios.filter(c => !idsExistentes.has(c._id));

          this.comentariosPorPublicacion[publicacionId] = [...anteriores, ...nuevos];
          // El offset cuenta registros devueltos por MongoDB, no solo nuevos.
          this.offsetComentariosPorPublicacion[publicacionId] =
            offset + respuesta.comentarios.length;
          this.hayMasComentariosPorPublicacion[publicacionId] = respuesta.hayMas;
          this.cargandoMasComentarios.delete(publicacionId);
          this.cdr.markForCheck();
        },
        error: (error) => {
          console.error('Error al cargar más comentarios:', error);
          this.erroresComentarios[publicacionId] =
            'No se pudieron cargar más comentarios. Intentá nuevamente.';
          this.cargandoMasComentarios.delete(publicacionId);
          this.cdr.markForCheck();
        }
      });
  }


  enviarComentario(publicacionId: string): void {

    if (this.comentariosEnviando.has(publicacionId)) {
      return;
    }

    const contenido =
      (this.textosComentarios[publicacionId] ?? '').trim();

    if (!contenido || contenido.length > 1000) {
      this.erroresComentarios[publicacionId] =
        'El comentario debe tener entre 1 y 1000 caracteres.';
      return;
    }

    this.comentariosEnviando.add(publicacionId);
    this.erroresComentarios[publicacionId] = '';

    this.publicacionesService
      .crearComentario(publicacionId, contenido)
      .subscribe({

        next: (respuesta) => {

          const comentarios =
            this.comentariosPorPublicacion[publicacionId] ?? [];

          // El backend ordena los comentarios del más reciente al más antiguo.
          this.comentariosPorPublicacion[publicacionId] = [
            respuesta.comentario,
            ...comentarios
          ];

          // La creación agregó un registro nuevo al comienzo del listado del servidor.
          // Avanzar el offset evita repetir un registro al pedir la siguiente página.
          this.offsetComentariosPorPublicacion[publicacionId] =
            (this.offsetComentariosPorPublicacion[publicacionId] ?? 0) + 1;

          this.textosComentarios[publicacionId] = '';
          this.comentariosEnviando.delete(publicacionId);

          this.cdr.markForCheck();
        },

        error: (error) => {

          this.comentariosEnviando.delete(publicacionId);

          if (error.status === 401) {
            this.authService.cerrarSesion();
            this.router.navigate(['/login']);
            return;
          }

          this.erroresComentarios[publicacionId] =
            'No se pudo publicar el comentario.';

          this.cdr.markForCheck();
        }
      });
  }

}
