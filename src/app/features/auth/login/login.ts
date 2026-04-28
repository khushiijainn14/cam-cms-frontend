import { Component } from '@angular/core';
import { FormControl, ReactiveFormsModule, FormGroup, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { Authservices } from '../../../core/services/authServices/authservices';
import { jwtDecode } from 'jwt-decode';
import { CommonModule } from '@angular/common';
import { AppButton } from '../../../shared/components/button/button';

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [ReactiveFormsModule, CommonModule, AppButton],
  templateUrl: './login.html',
  styleUrl: './login.css',
})
export class Login {
  constructor(private router: Router, private authService: Authservices) { }
  message: string = '';
  loginForm = new FormGroup({
    email: new FormControl('', [Validators.required, Validators.email]),
    password: new FormControl('', [Validators.required]),
  },);
  //  onSubmit() {
  //   if (this.loginForm.valid) {
  //     console.log(this.loginForm.value);
  //   }
  // }
  get email() {
    return this.loginForm.get('email')!;
  }
  get password() {
    return this.loginForm.get('password')!;
  }
  gotoRegister() {
    this.router.navigate(['/register']);
  }
  gotoHome() {
    this.router.navigate(['/']);
  }
  onSubmit() {
    console.log("Login button is working");

    if (this.loginForm.valid) {
      const formData={
        email: this.loginForm.value.email!,
        password: this.loginForm.value.password!
      };
      this.authService.login(formData).subscribe({
        next:(res:any)=>{
          alert("Login Successfull!!");
          localStorage.setItem('accessToken', res.accessToken);
          localStorage.setItem('refreshToken', res.refreshToken);

          const decoded: any = jwtDecode(res.accessToken);
          // alert(decoded.role);
          if (decoded.role == 'admin') {
            this.router.navigate(['/adminSide']);
          } else {
            this.router.navigate(['/userSide']);
          }
        },
        error:(err)=> {
          this.message = err?.error?.message;
        }
      });
    }
  }
}