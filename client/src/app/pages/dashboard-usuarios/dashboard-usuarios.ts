import { ChangeDetectorRef, Component, OnInit, inject } from '@angular/core';
import { DatePipe } from '@angular/common';
import {
  AbstractControl, FormBuilder, ReactiveFormsModule, ValidationErrors,
  ValidatorFn, Validators
} from '@angular/forms';
import { HttpErrorResponse } from '@angular/common/http';
import { Navbar } from '../../components/navbar/navbar';
import { AuthService } from '../../services/auth';
import { UsuariosAdminService, UsuarioAdministrado } from '../../services/usuarios-admin';

const validarCoincidencia: ValidatorFn = (control: AbstractControl): ValidationErrors | null =>
  control.get('contrasena')?.value === control.get('repetirContrasena')?.value
    ? null : { contrasenasDistintas: true };

@Component({
  selector: 'app-dashboard-usuarios',
  standalone: true,
  imports: [Navbar, ReactiveFormsModule, DatePipe],
  templateUrl: './dashboard-usuarios.html',
  styleUrl: './dashboard-usuarios.css'
})
export class DashboardUsuarios implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly api = inject(UsuariosAdminService);
  private readonly auth = inject(AuthService);
  private readonly cdr = inject(ChangeDetectorRef);

  usuarios: UsuarioAdministrado[] = [];
  filtro = '';
  cargando = false;
  guardando = false;
  error = '';
  aviso = '';
  errorFormulario = '';
  formularioAbierto = false;
  usuarioAConfirmar: UsuarioAdministrado | null = null;
  procesandoId: string | null = null;
  fotoPerfil: File | null = null;
  errorFoto = '';
  fechaMaxima = new Date().toLocaleDateString('en-CA');

  formulario = this.fb.group({
    nombre: ['', Validators.required],
    apellido: ['', Validators.required],
    correo: ['', [Validators.required, Validators.email]],
    usuario: ['', Validators.required],
    contrasena: ['', [Validators.required, Validators.minLength(8), Validators.pattern(/^(?=.*[A-Z])(?=.*\d).{8,}$/)]],
    repetirContrasena: ['', Validators.required],
    fechaNacimiento: ['', Validators.required],
    descripcion: ['', Validators.required],
    perfil: this.fb.nonNullable.control<'usuario' | 'administrador'>('usuario', Validators.required)
  }, { validators: validarCoincidencia });

  ngOnInit(): void { this.cargarUsuarios(); }

  get usuarioActualId(): string | null { return this.auth.obtenerUsuarioId(); }
  get usuariosVisibles(): UsuarioAdministrado[] {
    const f = this.filtro.trim().toLocaleLowerCase('es-AR');
    return f ? this.usuarios.filter(u =>
      `${u.nombre} ${u.apellido} ${u.correo} ${u.usuario} ${u.perfil}`
        .toLocaleLowerCase('es-AR').includes(f)) : this.usuarios;
  }
  get activos(): number { return this.usuarios.filter(u => u.activo).length; }
  get deshabilitados(): number { return this.usuarios.filter(u => !u.activo).length; }

  setFiltro(e: Event): void { this.filtro = (e.target as HTMLInputElement).value; }
  abrirFormulario(): void {
    this.formularioAbierto = true;
    this.aviso = '';
    this.errorFormulario = '';
  }
  cerrarFormulario(): void {
    if (this.guardando) return;
    this.formularioAbierto = false;
    this.errorFormulario = '';
    this.errorFoto = '';
    this.fotoPerfil = null;
    this.formulario.reset({ perfil: 'usuario' });
  }

  seleccionarFoto(e: Event): void {
    const input = e.target as HTMLInputElement;
    const foto = input.files?.[0] ?? null;
    this.errorFoto = '';
    this.fotoPerfil = null;
    if (!foto) return;
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(foto.type)) {
      this.errorFoto = 'La imagen debe ser JPG, PNG o WebP.';
    } else if (foto.size === 0 || foto.size > 2 * 1024 * 1024) {
      this.errorFoto = 'La imagen debe pesar entre 1 byte y 2 MB.';
    } else {
      this.fotoPerfil = foto;
    }
    if (this.errorFoto) input.value = '';
  }

  cargarUsuarios(): void {
    if (this.cargando) return;
    this.cargando = true;
    this.error = '';
    this.api.listar().subscribe({
      next: res => {
        this.usuarios = res.usuarios;
        this.cargando = false;
        this.cdr.markForCheck();
      },
      error: e => {
        this.error = this.mensajeError(e, 'No pudimos cargar los usuarios.');
        this.cargando = false;
        this.cdr.markForCheck();
      }
    });
  }

  crearUsuario(): void {
    if (this.guardando) return;
    this.errorFormulario = '';
    if (this.formulario.invalid || this.errorFoto) {
      this.formulario.markAllAsTouched();
      return;
    }
    const valores = this.formulario.getRawValue();
    if (valores.fechaNacimiento && valores.fechaNacimiento > this.fechaMaxima) {
      this.errorFormulario = 'La fecha de nacimiento no puede ser futura.';
      return;
    }
    const datos = new FormData();
    for (const [campo, valor] of Object.entries(valores)) {
      datos.append(campo, valor ?? '');
    }
    if (this.fotoPerfil) datos.append('fotoPerfil', this.fotoPerfil);
    this.guardando = true;
    this.api.crear(datos).subscribe({
      next: res => {
        this.guardando = false;
        this.usuarios = [res.usuario, ...this.usuarios];
        this.cerrarFormulario();
        this.aviso = 'Usuario creado correctamente.';
        this.cdr.markForCheck();
      },
      error: e => {
        this.guardando = false;
        this.errorFormulario = this.mensajeError(e, 'No se pudo crear el usuario.');
        this.cdr.markForCheck();
      }
    });
  }

  pedirCambio(u: UsuarioAdministrado): void {
    if (this.procesandoId) return;
    this.usuarioAConfirmar = u;
    this.error = '';
    this.aviso = '';
  }
  cancelarCambio(): void { this.usuarioAConfirmar = null; }
  confirmarCambio(): void {
    const elegido = this.usuarioAConfirmar;
    if (!elegido || this.procesandoId) return;
    this.procesandoId = elegido.id;
    const peticion = elegido.activo
      ? this.api.deshabilitar(elegido.id)
      : this.api.habilitar(elegido.id);
    peticion.subscribe({
      next: res => {
        this.usuarios = this.usuarios.map(u =>
          u.id === elegido.id ? { ...u, activo: res.usuario.activo } : u
        );
        this.aviso = res.mensaje;
        this.usuarioAConfirmar = null;
        this.procesandoId = null;
        this.cdr.markForCheck();
      },
      error: e => {
        this.error = this.mensajeError(e, 'No se pudo cambiar el estado del usuario.');
        this.usuarioAConfirmar = null;
        this.procesandoId = null;
        this.cdr.markForCheck();
      }
    });
  }

  cerrarAviso(): void { this.aviso = ''; }
  private mensajeError(e: HttpErrorResponse, fallback: string): string {
    if (e.status === 0) return 'No se pudo conectar al servidor.';
    const mensaje = e.error?.message;
    return Array.isArray(mensaje) ? mensaje.join(' ') :
      typeof mensaje === 'string' ? mensaje : fallback;
  }
}
