import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument, SchemaTypes, Types } from 'mongoose';

import { Usuario } from '../../usuarios/schemas/usuario.schema';

export type IngresoDocument = HydratedDocument<Ingreso>;

// Sprint 5: cada login correcto genera un registro con su fecha (createdAt).
@Schema({
  collection: 'ingresos',
  timestamps: { createdAt: true, updatedAt: false }
})
export class Ingreso {

  @Prop({
    type: SchemaTypes.ObjectId,
    ref: Usuario.name,
    required: true,
    index: true
  })
  usuario: Types.ObjectId;

}

export const IngresoSchema = SchemaFactory.createForClass(Ingreso);
