import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { Authservices } from '../../services/authServices/authservices';

export const authGuard: CanActivateFn = (route, state) => {
  const authService = inject(Authservices);
  const router = inject(Router);
  if (authService.isLoggedIn()) {
    return true;
  } else {
    console.log("auth guard working");
    return router.createUrlTree(['/login']);
  }
};
