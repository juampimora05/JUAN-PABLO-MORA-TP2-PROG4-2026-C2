import { ChangeDetectorRef, Component, OnInit, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { HttpErrorResponse } from '@angular/common/http';
import { Navbar } from '../../components/navbar/navbar';
import {
  EstadisticasAdminService, RegistroPublicacionesUsuario,
  RegistroComentariosDia, RegistroComentariosPublicacion
} from '../../services/estadisticas-admin';

type Segmento = { nombre: string; cantidad: number; porcentaje: number; color: string };

@Component({
  selector: 'app-dashboard-estadisticas',
  standalone: true,
  imports: [Navbar, FormsModule],
  templateUrl: './dashboard-estadisticas.html',
  styleUrl: './dashboard-estadisticas.css'
})
export class DashboardEstadisticas implements OnInit {
  private readonly api = inject(EstadisticasAdminService);
  private readonly cdr = inject(ChangeDetectorRef);
  private readonly colores = ['#5fe0ac', '#42a5f5', '#ffcb67', '#b39ddb', '#f58a92', '#8bd3e6', '#8296aa'];

  readonly fechaMaxima = this.fechaLocal(new Date());
  desde = this.fechaLocal(new Date(Date.now() - 29 * 86400000));
  hasta = this.fechaMaxima;
  rangoAplicado = '';
  cargando = false;
  error = '';
  publicaciones: RegistroPublicacionesUsuario[] = [];
  comentariosDia: RegistroComentariosDia[] = [];
  comentariosPublicacion: RegistroComentariosPublicacion[] = [];
  totalPublicaciones = 0;
  totalComentarios = 0;

  ngOnInit(): void { this.consultar(); }

  consultar(): void {
    if (this.cargando) return;
    this.error = '';
    if (!this.desde || !this.hasta || this.desde > this.hasta) {
      this.error = 'Seleccioná fechas válidas: Desde no puede ser posterior a Hasta.';
      return;
    }
    if (this.hasta > this.fechaMaxima) {
      this.error = 'La fecha final no puede ser futura.';
      return;
    }
    const dias = (Date.parse(`${this.hasta}T00:00:00Z`) - Date.parse(`${this.desde}T00:00:00Z`)) / 86400000;
    if (!Number.isFinite(dias) || dias > 365) {
      this.error = 'Seleccioná un período de hasta 366 días.';
      return;
    }
    this.cargando = true;
    this.api.consultar(this.desde, this.hasta).subscribe({
      next: respuesta => {
        this.publicaciones = respuesta.publicaciones.registros;
        this.comentariosDia = respuesta.comentariosDia.registros;
        this.comentariosPublicacion = respuesta.comentariosPublicacion.registros;
        this.totalPublicaciones = respuesta.publicaciones.total;
        this.totalComentarios = respuesta.comentariosDia.total;
        this.rangoAplicado = `${this.desde} al ${this.hasta}`;
        this.cargando = false;
        this.cdr.markForCheck();
      },
      error: (err: HttpErrorResponse) => {
        const mensaje = err.error?.message;
        this.error = Array.isArray(mensaje) ? mensaje.join(' ') :
          typeof mensaje === 'string' ? mensaje : 'No se pudieron cargar las estadísticas.';
        this.cargando = false;
        this.cdr.markForCheck();
      }
    });
  }

  get maxPublicaciones(): number {
    return Math.max(1, ...this.publicaciones.map(p => p.cantidad));
  }
  anchoBarra(cantidad: number): number {
    return cantidad / this.maxPublicaciones * 100;
  }

  get diasDelPeriodo(): RegistroComentariosDia[] {
    // Graficar también días sin comentarios para que no se distorsione la tendencia.
    if (!this.rangoAplicado) return [];
    const desde = new Date(`${this.rangoAplicado.slice(0, 10)}T00:00:00.000Z`);
    const hasta = new Date(`${this.rangoAplicado.slice(14, 24)}T00:00:00.000Z`);
    const mapa = new Map(this.comentariosDia.map(c => [c.fecha, c.cantidad]));
    const puntos: RegistroComentariosDia[] = [];
    for (let t = desde.getTime(); t <= hasta.getTime() && puntos.length < 367; t += 86400000) {
      const fecha = new Date(t).toISOString().slice(0, 10);
      puntos.push({ fecha, cantidad: mapa.get(fecha) ?? 0 });
    }
    return puntos;
  }
  get maxComentariosDia(): number { return Math.max(1, ...this.diasDelPeriodo.map(d => d.cantidad)); }
  get puntosLinea(): string {
    const dias = this.diasDelPeriodo;
    if (!dias.length) return '';
    const max = this.maxComentariosDia;
    return dias.map((item, i) => {
      const x = 30 + (dias.length === 1 ? 270 : (i / (dias.length - 1)) * 540);
      const y = 165 - (item.cantidad / max) * 140;
      return `${x.toFixed(2)},${y.toFixed(2)}`;
    }).join(' ');
  }
  get ultimoDia(): string { return this.diasDelPeriodo.at(-1)?.fecha ?? ''; }
  get primerDia(): string { return this.diasDelPeriodo[0]?.fecha ?? ''; }

  get segmentos(): Segmento[] {
    const total = this.comentariosPublicacion.reduce((acc, p) => acc + p.cantidad, 0);
    if (!total) return [];
    const principales = this.comentariosPublicacion.slice(0, 6).map((p, i) => ({
      nombre: p.titulo, cantidad: p.cantidad,
      porcentaje: p.cantidad * 100 / total, color: this.colores[i]
    }));
    const otros = this.comentariosPublicacion.slice(6).reduce((acc, p) => acc + p.cantidad, 0);
    if (otros) principales.push({ nombre: 'Otras publicaciones', cantidad: otros,
      porcentaje: otros * 100 / total, color: this.colores[6] });
    return principales;
  }
  get graficoCircular(): string {
    const segmentos = this.segmentos;
    if (!segmentos.length) return '#254461';
    let cursor = 0;
    const partes = segmentos.map(segmento => {
      const inicio = cursor;
      cursor += segmento.porcentaje;
      return `${segmento.color} ${inicio.toFixed(3)}% ${cursor.toFixed(3)}%`;
    });
    return `conic-gradient(${partes.join(', ')})`;
  }

  private fechaLocal(fecha: Date): string {
    const ano = fecha.getFullYear();
    const mes = String(fecha.getMonth() + 1).padStart(2, '0');
    const dia = String(fecha.getDate()).padStart(2, '0');
    return `${ano}-${mes}-${dia}`;
  }
}
