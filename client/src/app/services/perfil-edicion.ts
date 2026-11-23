import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { environment } from '../../environments/environment';
import { AuthService, UsuarioRegistrado } from './auth';

@Injectable({ providedIn: 'root' })
export class PerfilEdicionService {
  private http = inject(HttpClient);
  private auth = inject(AuthService);

  actualizar(datos: FormData) {
    const token = this.auth.obtenerToken();
    return this.http.put<{ mensaje: string; usuario: UsuarioRegistrado }>(
      `${environment.apiUrl}/autenticacion/mi-perfil`,
      datos,
      { headers: { Authorization: `Bearer ${token ?? ''}` } }
    );
  }
}
