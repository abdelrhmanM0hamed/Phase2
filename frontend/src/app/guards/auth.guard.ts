import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { AuthService } from '../services/auth.service';

// Usage in routes: canActivate: [authGuard], data: { roles: ['ADMIN'] }
// Not logged in -> /login. Logged in with a role that is not allowed -> /dashboard.
export const authGuard: CanActivateFn = (route) => {
  const auth = inject(AuthService);
  const router = inject(Router);

  if (!auth.isLoggedIn()) {
    return router.createUrlTree(['/login']);
  }

  const allowed = route.data['roles'] as string[] | undefined;
  const role = auth.getRole();
  if (allowed && (!role || !allowed.includes(role))) {
    return router.createUrlTree(['/dashboard']);
  }
  return true;
};
