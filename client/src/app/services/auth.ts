import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { environment } from '../../environments/environment';

export interface UsuarioRegistrado {
  id: string;
  nombre: string;
  apellido: string;
  correo: string;
  usuario: string;
  fechaNacimiento: string;
  descripcion: string;
  fotoPerfil: string;
  perfil: string;
}

export interface RespuestaRegistro {
  mensaje: string;
  usuario: UsuarioRegistrado;
}


export interface DatosLogin {
  usuario: string;
  contrasena: string;
}

export interface RespuestaLogin {
  mensaje: string;
  access_token: string;
  usuario: UsuarioRegistrado;
}


@Injectable({
  providedIn: 'root'
})
export class AuthService {

  private http = inject(HttpClient);

  private apiUrl = `${environment.apiUrl}/autenticacion`;

  // Solo se marca como validada tras un login o una autorización del servidor.
  private sesionValidadaPorServidor = false;

  registrar(datos: FormData) {
    return this.http.post<RespuestaRegistro>(
      `${this.apiUrl}/registro`,
      datos
    );
  }

  
  iniciarSesion(datos: DatosLogin) {
    return this.http.post<RespuestaLogin>(
      `${this.apiUrl}/login`,
      datos
    );
  }


  guardarSesion(token: string): void {
    sessionStorage.setItem('picala_token', token);
    // El token recién emitido por nuestro login fue validado en el servidor.
    this.sesionValidadaPorServidor = true;
  }

  // Al recargar el navegador esta variable vuelve a false.
  estaSesionValidadaPorServidor(): boolean {
    return this.sesionValidadaPorServidor;
  }

  marcarSesionValidada(): void {
    this.sesionValidadaPorServidor = true;
  }

  autorizarSesion() {
    const token = this.obtenerToken();
    return this.http.post<{ mensaje: string; usuario: UsuarioRegistrado }>(
      `${this.apiUrl}/autorizar`,
      {},
      { headers: { Authorization: `Bearer ${token ?? ''}` } }
    );
  }

  obtenerToken(): string | null {
    return sessionStorage.getItem('picala_token');
  }

  estaAutenticado(): boolean {
    const token = this.obtenerToken();

    if (!token) {
      return false;
    }

    try {
      // Obtener la información del JWT.
      const payload = JSON.parse(
        atob(token.split('.')[1])
      );

      // Comprobar la fecha de vencimiento.
      const ahora = Math.floor(Date.now() / 1000);

      if (
        typeof payload.exp !== 'number' ||
        payload.exp <= ahora
      ) {
        this.cerrarSesion();
        return false;
      }

      return true;

    } catch {
      this.cerrarSesion();
      return false;
    }
  }

  cerrarSesion(): void {
    sessionStorage.removeItem('picala_token');
    this.sesionValidadaPorServidor = false;
  }


  obtenerUsuarioId(): string | null {

    if (!this.estaAutenticado()) {
      return null;
    }

    try {

      const token = this.obtenerToken();

      if (!token) {
        return null;
      }

      const payload = JSON.parse(
        atob(token.split('.')[1])
      );

      return typeof payload.sub === 'string'
        ? payload.sub
        : null;

    } catch {
      return null;
    }
  }


  obtenerMiPerfil() {

    const token = this.obtenerToken();

    return this.http.get<{
      mensaje: string;
      usuario: UsuarioRegistrado;
    }>(
      `${this.apiUrl}/mi-perfil`,
      {
        headers: {
          Authorization: `Bearer ${token ?? ''}`
        }
      }
    );
  }

}
