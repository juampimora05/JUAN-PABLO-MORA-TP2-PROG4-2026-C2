
import { Component, OnInit, inject, ChangeDetectorRef } from '@angular/core';
import { DatePipe } from '@angular/common';

import { Navbar } from '../../components/navbar/navbar';

import {
  PublicacionesService,
  Publicacion
} from '../../services/publicacion';

@Component({
  selector: 'app-publicaciones',
  imports: [Navbar, DatePipe],
  templateUrl: './publicaciones.html',
  styleUrl: './publicaciones.css'
})
export class Publicaciones implements OnInit {

  private cdr = inject(ChangeDetectorRef);

  private publicacionesService = inject(PublicacionesService);

  publicaciones: Publicacion[] = [];

  cargando = false;
  error = '';

  ngOnInit(): void {
    this.cargarPublicaciones();
  }

  cargarPublicaciones(): void {

    this.cargando = true;
    this.error = '';

    this.publicacionesService.listar().subscribe({

      next: (respuesta) => {
        this.publicaciones = respuesta.publicaciones;
        this.cargando = false;

        this.cdr.markForCheck();

      },

      error: (error) => {
        console.error('Error al cargar publicaciones:', error);

        this.error = 'No se pudieron cargar las publicaciones.';
        this.cargando = false;

        this.cdr.markForCheck();

      }

    });
  }

}
