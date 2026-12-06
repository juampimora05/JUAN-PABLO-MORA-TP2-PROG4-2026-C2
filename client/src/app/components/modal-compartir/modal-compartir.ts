import { ChangeDetectorRef, Component, EventEmitter, HostListener, Input, OnInit, Output, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { HttpErrorResponse } from '@angular/common/http';

import { InicialNombrePipe } from '../../pipes/inicial-nombre.pipe';
import { ImagenRespaldoDirective } from '../../directives/imagen-respaldo.directive';
import { AutoFocoDirective } from '../../directives/auto-foco.directive';
import { PerfilesService, UsuarioParaCompartir } from '../../services/perfiles';
import { PublicacionesService } from '../../services/publicacion';

// Sprint 6: modal para elegir a qué usuario se le comparte una publicación.
@Component({
  selector: 'app-modal-compartir',
  imports: [FormsModule, InicialNombrePipe, ImagenRespaldoDirective, AutoFocoDirective],
  templateUrl: './modal-compartir.html',
  styleUrl: './modal-compartir.css'
})
export class ModalCompartir implements OnInit {
  private readonly perfilesService = inject(PerfilesService);
  private readonly publicacionesService = inject(PublicacionesService);
  private readonly cdr = inject(ChangeDetectorRef);

  @Input({ required: true }) publicacionId!: string;
  @Input() tituloPublicacion = '';

  @Output() cerrar = new EventEmitter<void>();
  @Output() compartida = new EventEmitter<{ mensaje: string; cantidadCompartidos: number }>();

  usuarios: UsuarioParaCompartir[] = [];
  busqueda = '';
  seleccionadoId = '';
  cargando = true;
  enviando = false;
  error = '';

  ngOnInit(): void {
    this.cargarUsuarios();
  }

  // Filtra por nombre, apellido o nombre de usuario.
  get usuariosFiltrados(): UsuarioParaCompartir[] {
    const texto = this.busqueda.trim().toLowerCase();
    if (!texto) return this.usuarios;
    return this.usuarios.filter(u =>
      `${u.nombre} ${u.apellido} ${u.usuario}`.toLowerCase().includes(texto)
    );
  }

  cargarUsuarios(): void {
    this.cargando = true;
    this.error = '';
    this.perfilesService.listarUsuarios().subscribe({
      next: ({ usuarios }) => {
        this.usuarios = usuarios;
        this.cargando = false;
        this.cdr.markForCheck();
      },
      error: () => {
        this.error = 'No se pudo cargar la lista de usuarios.';
        this.cargando = false;
        this.cdr.markForCheck();
      }
    });
  }

  confirmar(): void {
    if (!this.seleccionadoId || this.enviando) return;
    this.enviando = true;
    this.error = '';

    this.publicacionesService.compartir(this.publicacionId, this.seleccionadoId).subscribe({
      next: (respuesta) => {
        this.enviando = false;
        this.compartida.emit(respuesta);
      },
      error: (respuesta: HttpErrorResponse) => {
        this.enviando = false;
        // El backend explica el motivo (409 si ya se compartió, 404 si no existe, etc.).
        const mensaje = respuesta.error?.message;
        this.error = typeof mensaje === 'string'
          ? mensaje
          : 'No se pudo compartir la publicación. Intentá nuevamente.';
        this.cdr.markForCheck();
      }
    });
  }

  // La tecla Escape cierra el modal, salvo mientras se está enviando.
  @HostListener('document:keydown.escape')
  alPresionarEscape(): void {
    if (!this.enviando) this.cerrar.emit();
  }

  cerrarDesdeFondo(evento: MouseEvent): void {
    if (evento.target === evento.currentTarget && !this.enviando) this.cerrar.emit();
  }
}
