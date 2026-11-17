import { ChangeDetectorRef, Component, inject } from '@angular/core';

import {
  FormBuilder,
  ReactiveFormsModule,
  Validators
} from '@angular/forms';

import { HttpErrorResponse } from '@angular/common/http';
import { Router, RouterLink } from '@angular/router';

import { AuthService } from '../../services/auth';

@Component({
  selector: 'app-login',
  imports: [ReactiveFormsModule, RouterLink],
  templateUrl: './login.html',
  styleUrl: './login.css'
})
export class Login {

  private fb = inject(FormBuilder);
  private authService = inject(AuthService);
  private router = inject(Router);
  private cdr = inject(ChangeDetectorRef);

  formulario = this.fb.group({
    usuario: ['', Validators.required],
    contrasena: ['', Validators.required]
  });

  mensajeError = '';
  cargando = false;

  ingresar() {

    this.mensajeError = '';

    // Evitamos envíos duplicados.
    if (this.cargando) {
      return;
    }

    // Comprobamos el formulario.
    if (this.formulario.invalid) {
      this.formulario.markAllAsTouched();
      return;
    }

    const valores = this.formulario.getRawValue();

    const datos = {
      usuario: valores.usuario ?? '',
      contrasena: valores.contrasena ?? ''
    };

    this.cargando = true;

    this.authService.iniciarSesion(datos).subscribe({

      
      next: (respuesta) => {

        this.cargando = false;
        this.cdr.markForCheck();

        // Guardar el JWT devuelto por NestJS.
        this.authService.guardarSesion(
          respuesta.access_token
        );

        // Ingresar a la página de publicaciones.
        this.router.navigate(['/publicaciones']);

      },


      error: (error: HttpErrorResponse) => {

        this.cargando = false;

        if (error.status === 401) {

          this.mensajeError =
            'Usuario o contraseña incorrectos.';

        } else if (error.status === 403) {

          this.mensajeError =
            'Tu cuenta está deshabilitada. No podés ingresar.';

        } else if (error.status === 400) {

          this.mensajeError =
            'Completá correctamente los campos.';

        } else if (error.status === 0) {

          this.mensajeError =
            'No se pudo conectar con el servidor.';

        } else {

          this.mensajeError =
            'Ocurrió un error. Intentá nuevamente.';

        }

        // Notificar a Angular para restaurar el botón y mostrar el error.
        this.cdr.markForCheck();
      }

    });

  }
}
