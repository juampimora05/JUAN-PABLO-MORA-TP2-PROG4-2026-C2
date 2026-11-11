import {
  BadGatewayException,
  BadRequestException,
  Injectable
} from '@nestjs/common';

import { v2 as cloudinary } from 'cloudinary';
import { randomUUID } from 'node:crypto';

@Injectable()
export class CloudinaryService {

  
  constructor() {

    console.log('Cloudinary configurado:', {
      cloudName: !!process.env.CLOUDINARY_CLOUD_NAME,
      apiKey: !!process.env.CLOUDINARY_API_KEY,
      apiSecret: !!process.env.CLOUDINARY_API_SECRET
    });

    cloudinary.config({
      cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
      api_key: process.env.CLOUDINARY_API_KEY,
      api_secret: process.env.CLOUDINARY_API_SECRET,
      secure: true
    });

  }


  async subirImagen(archivo: Express.Multer.File, carpeta = 'picala/perfiles') {

    // Validamos el archivo recibido.
    if (!archivo || !archivo.buffer) {
      throw new BadRequestException(
        'No se recibió una imagen válida'
      );
    }

    const formatos = [
      'image/jpeg',
      'image/png',
      'image/webp'
    ];

    if (!formatos.includes(archivo.mimetype)) {
      throw new BadRequestException(
        'La imagen debe ser JPG, PNG o WebP'
      );
    }

    const bytes = archivo.buffer;

    const esJpg =
      bytes.length >= 3 &&
      bytes[0] === 0xff &&
      bytes[1] === 0xd8 &&
      bytes[2] === 0xff;

    const esPng =
      bytes.length >= 8 &&
      bytes.subarray(0, 8).equals(
        Buffer.from([137, 80, 78, 71, 13, 10, 26, 10])
      );

    const esWebp =
      bytes.length >= 12 &&
      bytes.toString('ascii', 0, 4) === 'RIFF' &&
      bytes.toString('ascii', 8, 12) === 'WEBP';

    const valido =
      (archivo.mimetype === 'image/jpeg' && esJpg) ||
      (archivo.mimetype === 'image/png' && esPng) ||
      (archivo.mimetype === 'image/webp' && esWebp);

    if (!valido) {
      throw new BadRequestException(
        'El contenido del archivo no es una imagen válida'
      );
    }

    if (archivo.size > 2 * 1024 * 1024) {
      throw new BadRequestException(
        'La imagen no puede superar los 2 MB'
      );
    }

    // Convertimos la imagen a Base64.
    const base64 = archivo.buffer.toString('base64');

    // Creamos la URI, como en la clase del profesor.
    const uri = `data:${archivo.mimetype};base64,${base64}`;

    try {

      // Subimos la imagen a Cloudinary.
      const resultado = await cloudinary.uploader.upload(uri, {
        folder: carpeta,
        public_id: randomUUID(),
        resource_type: 'image'
      });

      return {
        url: resultado.secure_url,
        publicId: resultado.public_id
      };

    } catch (error) {

      console.error(
        'Error al subir imagen a Cloudinary:',
        error instanceof Error ? error.message : error
      );

      throw new BadGatewayException(
        'No se pudo subir la imagen a Cloudinary'
      );
    }

  }

  async eliminarImagen(publicId: string) {
    try {
      await cloudinary.uploader.destroy(publicId);
    } catch (error) {
      // Registramos el error sin interrumpir la aplicación.
      console.error(
        'No se pudo eliminar la imagen de Cloudinary',
        error
      );
    }
  }
}
