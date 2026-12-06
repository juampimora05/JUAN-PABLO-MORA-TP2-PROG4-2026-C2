import { ChangeDetectorRef, Component, EventEmitter, Input, Output, inject } from '@angular/core';
import { DatePipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { NombreCompletoPipe } from '../../pipes/nombre-completo.pipe';
import { InicialNombrePipe } from '../../pipes/inicial-nombre.pipe';
import { CantidadCompactaPipe } from '../../pipes/cantidad-compacta.pipe';
import { ResaltarPropioDirective } from '../../directives/resaltar-propio.directive';
import { AutoFocoDirective } from '../../directives/auto-foco.directive';
import { ImagenRespaldoDirective } from '../../directives/imagen-respaldo.directive';
import { Publicacion, Comentario, PublicacionesService } from '../../services/publicacion';
import { AuthService } from '../../services/auth';
import { ModalCompartir } from '../modal-compartir/modal-compartir';

@Component({
  selector: 'app-publicacion-card',
  imports: [DatePipe, FormsModule, RouterLink, NombreCompletoPipe, InicialNombrePipe, CantidadCompactaPipe, ResaltarPropioDirective, AutoFocoDirective, ImagenRespaldoDirective, ModalCompartir],
  templateUrl: './publicacion-card.html',
  styleUrl: './publicacion-card.css'
})
export class PublicacionCard {
  @Input({ required: true }) publicacion!: Publicacion;
  @Input() leGusta = false;
  @Input() actualizandoMeGusta = false;
  @Input() esPropia = false;
  @Input() eliminando = false;
  @Input() confirmandoEliminacion = false;
  @Input() errorEliminacion = '';

  @Input() comentariosAbiertos = false;
  @Input() comentariosCargando = false;
  @Input() comentariosCargados = false;
  @Input() comentariosEnviando = false;
  @Input() comentarios: Comentario[] = [];
  @Input() textoComentario = '';
  @Input() errorComentarios = '';
  @Input() hayMasComentarios = false;
  @Input() cargandoMasComentarios = false;

  @Input() usuarioActualId = '';
  @Input() comentarioEnEdicionId = '';
  @Input() textoEdicionComentario = '';
  @Input() guardandoEdicionComentario = false;
  @Input() errorEdicionComentario = '';

  @Output() iniciarEdicionComentarioClick = new EventEmitter<Comentario>();
  @Output() cancelarEdicionComentarioClick = new EventEmitter<void>();
  @Output() guardarEdicionComentarioClick = new EventEmitter<void>();
  @Output() textoEdicionComentarioChange = new EventEmitter<string>();

  @Output() verDetalleClick = new EventEmitter<void>();
  @Output() meGustaClick = new EventEmitter<void>();
  @Output() solicitarEliminacionClick = new EventEmitter<void>();
  @Output() confirmarEliminarClick = new EventEmitter<void>();
  @Output() cancelarEliminarClick = new EventEmitter<void>();
  @Output() comentariosClick = new EventEmitter<void>();
  @Output() reintentarComentariosClick = new EventEmitter<void>();
  @Output() enviarComentarioClick = new EventEmitter<void>();
  @Output() cargarMasComentariosClick = new EventEmitter<void>();
  @Output() textoComentarioChange = new EventEmitter<string>();

  // Sprint 6: guardar y compartir se resuelven dentro de la tarjeta para reutilizarla en todas las páginas.
  private readonly publicacionesService = inject(PublicacionesService);
  private readonly authService = inject(AuthService);
  private readonly cdr = inject(ChangeDetectorRef);

  @Output() guardadoCambiado = new EventEmitter<boolean>();

  actualizandoGuardado = false;
  modalCompartirAbierto = false;
  mensajeAccion = '';
  mensajeAccionEsError = false;

  get guardada(): boolean {
    const usuarioId = this.authService.obtenerUsuarioId();
    return !!usuarioId && (this.publicacion.guardadoPor ?? []).includes(usuarioId);
  }

  alternarGuardado(): void {
    const usuarioId = this.authService.obtenerUsuarioId();
    if (!usuarioId || this.actualizandoGuardado) return;

    const yaGuardada = this.guardada;
    this.actualizandoGuardado = true;
    this.mensajeAccion = '';

    this.publicacionesService.alternarGuardado(this.publicacion._id, yaGuardada).subscribe({
      next: (respuesta) => {
        // Se actualiza la lista local para reflejar el nuevo estado sin recargar.
        const lista = (this.publicacion.guardadoPor ?? []).filter(id => id !== usuarioId);
        this.publicacion.guardadoPor = respuesta.guardada ? [...lista, usuarioId] : lista;
        this.actualizandoGuardado = false;
        this.mostrarMensaje(respuesta.mensaje, false);
        this.guardadoCambiado.emit(respuesta.guardada);
      },
      error: (respuesta) => {
        this.actualizandoGuardado = false;
        const mensaje = respuesta.error?.message;
        this.mostrarMensaje(typeof mensaje === 'string' ? mensaje : 'No se pudo actualizar tus guardados.', true);
      }
    });
  }

  abrirCompartir(): void {
    this.mensajeAccion = '';
    this.modalCompartirAbierto = true;
  }

  alCompartir(resultado: { mensaje: string; cantidadCompartidos: number }): void {
    this.publicacion.cantidadCompartidos = resultado.cantidadCompartidos;
    this.modalCompartirAbierto = false;
    this.mostrarMensaje(resultado.mensaje, false);
  }

  private mostrarMensaje(mensaje: string, esError: boolean): void {
    this.mensajeAccion = mensaje;
    this.mensajeAccionEsError = esError;
    this.cdr.markForCheck();
  }
}
