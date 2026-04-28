import { Component } from '@angular/core';
import { Authservices } from '../../../core/services/authServices/authservices';
import { Router } from '@angular/router';

@Component({
  selector: 'app-logout',
  imports: [],
  templateUrl: './logout.html',
  styleUrl: './logout.css',
})
export class Logout {
  constructor(private authService: Authservices, private router: Router) { };
  onLogout() {  
    localStorage.removeItem('accessToken');
    //we also have to get the refresh token from the backend to send it 
    
    this.authService.logout('refreshToken').subscribe({
      next: (res: any)=>{
        alert("Logout Successfulyy");
        console.log(res);
      }, error: (err) => {
        console.error("Login failed", err);
      }
    });
    this.router.navigate(['/login']);
  }
}
