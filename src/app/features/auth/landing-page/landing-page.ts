import { Component } from '@angular/core';
import { Router } from '@angular/router';
import { CommonModule } from '@angular/common';
import { AppButton } from '../../../shared/components/button/button';

@Component({
  selector: 'app-landing-page',
  standalone: true,
  imports: [CommonModule, AppButton],
  templateUrl: './landing-page.html',
  styleUrl: './landing-page.css',
})
export class LandingPage {
  constructor(private router: Router) {}
  login(){
    this.router.navigate(['/login']);
  }
  register(){
    this.router.navigate(['/register']);
  }
  gotoHome() {
    this.router.navigate(['/']);
  }
}
