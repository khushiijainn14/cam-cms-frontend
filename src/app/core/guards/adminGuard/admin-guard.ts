import { CanActivateFn, Router } from '@angular/router';
import { inject } from '@angular/core';
import { Authservices } from '../../services/authServices/authservices';

export const adminGuard: CanActivateFn = (route, state) => {
  const authService = inject(Authservices);
  const router = inject(Router);

  if (authService.isLoggedIn() && authService.isAdmin()) {
    return true;
  }
  else{
      router.navigate(['/login']);
      return false;
  }


};
