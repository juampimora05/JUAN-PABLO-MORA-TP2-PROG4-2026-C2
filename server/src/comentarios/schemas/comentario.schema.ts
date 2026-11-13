import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument, SchemaTypes, Types } from 'mongoose';

import { Usuario } from '../../usuarios/schemas/usuario.schema';
import { Publicacion } from '../../publicaciones/schemas/publicacion.schema';

export type ComentarioDocument = HydratedDocument<Comentario>;

@Schema({
  collection: 'comentarios',
  timestamps: true
})
export class Comentario {

  @Prop({
    required: true,
    trim: true,
    maxlength: 1000
  })
  contenido: string;

  @Prop({
    type: SchemaTypes.ObjectId,
    ref: Usuario.name,
    required: true
  })
  autor: Types.ObjectId;

  @Prop({
    type: SchemaTypes.ObjectId,
    ref: Publicacion.name,
    required: true
  })
  publicacion: Types.ObjectId;

  @Prop({ default: true })
  activo: boolean;

}

export const ComentarioSchema =
  SchemaFactory.createForClass(Comentario);
