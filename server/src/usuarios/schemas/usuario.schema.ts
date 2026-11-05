import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument } from 'mongoose';

export type UsuarioDocument = HydratedDocument<Usuario>;

@Schema({
  collection: 'usuarios',
  timestamps: true
})
export class Usuario {

  @Prop({ required: true, trim: true })
  nombre: string;

  @Prop({ required: true, trim: true })
  apellido: string;

  @Prop({
    required: true,
    unique: true,
    lowercase: true,
    trim: true
  })
  correo: string;

  @Prop({
    required: true,
    unique: true,
    lowercase: true,
    trim: true
  })
  usuario: string;

  @Prop({ required: true, select: false })
  contrasena: string;

  @Prop({ required: true })
  fechaNacimiento: Date;

  @Prop({ required: true })
  descripcion: string;

  // URL de la imagen almacenada en Cloudinary.
  @Prop({ default: '' })
  fotoPerfil: string;

  // Identificador de la imagen en Cloudinary.
  @Prop({ default: '' })
  fotoPublicId: string;

  @Prop({
    enum: ['usuario', 'administrador'],
    default: 'usuario'
  })
  perfil: string;

  @Prop({ default: true })
  activo: boolean;

}

export const UsuarioSchema = SchemaFactory.createForClass(Usuario);
