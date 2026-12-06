import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument, SchemaTypes, Types } from 'mongoose';

import { Usuario } from '../../usuarios/schemas/usuario.schema';

export type PublicacionDocument = HydratedDocument<Publicacion>;

@Schema({
  collection: 'publicaciones',
  timestamps: true
})
export class Publicacion {

  @Prop({
    required: true,
    trim: true
  })
  titulo: string;

  @Prop({
    required: true,
    trim: true
  })
  mensaje: string;

  @Prop({ default: '' })
  imagen: string;

  @Prop({ default: '' })
  imagenPublicId: string;

  @Prop({
    type: SchemaTypes.ObjectId,
    ref: Usuario.name,
    required: true
  })
  autor: Types.ObjectId;

  @Prop({
    type: [{ type: SchemaTypes.ObjectId, ref: Usuario.name }],
    default: []
  })
  meGusta: Types.ObjectId[];

  // Sprint 6: usuarios que guardaron la publicación.
  @Prop({
    type: [{ type: SchemaTypes.ObjectId, ref: Usuario.name }],
    default: []
  })
  guardadoPor: Types.ObjectId[];

  // Sprint 6: cantidad de veces que se compartió (para ordenar sin recorrer otra colección).
  @Prop({ default: 0 })
  cantidadCompartidos: number;

  @Prop({ default: true })
  activa: boolean;

}

export const PublicacionSchema =
  SchemaFactory.createForClass(Publicacion);
