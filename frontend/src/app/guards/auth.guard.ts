import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';

export const authGuard: CanActivateFn = () => {
  // 1. Get Angular's Router so we can redirect the user if needed
  const router = inject(Router);

  // 2. Check if a token is saved in the browser
  const token = localStorage.getItem('auth_token');

  // 3. If there is a token, allow access to the page
  if (token !== null && token !== '') {
    return true;
  }

  // 4. Otherwise, send the user back to /login
  return router.createUrlTree(['/login']);
};