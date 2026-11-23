import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { environment } from '../../environments/environment';
import { AuthService } from './auth';

export interface UsuarioAdministrado {
  id: string;
  nombre: string;
  apellido: string;
  correo: string;
  usuario: string;
  fechaNacimiento: string;
  descripcion: string;
  fotoPerfil: string;
  perfil: 'usuario' | 'administrador';
  activo: boolean;
}

@Injectable({ providedIn: 'root' })
export class UsuariosAdminService {
  private readonly http = inject(HttpClient);
  private readonly auth = inject(AuthService);
  private readonly apiUrl = `${environment.apiUrl}/usuarios`;

  private encabezados(): HttpHeaders {
    return new HttpHeaders({ Authorization: `Bearer ${this.auth.obtenerToken() ?? ''}` });
  }

  listar() {
    return this.http.get<{ usuarios: UsuarioAdministrado[]; total: number }>(
      this.apiUrl, { headers: this.encabezados() }
    );
  }

  crear(datos: FormData) {
    return this.http.post<{ mensaje: string; usuario: UsuarioAdministrado }>(
      this.apiUrl, datos, { headers: this.encabezados() }
    );
  }

  deshabilitar(id: string) {
    return this.http.delete<{ mensaje: string; usuario: { id: string; activo: boolean } }>(
      `${this.apiUrl}/${encodeURIComponent(id)}`, { headers: this.encabezados() }
    );
  }

  habilitar(id: string) {
    return this.http.post<{ mensaje: string; usuario: { id: string; activo: boolean } }>(
      `${this.apiUrl}/${encodeURIComponent(id)}/habilitar`, {}, { headers: this.encabezados() }
    );
  }
}
