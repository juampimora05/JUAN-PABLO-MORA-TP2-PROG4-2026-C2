import { Component, inject } from '@angular/core';

import {
  AbstractControl,
  FormBuilder,
  ReactiveFormsModule,
  ValidationErrors,
  ValidatorFn,
  Validators
} from '@angular/forms';

import { HttpErrorResponse } from '@angular/common/http';
import { RouterLink } from '@angular/router';

import { AuthService } from '../../services/auth';

// Comprobar que las contraseñas coincidan.
const validarContrasenas: ValidatorFn = (
  control: AbstractControl
): ValidationErrors | null => {

  const contrasena = control.get('contrasena')?.value;
  const repetir = control.get('repetirContrasena')?.value;

  return contrasena === repetir
    ? null
    : { contrasenasDistintas: true };
};

// Comprobar la fecha de nacimiento.
const validarFecha: ValidatorFn = (
  control: AbstractControl
): ValidationErrors | null => {

  if (!control.value) return null;

  const hoy = new Date().toLocaleDateString('en-CA');

  return control.value > hoy
    ? { fechaFutura: true }
    : null;
};

@Component({
  selector: 'app-registro',
  imports: [ReactiveFormsModule, RouterLink],
  templateUrl: './registro.html',
  styleUrl: './registro.css'
})
export class Registro {

  private fb = inject(FormBuilder);
  private authService = inject(AuthService);

  formulario = this.fb.group({
    nombre: ['', Validators.required],
    apellido: ['', Validators.required],
    correo: [
      '',
      [Validators.required, Validators.email]
    ],
    usuario: ['', Validators.required],
    contrasena: [
      '',
      [
        Validators.required,
        Validators.minLength(8),
        Validators.pattern(/^(?=.*[A-Z])(?=.*\d).{8,}$/)
      ]
    ],
    repetirContrasena: ['', Validators.required],
    fechaNacimiento: [
      '',
      [Validators.required, validarFecha]
    ],
    descripcion: ['', Validators.required]
  }, {
    validators: validarContrasenas
  });

  fotoPerfil: File | null = null;
  errorFoto = '';

  mensaje = '';
  errorServidor = '';

  cargando = false;
  registroExitoso = false;

  fechaMaxima = new Date().toLocaleDateString('en-CA');

  
  seleccionarFoto(evento: Event) {

    const input = evento.target as HTMLInputElement;
    const archivo = input.files?.[0];

    this.fotoPerfil = null;
    this.errorFoto = '';
    this.errorServidor = '';

    if (!archivo) return;

    // Formatos de imagen permitidos.
    const formatosPermitidos = [
      'image/jpeg',
      'image/png',
      'image/webp'
    ];

    // Comprobar el formato real declarado por el navegador.
    if (!formatosPermitidos.includes(archivo.type)) {
      this.errorFoto =
        'Formato no permitido. Seleccioná una imagen JPG, JPEG, PNG o WebP.';

      input.value = '';
      return;
    }

    // Tamaño máximo: 2 MB.
    const tamañoMaximo = 2 * 1024 * 1024;

    if (archivo.size > tamañoMaximo) {
      this.errorFoto =
        'La imagen supera los 2 MB permitidos.';

      input.value = '';
      return;
    }

    // Evitar archivos vacíos.
    if (archivo.size === 0) {
      this.errorFoto =
        'La imagen seleccionada está vacía.';

      input.value = '';
      return;
    }

    // Imagen aceptada.
    this.fotoPerfil = archivo;
  }


  registrar() {

    this.mensaje = '';
    this.errorServidor = '';

    if (this.cargando || this.registroExitoso) {
      return;
    }

    if (this.formulario.invalid || this.errorFoto) {
      this.formulario.markAllAsTouched();
      return;
    }

    // Preparamos los datos para el backend.
    const valores = this.formulario.getRawValue();

    const datos = new FormData();

    datos.append('nombre', valores.nombre ?? '');
    datos.append('apellido', valores.apellido ?? '');
    datos.append('correo', valores.correo ?? '');
    datos.append('usuario', valores.usuario ?? '');
    datos.append('contrasena', valores.contrasena ?? '');
    datos.append(
      'repetirContrasena',
      valores.repetirContrasena ?? ''
    );
    datos.append(
      'fechaNacimiento',
      valores.fechaNacimiento ?? ''
    );
    datos.append('descripcion', valores.descripcion ?? '');

    // Adjuntamos la foto si el usuario seleccionó una.
    if (this.fotoPerfil) {
      datos.append('fotoPerfil', this.fotoPerfil);
    }

    this.cargando = true;

    // Enviamos el formulario a NestJS.
    this.authService.registrar(datos).subscribe({

      next: (respuesta) => {
        this.cargando = false;
        this.registroExitoso = true;
        this.mensaje = respuesta.mensaje;
      },

      error: (error: HttpErrorResponse) => {
        this.cargando = false;

        // Mostramos mensajes sin utilizar alert().
        if (error.status === 409) {

          this.errorServidor =
            typeof error.error?.message === 'string'
              ? error.error.message
              : 'El correo o usuario ya está registrado.';

        } else if (error.status === 400) {

          const mensajes = error.error?.message;

          this.errorServidor = Array.isArray(mensajes)
            ? mensajes.join(' ')
            : typeof mensajes === 'string'
              ? mensajes
              : 'Revisá los datos del formulario.';

        } else if (error.status === 0) {

          this.errorServidor =
            'No se pudo conectar con el servidor.';

        } else {

          this.errorServidor =
            'Ocurrió un error al crear la cuenta.';

        }
      }

    });
  }
}
