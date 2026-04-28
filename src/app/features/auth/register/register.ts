import { Component } from '@angular/core';
import { Authservices } from '../../../core/services/authServices/authservices';
import { FormControl, ReactiveFormsModule, FormGroup, Validators, AbstractControl } from '@angular/forms';
import { Router } from '@angular/router'; 
import { CommonModule } from '@angular/common';
import { AppButton } from '../../../shared/components/button/button';


@Component({
  selector: 'app-register',
  standalone: true,
  imports: [ReactiveFormsModule, CommonModule, AppButton],
  templateUrl: './register.html',
  styleUrl: './register.css',
})
export class Register {

  constructor(private router: Router,private authService: Authservices){}

  registerForm = new FormGroup({
    name: new FormControl('', Validators.required),
    email: new FormControl('', [Validators.required, Validators.email]),
    password: new FormControl('', [Validators.required, Validators.pattern(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&]).{8,}$/)]),
    confirmPassword: new FormControl('', Validators.required)
  }, [this.passValidator]);

  passValidator(form: AbstractControl) {
    const password = form.get('password')?.value;
    const confirmPassword = form.get('confirmPassword')?.value;
    if (password === confirmPassword) {
      return null;
    }
    return { passwordMismatch: true };
  }
  // onSubmit() {
  //   if (this.registerForm.valid) {
  //     console.log(this.registerForm.value);
  //   }
  // }
  get name() {
    return this.registerForm.get('name')!;
  }
  get email() {
    return this.registerForm.get('email')!;
  }
  get password() {
    return this.registerForm.get('password')!;
  }
  get confirmPassword() {
    return this.registerForm.get('confirmPassword')!;
  }

  gotoLogin(){
    console.log("---working");
        this.router.navigate(['/login']);
  }

  gotoHome() {
    this.router.navigate(['/']);
  }
  //now we will send data to the backend 
  onSubmit() {
    console.log("Register button is working");
    if (this.registerForm.valid) {

    const formData = {
      name: this.registerForm.value.name!,
      email: this.registerForm.value.email!,
      password: this.registerForm.value.password!
    };

    this.authService.register(formData).subscribe({
      next: (res) => {
        console.log(res);
        alert("Registered Successful! Now you can Login");
        this.router.navigate(['/login']);
      },
      error: (err) => {
        console.error("Registration failed", err);
      }
    });

  }
}



}
