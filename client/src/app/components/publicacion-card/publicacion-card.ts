import { Component, EventEmitter, Input, Output } from '@angular/core';
import { DatePipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { NombreCompletoPipe } from '../../pipes/nombre-completo.pipe';
import { InicialNombrePipe } from '../../pipes/inicial-nombre.pipe';
import { CantidadCompactaPipe } from '../../pipes/cantidad-compacta.pipe';
import { ResaltarPropioDirective } from '../../directives/resaltar-propio.directive';
import { AutoFocoDirective } from '../../directives/auto-foco.directive';
import { ImagenRespaldoDirective } from '../../directives/imagen-respaldo.directive';
import { Publicacion, Comentario } from '../../services/publicacion';

@Component({
  selector: 'app-publicacion-card',
  imports: [DatePipe, FormsModule, RouterLink, NombreCompletoPipe, InicialNombrePipe, CantidadCompactaPipe, ResaltarPropioDirective, AutoFocoDirective, ImagenRespaldoDirective],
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
}
