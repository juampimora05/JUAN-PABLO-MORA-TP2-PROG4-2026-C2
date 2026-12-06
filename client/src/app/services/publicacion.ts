import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { environment } from '../../environments/environment';
import { AuthService } from './auth';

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

export interface Comentario {
  _id: string;
  contenido: string;
  autor: {
    _id: string;
    nombre: string;
    apellido: string;
    usuario: string;
    fotoPerfil: string;
  } | null;
  publicacion: string;
  activo: boolean;
  modificado?: boolean;
  createdAt: string;
  updatedAt?: string;
}


@Injectable({
  providedIn: 'root'
})
export class PublicacionesService {

  private http = inject(HttpClient);

  private apiUrl = `${environment.apiUrl}/publicaciones`;

  private authService = inject(AuthService);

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


  // Sprint 5: últimas publicaciones de un usuario puntual.
  listarDeUsuario(usuarioId: string, limit = 3) {
    return this.http.get<RespuestaPublicaciones>(
      this.apiUrl,
      { params: { offset: 0, limit, orden: 'recientes', usuarioId } }
    );
  }

  obtenerPorId(publicacionId: string) {
    return this.http.get<{ mensaje: string; publicacion: Publicacion }>(
      `${this.apiUrl}/${publicacionId}`
    );
  }

  crear(datos: FormData) {

    const token = this.authService.obtenerToken();

    return this.http.post<{ mensaje: string; publicacion: Publicacion }>(
      this.apiUrl,
      datos,
      {
        headers: {
          Authorization: `Bearer ${token ?? ''}`
        }
      }
    );
  }

  alternarMeGusta(
    publicacionId: string,
    yaLeGusta: boolean
  ) {

    const token = this.authService.obtenerToken();

    const url = `${this.apiUrl}/${publicacionId}/me-gusta`;

    const opciones = {
      headers: {
        Authorization: `Bearer ${token ?? ''}`
      }
    };

    type RespuestaMeGusta = {
      mensaje: string;
      meGusta: boolean;
      cantidadMeGusta: number;
    };

    // Si ya le gusta, solicitar la eliminación.
    if (yaLeGusta) {
      return this.http.delete<RespuestaMeGusta>(
        url,
        opciones
      );
    }

    // Si todavía no le gusta, agregar la reacción.
    return this.http.post<RespuestaMeGusta>(
      url,
      {},
      opciones
    );
  }


  eliminar(publicacionId: string) {

    const token = this.authService.obtenerToken();

    return this.http.delete<{ mensaje: string }>(
      `${this.apiUrl}/${publicacionId}`,
      {
        headers: {
          Authorization: `Bearer ${token ?? ''}`
        }
      }
    );
  }


  listarMisUltimas() {

    const token = this.authService.obtenerToken();

    return this.http.get<{
      mensaje: string;
      publicaciones: Publicacion[];
    }>(
      `${this.apiUrl}/mis-ultimas`,
      {
        headers: {
          Authorization: `Bearer ${token ?? ''}`
        }
      }
    );
  }


  // Obtener un bloque de comentarios desde MongoDB (más recientes primero).
  listarComentarios(publicacionId: string, offset = 0, limit = 10) {
    return this.http.get<{
      mensaje: string;
      comentarios: Comentario[];
      total: number;
      offset: number;
      limit: number;
      hayMas: boolean;
    }>(
      `${this.apiUrl}/${publicacionId}/comentarios`,
      { params: { offset, limit } }
    );
  }

  // Crear un comentario con el usuario autenticado.
  crearComentario(
    publicacionId: string,
    contenido: string
  ) {

    const token = this.authService.obtenerToken();

    return this.http.post<{
      mensaje: string;
      comentario: Comentario;
    }>(
      `${this.apiUrl}/${publicacionId}/comentarios`,
      { contenido },
      {
        headers: {
          Authorization: `Bearer ${token ?? ''}`
        }
      }
    );
  }


  editarComentario(publicacionId: string, comentarioId: string, contenido: string) {
    const token = this.authService.obtenerToken();
    return this.http.put<{ mensaje: string; comentario: Comentario }>(
      `${this.apiUrl}/${publicacionId}/comentarios/${comentarioId}`,
      { contenido },
      { headers: { Authorization: `Bearer ${token ?? ''}` } }
    );
  }

}
