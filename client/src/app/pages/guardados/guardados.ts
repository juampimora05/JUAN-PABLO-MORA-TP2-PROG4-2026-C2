import { ChangeDetectorRef, Component, OnInit, inject } from '@angular/core';
import { Router } from '@angular/router';

import { Navbar } from '../../components/navbar/navbar';
import { AvisoExito } from '../../components/aviso-exito/aviso-exito';
import { PublicacionCard } from '../../components/publicacion-card/publicacion-card';
import { AuthService } from '../../services/auth';
import { Publicacion, PublicacionesService } from '../../services/publicacion';

// Sprint 6: pantalla con todas las publicaciones que guardó el usuario.
@Component({
  selector: 'app-guardados',
  imports: [Navbar, AvisoExito, PublicacionCard],
  templateUrl: './guardados.html',
  styleUrls: ['../publicacion/publicacion.css', './guardados.css']
})
export class Guardados implements OnInit {
  private readonly router = inject(Router);
  private readonly cdr = inject(ChangeDetectorRef);
  private readonly authService = inject(AuthService);
  private readonly publicacionesService = inject(PublicacionesService);

  publicaciones: Publicacion[] = [];
  cargando = true;
  error = '';
  aviso = '';
  actualizandoMeGusta = new Set<string>();

  ngOnInit(): void {
    this.cargar();
  }

  cargar(): void {
    this.cargando = true;
    this.error = '';
    this.publicacionesService.listarGuardadas().subscribe({
      next: ({ publicaciones }) => {
        this.publicaciones = publicaciones;
        this.cargando = false;
        this.cdr.markForCheck();
      },
      error: () => {
        this.error = 'No se pudieron cargar tus publicaciones guardadas.';
        this.cargando = false;
        this.cdr.markForCheck();
      }
    });
  }

  verDetalle(publicacionId: string): void {
    this.router.navigate(['/publicacion', publicacionId]);
  }

  // Si se quita de guardados, desaparece de esta pantalla.
  alCambiarGuardado(publicacionId: string, guardada: boolean): void {
    if (guardada) return;
    this.publicaciones = this.publicaciones.filter(p => p._id !== publicacionId);
    this.aviso = 'La publicación se quitó de tus guardados.';
    this.cdr.markForCheck();
  }

  leGusta(publicacion: Publicacion): boolean {
    const usuarioId = this.authService.obtenerUsuarioId();
    return !!usuarioId && publicacion.meGusta.includes(usuarioId);
  }

  alternarMeGusta(publicacion: Publicacion): void {
    const usuarioId = this.authService.obtenerUsuarioId();
    if (!usuarioId || this.actualizandoMeGusta.has(publicacion._id)) return;

    const yaLeGusta = this.leGusta(publicacion);
    this.actualizandoMeGusta.add(publicacion._id);

    this.publicacionesService.alternarMeGusta(publicacion._id, yaLeGusta).subscribe({
      next: () => {
        const lista = publicacion.meGusta.filter(id => id !== usuarioId);
        publicacion.meGusta = yaLeGusta ? lista : [...lista, usuarioId];
        this.actualizandoMeGusta.delete(publicacion._id);
        this.cdr.markForCheck();
      },
      error: () => {
        this.actualizandoMeGusta.delete(publicacion._id);
        this.cdr.markForCheck();
      }
    });
  }
}
