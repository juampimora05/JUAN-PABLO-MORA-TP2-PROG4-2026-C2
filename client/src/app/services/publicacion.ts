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

  alternarMeGusta(publicacionId: string) {

    const token = this.authService.obtenerToken();

    return this.http.post<{
      mensaje: string;
      meGusta: boolean;
      cantidadMeGusta: number;
    }>(
      `${this.apiUrl}/${publicacionId}/me-gusta`,
      {},
      {
        headers: {
          Authorization: `Bearer ${token ?? ''}`
        }
      }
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


}
