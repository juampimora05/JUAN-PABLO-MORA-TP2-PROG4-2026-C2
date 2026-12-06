import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { environment } from '../../environments/environment';
import { AuthService } from './auth';

// Datos públicos de otro usuario (el backend no envía el correo).
export interface PerfilPublico {
  id: string;
  nombre: string;
  apellido: string;
  usuario: string;
  fechaNacimiento: string;
  descripcion: string;
  fotoPerfil: string;
  perfil: string;
}

// Sprint 6: usuario que se puede elegir en el modal de compartir.
export interface UsuarioParaCompartir {
  id: string;
  nombre: string;
  apellido: string;
  usuario: string;
  fotoPerfil: string;
}

@Injectable({ providedIn: 'root' })
export class PerfilesService {
  private readonly http = inject(HttpClient);
  private readonly auth = inject(AuthService);
  private readonly url = `${environment.apiUrl}/perfiles`;

  // Sprint 5: al consultar el perfil, el backend registra la visita.
  obtener(usuarioId: string) {
    return this.http.get<{ mensaje: string; usuario: PerfilPublico }>(
      `${this.url}/${usuarioId}`,
      { headers: { Authorization: `Bearer ${this.auth.obtenerToken() ?? ''}` } }
    );
  }

  // Sprint 6: usuarios activos (sin incluirme) para compartirles una publicación.
  listarUsuarios() {
    return this.http.get<{ mensaje: string; usuarios: UsuarioParaCompartir[] }>(
      this.url,
      { headers: { Authorization: `Bearer ${this.auth.obtenerToken() ?? ''}` } }
    );
  }
}
