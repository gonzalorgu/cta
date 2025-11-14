import { inject } from '@angular/core';
import { Router, CanActivateFn } from '@angular/router';
import { AuthService } from '../services/auth.service/auth.service';

export const authGuard: CanActivateFn = (route, state) => {
  const authService = inject(AuthService);
  const router = inject(Router);
  const isLoggedIn = authService.isLoggedIn();

  // Si viene al login y ya está logueado, redirige al dashboard
  if (state.url === '/login' && isLoggedIn) {
    router.navigate(['/dashboard']);
    return false;
  }

  // Si está autenticado, puede acceder
  if (isLoggedIn) {
    return true;
  }

  // Si no está autenticado, redirige a login
  router.navigate(['/login'], {
    queryParams: { returnUrl: state.url }
  });

  return false;
};