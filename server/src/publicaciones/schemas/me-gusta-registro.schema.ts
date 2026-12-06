import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument, SchemaTypes, Types } from 'mongoose';

import { Usuario } from '../../usuarios/schemas/usuario.schema';
import { Publicacion } from './publicacion.schema';

export type MeGustaRegistroDocument = HydratedDocument<MeGustaRegistro>;

// Sprint 5: guarda la fecha en que se otorgó cada Me gusta.
@Schema({
  collection: 'me_gusta_registros',
  timestamps: { createdAt: true, updatedAt: false }
})
export class MeGustaRegistro {

  @Prop({
    type: SchemaTypes.ObjectId,
    ref: Usuario.name,
    required: true
  })
  usuario: Types.ObjectId;

  @Prop({
    type: SchemaTypes.ObjectId,
    ref: Publicacion.name,
    required: true
  })
  publicacion: Types.ObjectId;

}

export const MeGustaRegistroSchema =
  SchemaFactory.createForClass(MeGustaRegistro);

// Un usuario tiene como máximo un registro activo por publicación.
MeGustaRegistroSchema.index({ usuario: 1, publicacion: 1 }, { unique: true });
