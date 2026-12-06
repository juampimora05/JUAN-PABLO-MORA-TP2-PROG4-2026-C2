import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument, SchemaTypes, Types } from 'mongoose';

import { Usuario } from '../../usuarios/schemas/usuario.schema';
import { Publicacion } from './publicacion.schema';

export type CompartidoDocument = HydratedDocument<Compartido>;

// Sprint 6: registra que un usuario (emisor) le compartió una publicación a otro (receptor).
@Schema({
  collection: 'compartidos',
  timestamps: { createdAt: true, updatedAt: false }
})
export class Compartido {

  @Prop({
    type: SchemaTypes.ObjectId,
    ref: Publicacion.name,
    required: true
  })
  publicacion: Types.ObjectId;

  @Prop({
    type: SchemaTypes.ObjectId,
    ref: Usuario.name,
    required: true
  })
  emisor: Types.ObjectId;

  @Prop({
    type: SchemaTypes.ObjectId,
    ref: Usuario.name,
    required: true,
    index: true
  })
  receptor: Types.ObjectId;

}

export const CompartidoSchema = SchemaFactory.createForClass(Compartido);

// No se puede compartir la misma publicación dos veces al mismo usuario.
CompartidoSchema.index({ publicacion: 1, emisor: 1, receptor: 1 }, { unique: true });
