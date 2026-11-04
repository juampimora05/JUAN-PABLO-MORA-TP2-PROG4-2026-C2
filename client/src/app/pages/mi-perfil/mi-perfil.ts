
import { Component } from '@angular/core';
import { Navbar } from '../../components/navbar/navbar';

interface Usuario {
  nombre: string;
  apellido: string;
  usuario: string;
  correo: string;
  fechaNacimiento: string;
  descripcion: string;
  perfil: string;
  foto: string;
}

@Component({
  selector: 'app-mi-perfil',
  imports: [Navbar],
  templateUrl: './mi-perfil.html',
  styleUrl: './mi-perfil.css'
})
export class MiPerfil {

  usuario: Usuario = {
    nombre: 'Juan',
    apellido: 'Pérez',
    usuario: 'juanperez10',
    correo: 'juan@ejemplo.com',
    fechaNacimiento: '2002-05-15',
    descripcion:
      'Apasionado por el fútbol. Me encanta ir a la cancha, jugar con amigos y debatir sobre los mejores jugadores.',
    perfil: 'usuario',
    foto: ''
  };

  get nombreCompleto(): string {
    return `${this.usuario.nombre} ${this.usuario.apellido}`;
  }

  get iniciales(): string {
    return (
      this.usuario.nombre.charAt(0) +
      this.usuario.apellido.charAt(0)
    ).toUpperCase();
  }

}
