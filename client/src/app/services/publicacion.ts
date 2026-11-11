import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { environment } from '../../environments/environment';

export interface Publicacion {
  _id: string;
  titulo: string;
  mensaje: string;
  imagen: string;
  autor: {
    _id: string;
    nombre: string;
    apellido: string;
    usuario: string;
    fotoPerfil: string;
  } | null;
  meGusta: string[];
  activa: boolean;
  createdAt: string;
}

export interface RespuestaPublicaciones {
  mensaje: string;
  publicaciones: Publicacion[];
  total: number;
  offset: number;
  limit: number;
  orden: string;
}

@Injectable({
  providedIn: 'root'
})
export class PublicacionesService {

  private http = inject(HttpClient);

  private apiUrl = `${environment.apiUrl}/publicaciones`;

  listar(offset = 0, limit = 10, orden = 'recientes') {
    return this.http.get<RespuestaPublicaciones>(
      this.apiUrl,
      {
        params: {
          offset,
          limit,
          orden
        }
      }
    );
  }
}
