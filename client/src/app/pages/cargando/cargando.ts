import { ChangeDetectorRef, Component, OnInit, inject } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { AuthService } from '../../services/auth';

@Component({
  selector: 'app-cargando',
  standalone: true,
  templateUrl: './cargando.html',
  styleUrl: './cargando.css'
})
export class Cargando implements OnInit {
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);
  private readonly cdr = inject(ChangeDetectorRef);

  mensaje = 'Verificando tu sesión…';

  ngOnInit(): void {
    // Si no hay JWT o está vencido, no hacemos una petición innecesaria.
    if (!this.auth.estaAutenticado()) {
      void this.router.navigateByUrl('/login', { replaceUrl: true });
      return;
    }

    // Aunque el token parezca vigente, NestJS debe verificarlo.
    this.auth.autorizarSesion().subscribe({
      next: () => {
        this.auth.marcarSesionValidada();
        const solicitado = this.route.snapshot.queryParamMap.get('destino');
        // Evitar redirecciones externas o bucles hacia la pantalla de carga.
        const destino = solicitado?.startsWith('/') &&
          !solicitado.startsWith('//') &&
          !solicitado.startsWith('/cargando') &&
          !solicitado.startsWith('/login')
          ? solicitado
          : '/publicaciones';
        void this.router.navigateByUrl(destino, { replaceUrl: true });
      },
      error: () => {
        this.auth.cerrarSesion();
        this.mensaje = 'No pudimos validar tu sesión. Redirigiendo al ingreso…';
        this.cdr.markForCheck();
        void this.router.navigateByUrl('/login', { replaceUrl: true });
      }
    });
  }
}
