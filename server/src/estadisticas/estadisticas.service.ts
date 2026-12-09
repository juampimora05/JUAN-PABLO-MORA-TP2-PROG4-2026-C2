import { BadRequestException, Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { Publicacion, PublicacionDocument } from '../publicaciones/schemas/publicacion.schema';
import { Comentario, ComentarioDocument } from '../comentarios/schemas/comentario.schema';
import { Ingreso, IngresoDocument } from '../autenticacion/schemas/ingreso.schema';
import { VisitaPerfil, VisitaPerfilDocument } from '../perfiles/schemas/visita-perfil.schema';
import { MeGustaRegistro, MeGustaRegistroDocument } from '../publicaciones/schemas/me-gusta-registro.schema';

// Los días se calculan en hora de Argentina (UTC-3, sin horario de verano), no en UTC.
const ZONA_HORARIA = 'America/Argentina/Buenos_Aires';
const DESFASE_HORARIO = '-03:00';

@Injectable()
export class EstadisticasService {
  constructor(
    @InjectModel(Publicacion.name) private readonly publicaciones: Model<PublicacionDocument>,
    @InjectModel(Comentario.name) private readonly comentarios: Model<ComentarioDocument>,
    @InjectModel(Ingreso.name) private readonly ingresos: Model<IngresoDocument>,
    @InjectModel(VisitaPerfil.name) private readonly visitas: Model<VisitaPerfilDocument>,
    @InjectModel(MeGustaRegistro.name) private readonly meGustas: Model<MeGustaRegistroDocument>
  ) {}

  private rango(desde: string, hasta: string): { $gte: Date; $lt: Date } {
    const convertir = (valor: string): Date => {
      if (!/^\d{4}-\d{2}-\d{2}$/.test(valor)) {
        throw new BadRequestException('Las fechas deben tener formato AAAA-MM-DD');
      }
      const fecha = new Date(`${valor}T00:00:00.000Z`);
      if (!Number.isFinite(fecha.getTime()) || fecha.toISOString().slice(0, 10) !== valor) {
        throw new BadRequestException('La fecha ingresada no es válida');
      }
      // El día empieza a las 00:00 de Argentina, que son las 03:00 UTC.
      return new Date(`${valor}T00:00:00.000${DESFASE_HORARIO}`);
    };
    const inicio = convertir(desde);
    const finInclusive = convertir(hasta);
    if (inicio > finInclusive) {
      throw new BadRequestException('La fecha inicial no puede superar a la final');
    }
    if (finInclusive.getTime() - inicio.getTime() > 365 * 86400000) {
      throw new BadRequestException('El período máximo permitido es de 366 días');
    }
    const finExclusive = new Date(finInclusive.getTime() + 24 * 60 * 60 * 1000);
    return { $gte: inicio, $lt: finExclusive };
  }

  async publicacionesPorUsuario(desde: string, hasta: string) {
    const registros = await this.publicaciones.aggregate<{
      usuarioId: string; nombre: string; cantidad: number;
    }>([
      { $match: { activa: true, createdAt: this.rango(desde, hasta) } },
      { $group: { _id: '$autor', cantidad: { $sum: 1 } } },
      { $lookup: { from: 'usuarios', localField: '_id', foreignField: '_id', as: 'usuario' } },
      { $unwind: { path: '$usuario', preserveNullAndEmptyArrays: true } },
      { $project: {
        _id: 0,
        usuarioId: { $toString: '$_id' },
        nombre: { $trim: { input: { $concat: [
          { $ifNull: ['$usuario.nombre', 'Usuario'] }, ' ',
          { $ifNull: ['$usuario.apellido', 'eliminado'] }
        ] } } },
        cantidad: 1
      } },
      { $sort: { cantidad: -1, nombre: 1 } }
    ]);
    return { desde, hasta, registros, total: registros.reduce((sum, v) => sum + v.cantidad, 0) };
  }

  async comentariosPorDia(desde: string, hasta: string) {
    const registros = await this.comentarios.aggregate<{ fecha: string; cantidad: number }>([
      { $match: { activo: true, createdAt: this.rango(desde, hasta) } },
      { $group: {
        _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt', timezone: ZONA_HORARIA } },
        cantidad: { $sum: 1 }
      } },
      { $project: { _id: 0, fecha: '$_id', cantidad: 1 } },
      { $sort: { fecha: 1 } }
    ]);
    return { desde, hasta, registros, total: registros.reduce((sum, v) => sum + v.cantidad, 0) };
  }

  async comentariosPorPublicacion(desde: string, hasta: string) {
    const registros = await this.comentarios.aggregate<{
      publicacionId: string; titulo: string; cantidad: number;
    }>([
      { $match: { activo: true, createdAt: this.rango(desde, hasta) } },
      { $group: { _id: '$publicacion', cantidad: { $sum: 1 } } },
      { $lookup: { from: 'publicaciones', localField: '_id', foreignField: '_id', as: 'publicacion' } },
      { $unwind: { path: '$publicacion', preserveNullAndEmptyArrays: true } },
      { $project: {
        _id: 0,
        publicacionId: { $toString: '$_id' },
        titulo: { $ifNull: ['$publicacion.titulo', 'Publicación no disponible'] },
        cantidad: 1
      } },
      { $sort: { cantidad: -1, titulo: 1 } }
    ]);
    return { desde, hasta, registros, total: registros.reduce((sum, v) => sum + v.cantidad, 0) };
  }

  // Sprint 5: agrupa los registros por usuario y le agrega su nombre.
  private agruparPorUsuario(campo: string) {
    return [
      { $group: { _id: `$${campo}`, cantidad: { $sum: 1 } } },
      { $lookup: { from: 'usuarios', localField: '_id', foreignField: '_id', as: 'usuario' } },
      { $unwind: { path: '$usuario', preserveNullAndEmptyArrays: true } },
      { $project: {
        _id: 0,
        usuarioId: { $toString: '$_id' },
        nombre: { $trim: { input: { $concat: [
          { $ifNull: ['$usuario.nombre', 'Usuario'] }, ' ',
          { $ifNull: ['$usuario.apellido', 'eliminado'] }
        ] } } },
        cantidad: 1
      } },
      { $sort: { cantidad: -1 as const, nombre: 1 as const } }
    ];
  }

  async ingresosPorUsuario(desde: string, hasta: string) {
    const registros = await this.ingresos.aggregate<{
      usuarioId: string; nombre: string; cantidad: number;
    }>([
      { $match: { createdAt: this.rango(desde, hasta) } },
      ...this.agruparPorUsuario('usuario')
    ]);
    return { desde, hasta, registros, total: registros.reduce((sum, v) => sum + v.cantidad, 0) };
  }

  async visitasPorPerfil(desde: string, hasta: string) {
    // Se descartan las visitas de un usuario a su propio perfil.
    const registros = await this.visitas.aggregate<{
      usuarioId: string; nombre: string; cantidad: number;
    }>([
      { $match: {
        createdAt: this.rango(desde, hasta),
        $expr: { $ne: ['$perfil', '$visitante'] }
      } },
      ...this.agruparPorUsuario('perfil')
    ]);
    return { desde, hasta, registros, total: registros.reduce((sum, v) => sum + v.cantidad, 0) };
  }

  async meGustaPorDia(desde: string, hasta: string) {
    const registros = await this.meGustas.aggregate<{ fecha: string; cantidad: number }>([
      { $match: { createdAt: this.rango(desde, hasta) } },
      { $group: {
        _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt', timezone: ZONA_HORARIA } },
        cantidad: { $sum: 1 }
      } },
      { $project: { _id: 0, fecha: '$_id', cantidad: 1 } },
      { $sort: { fecha: 1 } }
    ]);
    return { desde, hasta, registros, total: registros.reduce((sum, v) => sum + v.cantidad, 0) };
  }
}
