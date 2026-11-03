
import { Component } from '@angular/core';
import {
  AbstractControl,
  FormBuilder,
  ReactiveFormsModule,
  ValidationErrors,
  ValidatorFn,
  Validators
} from '@angular/forms';
import { RouterLink } from '@angular/router';

// Comprueba que ambas contraseñas sean iguales.
const validarContrasenas: ValidatorFn = (
  control: AbstractControl
): ValidationErrors | null => {

  const contrasena = control.get('contrasena')?.value;
  const repetir = control.get('repetirContrasena')?.value;

  return contrasena === repetir
    ? null
    : { contrasenasDistintas: true };
};

// Evita elegir una fecha de nacimiento futura.
const validarFecha: ValidatorFn = (
  control: AbstractControl
): ValidationErrors | null => {

  if (!control.value) return null;

  const hoy = new Date().toISOString().slice(0, 10);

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

  formulario;

  fotoPerfil: File | null = null;
  errorFoto = '';
  mensaje = '';

  fechaMaxima = new Date().toISOString().slice(0, 10);

  constructor(private fb: FormBuilder) {

    this.formulario = this.fb.group({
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

  }

  seleccionarFoto(evento: Event) {
    const input = evento.target as HTMLInputElement;
    const archivo = input.files?.[0];

    this.fotoPerfil = null;
    this.errorFoto = '';

    if (!archivo) return;

    if (!['image/jpeg', 'image/png', 'image/webp']
      .includes(archivo.type)) {
      this.errorFoto = 'Elegí una imagen JPG, PNG o WebP.';
      input.value = '';
      return;
    }

    if (archivo.size > 2 * 1024 * 1024) {
      this.errorFoto = 'La imagen no debe superar los 2 MB.';
      input.value = '';
      return;
    }

    this.fotoPerfil = archivo;
  }

  registrar() {
    this.mensaje = '';

    if (this.formulario.invalid || this.errorFoto) {
      this.formulario.markAllAsTouched();
      return;
    }

    // El backend asignará el rol "usuario".
    // Los datos se enviarán con FormData a NestJS.
    this.mensaje =
      'Datos válidos. Falta conectar el registro con el servidor.';
  }

}
