import { ChangeDetectorRef, Component, OnInit, inject } from '@angular/core';
import { DatePipe } from '@angular/common';
import { Router, RouterLink } from '@angular/router';

import { Navbar } from '../../components/navbar/navbar';
import { PublicacionCard } from '../../components/publicacion-card/publicacion-card';
import { NombreCompletoPipe } from '../../pipes/nombre-completo.pipe';
import { InicialNombrePipe } from '../../pipes/inicial-nombre.pipe';
import { ImagenRespaldoDirective } from '../../directives/imagen-respaldo.directive';
import { AuthService } from '../../services/auth';
import { Publicacion, PublicacionCompartida, PublicacionesService } from '../../services/publicacion';

// Sprint 6: publicaciones que otros usuarios me compartieron y quién lo hizo.
@Component({
  selector: 'app-compartidos',
  imports: [Navbar, PublicacionCard, DatePipe, RouterLink, NombreCompletoPipe, InicialNombrePipe, ImagenRespaldoDirective],
  templateUrl: './compartidos.html',
  styleUrls: ['../publicacion/publicacion.css', '../guardados/guardados.css', './compartidos.css']
})
export class Compartidos implements OnInit {
  private readonly router = inject(Router);
  private readonly cdr = inject(ChangeDetectorRef);
  private readonly authService = inject(AuthService);
  private readonly publicacionesService = inject(PublicacionesService);

  compartidas: PublicacionCompartida[] = [];
  cargando = true;
  error = '';
  actualizandoMeGusta = new Set<string>();

  ngOnInit(): void {
    this.cargar();
  }

  cargar(): void {
    this.cargando = true;
    this.error = '';
    this.publicacionesService.listarCompartidasConmigo().subscribe({
      next: ({ compartidas }) => {
        this.compartidas = compartidas;
        this.cargando = false;
        this.cdr.markForCheck();
      },
      error: () => {
        this.error = 'No se pudieron cargar las publicaciones compartidas.';
        this.cargando = false;
        this.cdr.markForCheck();
      }
    });
  }

  verDetalle(publicacionId: string): void {
    this.router.navigate(['/publicacion', publicacionId]);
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
        // La misma publicación puede aparecer varias veces si la compartieron distintas personas.
        const lista = publicacion.meGusta.filter(id => id !== usuarioId);
        const nuevaLista = yaLeGusta ? lista : [...lista, usuarioId];
        for (const item of this.compartidas) {
          if (item.publicacion._id === publicacion._id) item.publicacion.meGusta = nuevaLista;
        }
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
