import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { forkJoin } from 'rxjs';
import { environment } from '../../environments/environment';
import { AuthService } from './auth';

export interface RegistroPublicacionesUsuario { usuarioId: string; nombre: string; cantidad: number; }
export interface RegistroComentariosDia { fecha: string; cantidad: number; }
export interface RegistroComentariosPublicacion { publicacionId: string; titulo: string; cantidad: number; }
export interface RespuestaEstadistica<T> { desde: string; hasta: string; total: number; registros: T[]; }

@Injectable({ providedIn: 'root' })
export class EstadisticasAdminService {
  private readonly http = inject(HttpClient);
  private readonly auth = inject(AuthService);
  private readonly url = `${environment.apiUrl}/estadisticas`;

  consultar(desde: string, hasta: string) {
    const headers = new HttpHeaders({ Authorization: `Bearer ${this.auth.obtenerToken() ?? ''}` });
    const params = { desde, hasta };
    return forkJoin({
      publicaciones: this.http.get<RespuestaEstadistica<RegistroPublicacionesUsuario>>(
        `${this.url}/publicaciones-por-usuario`, { headers, params }
      ),
      comentariosDia: this.http.get<RespuestaEstadistica<RegistroComentariosDia>>(
        `${this.url}/comentarios-por-dia`, { headers, params }
      ),
      comentariosPublicacion: this.http.get<RespuestaEstadistica<RegistroComentariosPublicacion>>(
        `${this.url}/comentarios-por-publicacion`, { headers, params }
      )
    });
  }
}
