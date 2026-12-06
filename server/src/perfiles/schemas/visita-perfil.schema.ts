import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument, SchemaTypes, Types } from 'mongoose';

import { Usuario } from '../../usuarios/schemas/usuario.schema';

export type VisitaPerfilDocument = HydratedDocument<VisitaPerfil>;

// Sprint 5: registra que un usuario visitó el perfil de otro usuario.
@Schema({
  collection: 'visitas_perfil',
  timestamps: { createdAt: true, updatedAt: false }
})
export class VisitaPerfil {

  // Usuario dueño del perfil visitado.
  @Prop({
    type: SchemaTypes.ObjectId,
    ref: Usuario.name,
    required: true,
    index: true
  })
  perfil: Types.ObjectId;

  // Usuario que realizó la visita.
  @Prop({
    type: SchemaTypes.ObjectId,
    ref: Usuario.name,
    required: true
  })
  visitante: Types.ObjectId;

}

export const VisitaPerfilSchema = SchemaFactory.createForClass(VisitaPerfil);
