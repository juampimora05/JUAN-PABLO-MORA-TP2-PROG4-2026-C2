
import { Component } from '@angular/core';
import { Navbar } from '../../components/navbar/navbar';

// Representa la estructura de una publicación.
interface Publicacion {
  id: number;
  usuario: string;
  nombre: string;
  iniciales: string;
  titulo: string;
  mensaje: string;
  fecha: string;
  meGusta: number;
  comentarios: number;
}

@Component({
  selector: 'app-publicaciones',
  imports: [Navbar],
  templateUrl: './publicaciones.html',
  styleUrl: './publicaciones.css'
})
export class Publicaciones {

  publicaciones: Publicacion[] = [
    {
      id: 1,
      usuario: 'futbolero10',
      nombre: 'Nicolás Fernández',
      iniciales: 'NF',
      titulo: '¿Cuál fue el mejor gol que viste?',
      mensaje: 'Para mí, los mejores goles son los que aparecen en los partidos importantes. ¿Cuál recuerdan ustedes?',
      fecha: 'Hoy',
      meGusta: 24,
      comentarios: 8
    },
    {
      id: 2,
      usuario: 'mariafutbol',
      nombre: 'María López',
      iniciales: 'ML',
      titulo: 'El fútbol se vive en la cancha',
      mensaje: 'No hay nada como ir a la cancha con amigos, cantar los 90 minutos y alentar a tu equipo.',
      fecha: 'Ayer',
      meGusta: 36,
      comentarios: 12
    },
    {
      id: 3,
      usuario: 'elenganche',
      nombre: 'Lucas Rodríguez',
      iniciales: 'LR',
      titulo: '¿Qué prefieren: un gran 9 o un buen 10?',
      mensaje: 'Abro debate: ¿un delantero que siempre hace goles o un enganche que maneja todo el partido?',
      fecha: 'Hace 2 días',
      meGusta: 18,
      comentarios: 15
    }
  ];

}
