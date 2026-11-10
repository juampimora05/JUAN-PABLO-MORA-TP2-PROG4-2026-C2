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
  usuario: UsuarioRegistrado;
}


@Injectable({
  providedIn: 'root'
})
export class AuthService {

  private http = inject(HttpClient);

  private apiUrl = `${environment.apiUrl}/autenticacion`;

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


}
