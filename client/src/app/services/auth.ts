import { Injectable, inject, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Router } from '@angular/router';
import { finalize } from 'rxjs';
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
  private router = inject(Router);

  private apiUrl = `${environment.apiUrl}/autenticacion`;

  // Solo se marca como validada tras un login o una autorización del servidor.
  private sesionValidadaPorServidor = false;

  // Señales leídas desde el componente raíz (app.html).
  readonly mostrarAvisoRenovacion = signal(false);
  readonly renovandoSesion = signal(false);
  readonly errorRenovacion = signal('');

  private temporizadorAviso: ReturnType<typeof setTimeout> | null = null;
  private temporizadorExpiracion: ReturnType<typeof setTimeout> | null = null;
  private readonly anticipacionAvisoMs = 5 * 60 * 1000;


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
    this.iniciarMonitorSesion();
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
    this.limpiarTemporizadores();
    this.mostrarAvisoRenovacion.set(false);
    this.renovandoSesion.set(false);
    this.errorRenovacion.set('');
  }


  // Solo se usa para decidir qué controles mostrar en Angular.
  // El permiso real de eliminación siempre lo verifica NestJS.
  esAdministrador(): boolean {
    if (!this.estaAutenticado()) return false;

    const token = this.obtenerToken();
    if (!token) return false;

    try {
      const payload = JSON.parse(atob(token.split('.')[1]));
      return payload.perfil === 'administrador';
    } catch {
      return false;
    }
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


  /**
   * Se llama al iniciar Angular y cada vez que se guarda un JWT nuevo.
   * Usamos la fecha exp del token para el aviso visual, NO para autorizar:
   * la firma y los permisos siguen verificándose en NestJS.
   */
  iniciarMonitorSesion(): void {
    this.limpiarTemporizadores();
    this.mostrarAvisoRenovacion.set(false);
    this.errorRenovacion.set('');

    const token = this.obtenerToken();
    if (!token) return;

    const vencimientoMs = this.leerExpiracionMs(token);
    if (vencimientoMs === null || vencimientoMs <= Date.now()) {
      this.cerrarSesion();
      return;
    }

    const hastaExpiracionMs = Math.max(0, vencimientoMs - Date.now());

    // Un JWT correctamente emitido por Picala dura 15 minutos.
    // Si el servidor devuelve un JWT de 5 minutos o menos, el cálculo anterior
    // programaba el aviso a los 0 ms y el modal aparecía inmediatamente.
    // No mostramos avisos para esos JWT anormalmente cortos: la expiración
    // sigue funcionando y la duración debe corregirse en NestJS si ocurre.
    const duracionTotalMs = this.leerDuracionTokenMs(token);
    if (duracionTotalMs !== null && duracionTotalMs <= this.anticipacionAvisoMs) {
      console.warn(
        '[Picala] JWT con duración de',
        Math.round(duracionTotalMs / 1000),
        'segundos. Revisar expiresIn en el backend: debería ser 15m.'
      );
    } else {
      const hastaAvisoMs = Math.max(
        0,
        vencimientoMs - this.anticipacionAvisoMs - Date.now()
      );

      this.temporizadorAviso = setTimeout(() => {
        // Evitar que un temporizador viejo vuelva a abrir el modal.
        if (this.obtenerToken() === token && this.estaAutenticado()) {
          this.mostrarAvisoRenovacion.set(true);
        }
      }, hastaAvisoMs);
    }

    this.temporizadorExpiracion = setTimeout(() => {
      if (this.obtenerToken() === token) {
        this.finalizarSesionPorVencimiento();
      }
    }, hastaExpiracionMs);
  }

  /** Extrae exp de la parte payload del JWT, en milisegundos. */
  private leerExpiracionMs(token: string): number | null {
    try {
      const parte = token.split('.')[1];
      if (!parte) return null;
      const base64 = parte.replace(/-/g, '+').replace(/_/g, '/');
      const payload = JSON.parse(atob(base64));
      return typeof payload.exp === 'number' ? payload.exp * 1000 : null;
    } catch {
      return null;
    }
  }

  /** Duración total del JWT según iat y exp, sin verificar firma (solo UI). */
  private leerDuracionTokenMs(token: string): number | null {
    try {
      const parte = token.split('.')[1];
      if (!parte) return null;
      const base64 = parte.replace(/-/g, '+').replace(/_/g, '/');
      const payload = JSON.parse(atob(base64));
      if (typeof payload.iat !== 'number' || typeof payload.exp !== 'number') {
        return null;
      }
      return (payload.exp - payload.iat) * 1000;
    } catch {
      return null;
    }
  }

  /** El JWT actual debe seguir válido para que NestJS lo renueve. */
  renovarSesion(): void {
    if (this.renovandoSesion()) return;

    if (!this.estaAutenticado()) {
      this.finalizarSesionPorVencimiento();
      return;
    }

    this.renovandoSesion.set(true);
    this.errorRenovacion.set('');
    const tokenActual = this.obtenerToken();

    this.http.post<{ mensaje: string; access_token: string }>(
      `${this.apiUrl}/refrescar`,
      {},
      { headers: { Authorization: `Bearer ${tokenActual ?? ''}` } }
    ).pipe(
      finalize(() => this.renovandoSesion.set(false))
    ).subscribe({
      next: (respuesta) => {
        // Si el usuario cerró sesión mientras respondía el servidor, no reabrirla.
        if (this.obtenerToken() !== tokenActual) return;
        if (!respuesta.access_token) {
          this.errorRenovacion.set('El servidor no devolvió un token válido.');
          return;
        }

        // Renovar implica recibir un vencimiento posterior al del JWT anterior.
        // Si no avanza, no reiniciamos el monitor con una sesión sin extender.
        const vencimientoAnterior = tokenActual
          ? this.leerExpiracionMs(tokenActual)
          : null;
        const vencimientoNuevo = this.leerExpiracionMs(respuesta.access_token);
        if (
          vencimientoNuevo === null ||
          (vencimientoAnterior !== null && vencimientoNuevo <= vencimientoAnterior)
        ) {
          this.errorRenovacion.set(
            'El servidor no extendió el vencimiento de la sesión. Revisá la configuración del JWT.'
          );
          return;
        }

        this.guardarSesion(respuesta.access_token);
      },
      error: (error) => {
        if (this.obtenerToken() !== tokenActual) return;
        if (error.status === 401 || error.status === 403) {
          this.finalizarSesionPorVencimiento();
          return;
        }
        this.errorRenovacion.set('No pudimos renovar tu sesión. Intentá nuevamente.');
      }
    });
  }

  /** Acción del modal para finalizar la sesión de forma segura. */
  finalizarSesionPorVencimiento(): void {
    this.cerrarSesion();
    void this.router.navigateByUrl('/', { replaceUrl: true });
  }

  private limpiarTemporizadores(): void {
    if (this.temporizadorAviso !== null) clearTimeout(this.temporizadorAviso);
    if (this.temporizadorExpiracion !== null) clearTimeout(this.temporizadorExpiracion);
    this.temporizadorAviso = null;
    this.temporizadorExpiracion = null;
  }

}
